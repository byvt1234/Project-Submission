"""실행: python main.py 또는 python main.py --prepare-only"""
import argparse
from dataclasses import asdict
import json
import platform
import time
import numpy as np
import pandas as pd
import torch
from config import Config, ROOT
from src.data import prepare
from src.train import fit, predict
from src.evaluate import metrics, plot_results


def main():
    parser = argparse.ArgumentParser(description='PM2.5 6-hour-ahead LSTM experiment')
    parser.add_argument('--epochs', type=int, default=30)
    parser.add_argument('--prepare-only', action='store_true')
    parser.add_argument('--run-name', default='default', help='results/checkpoints 하위 폴더명')
    args = parser.parse_args()
    if args.epochs < 1:
        parser.error('--epochs는 1 이상이어야 합니다.')
    if not args.run_name or any(c not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-' for c in args.run_name):
        parser.error('--run-name에는 영문, 숫자, 밑줄, 하이픈만 허용됩니다.')
    config = Config(epochs=args.epochs)
    torch.set_num_threads(config.threads)
    torch.use_deterministic_algorithms(True)
    result_dir = ROOT / 'results' / args.run_name
    checkpoint_dir = ROOT / 'checkpoints' / args.run_name
    result_dir.mkdir(parents=True, exist_ok=True)
    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    started = time.perf_counter()
    datasets, audit, dates, target, splits = prepare(config)
    (result_dir / 'data_audit.json').write_text(json.dumps(audit, indent=2), encoding='utf-8')
    print(json.dumps(audit['splits'], indent=2), flush=True)
    if args.prepare_only:
        return
    ids = splits['test']
    predictions = pd.DataFrame({'origin_time': dates[ids],
                                'target_time': dates[ids + config.horizon],
                                'actual': target[ids + config.horizon],
                                'persistence': target[ids]})
    scores = [{'model': 'persistence', 'best_epoch': None,
               **metrics(predictions.actual, predictions.persistence)}]
    for name in ['univariate', 'multivariate']:
        model, best_epoch = fit(datasets[name], config, name, result_dir, checkpoint_dir, audit)
        prediction = predict(model, datasets[name]['test'], config) * audit['y_std'] + audit['y_mean']
        # 농도는 음수가 될 수 없으므로 두 모델에 동일한 후처리를 적용한다.
        predictions[name] = np.maximum(prediction, 0)
        scores.append({'model': name, 'best_epoch': best_epoch,
                       **metrics(predictions.actual, predictions[name])})
    predictions.to_csv(result_dir / 'predictions.csv', index=False)
    score_frame = pd.DataFrame(scores)
    score_frame.to_csv(result_dir / 'metrics.csv', index=False)
    plot_results(predictions, result_dir)
    metadata = {'config': asdict(config), 'python': platform.python_version(),
                'torch': torch.__version__, 'numpy': np.__version__, 'pandas': pd.__version__,
                'device': 'cpu', 'elapsed_seconds': round(time.perf_counter()-started, 2)}
    (result_dir / 'run.json').write_text(json.dumps(metadata, indent=2, default=str), encoding='utf-8')
    print(score_frame.to_string(index=False), flush=True)
    print(f'Results: {result_dir}', flush=True)


if __name__ == '__main__':
    main()
