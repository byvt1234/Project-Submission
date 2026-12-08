"""시간 순서를 보존하며 미래 정보 누출 없이 데이터를 준비한다."""
import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset


class SequenceDataset(Dataset):
    def __init__(self, features, targets, origins, length, horizon):
        self.features = torch.as_tensor(features, dtype=torch.float32)
        self.targets = torch.as_tensor(targets, dtype=torch.float32)
        self.origins = origins
        self.length, self.horizon = length, horizon

    def __len__(self):
        return len(self.origins)

    def __getitem__(self, index):
        t = self.origins[index]
        return (self.features[t-self.length+1:t+1],
                self.targets[t+self.horizon])


def prepare(config):
    df = pd.read_csv(config.data_path)
    df.index = pd.DatetimeIndex(pd.to_datetime(df[['year', 'month', 'day', 'hour']]))
    if df.index.has_duplicates:
        raise ValueError('중복 시각이 있습니다. 원본 데이터를 확인하세요.')
    df = df.sort_index()
    original_rows = len(df)
    df = df.reindex(pd.date_range(df.index.min(), df.index.max(), freq='h'))
    numeric = ['pm2.5', 'TEMP', 'DEWP', 'PRES']
    # 정답은 원본 관측값을 유지한다. 입력에만 최대 3시간 forward fill 적용.
    target = df['pm2.5'].to_numpy(dtype=float)
    filled = df[numeric].ffill(limit=3)
    wind = df['cbwd'].ffill(limit=3)
    categories = ['NE', 'NW', 'SE', 'cv']
    unexpected = set(wind.dropna().unique()) - set(categories)
    if unexpected:
        raise ValueError(f'예상하지 못한 풍향: {unexpected}')
    features = filled.copy()
    for category in categories:
        features['wind_' + category] = (wind == category).astype(float)
    features.loc[wind.isna(), ['wind_' + c for c in categories]] = np.nan
    values = features.to_numpy(dtype=float)
    # 두 LSTM과 기준선 모두 같은 시각에서 비교한다.
    row_valid = np.isfinite(values).all(axis=1)
    window_valid = (pd.Series(row_valid).rolling(config.sequence_length)
                    .sum().eq(config.sequence_length).to_numpy())
    origins = np.arange(config.sequence_length - 1, len(df) - config.horizon)
    keep = (window_valid[origins] & np.isfinite(target[origins + config.horizon])
            & np.isfinite(target[origins]))
    origins = origins[keep]
    years = df.index.year.to_numpy()
    target_years = years[origins + config.horizon]
    origin_years = years[origins]
    splits = {'train': origins[target_years <= 2012],
              'val': origins[(target_years == 2013) & (origin_years == 2013)],
              'test': origins[(target_years == 2014) & (origin_years == 2014)]}
    if any(len(ids) == 0 for ids in splits.values()):
        raise ValueError('학습/검증/테스트 샘플이 비어 있습니다.')
    train_rows = years <= 2012
    mean = np.nanmean(values[train_rows], axis=0)
    std = np.nanstd(values[train_rows], axis=0)
    std[std == 0] = 1.0
    y_mean = float(np.nanmean(target[train_rows]))
    y_std = float(np.nanstd(target[train_rows]))
    scaled = ((values - mean) / std).astype(np.float32)
    y_scaled = ((target - y_mean) / y_std).astype(np.float32)
    audit = {
        'original_rows': original_rows, 'hourly_rows': len(df),
        'missing_pm25': int(np.isnan(target).sum()),
        'filled_pm25_input_values': int((df['pm2.5'].isna() & filled['pm2.5'].notna()).sum()),
        'feature_names': list(features.columns),
        'sequence_length': config.sequence_length, 'horizon': config.horizon,
        'split_rule': 'target year; validation/test origin must also be within that year',
        'splits': {name: {'samples': len(ids),
                          'first_target': str(df.index[ids[0] + config.horizon]),
                          'last_target': str(df.index[ids[-1] + config.horizon])}
                   for name, ids in splits.items()},
        'x_mean': mean.tolist(), 'x_std': std.tolist(),
        'y_mean': y_mean, 'y_std': y_std,
    }
    datasets = {}
    for model_name, columns in [('univariate', [0]), ('multivariate', list(range(values.shape[1])))]:
        datasets[model_name] = {
            split: SequenceDataset(scaled[:, columns], y_scaled, ids,
                                   config.sequence_length, config.horizon)
            for split, ids in splits.items()}
    return datasets, audit, df.index, target, splits
