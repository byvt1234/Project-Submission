import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd


def metrics(actual, predicted):
    error = np.asarray(predicted) - np.asarray(actual)
    return {'MAE': float(np.abs(error).mean()),
            'RMSE': float(np.sqrt(np.square(error).mean()))}


def plot_results(predictions, result_dir):
    figures = result_dir / 'figures'
    figures.mkdir(exist_ok=True)
    frame = predictions.set_index('target_time')
    # 고정된 첫 7일: 잘 나온 구간을 사후 선택하지 않는다.
    first_week = frame.loc[frame.index < frame.index[0] + pd.Timedelta(days=7)]
    ax = first_week[['actual', 'persistence', 'univariate', 'multivariate']].plot(figsize=(12, 4))
    ax.set(ylabel='PM2.5 (ug/m3)', xlabel='Target time', title='First 7 days of test predictions: 6-hour horizon')
    plt.tight_layout()
    plt.savefig(figures / 'prediction_week.png', dpi=160)
    plt.close()
    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    for name, ax in zip(['univariate', 'multivariate'], axes):
        history = pd.read_csv(result_dir / f'{name}_history.csv')
        ax.plot(history.epoch, history.train_mse, label='train')
        ax.plot(history.epoch, history.val_mse, label='validation')
        ax.set(title=name, xlabel='Epoch', ylabel='Standardized MSE')
        ax.legend()
    fig.tight_layout()
    fig.savefig(figures / 'loss.png', dpi=160)
    plt.close(fig)
    monthly = []
    for month, group in frame.groupby(frame.index.month):
        for name in ['persistence', 'univariate', 'multivariate']:
            monthly.append({'month': month, 'model': name, **metrics(group.actual, group[name])})
    monthly = pd.DataFrame(monthly)
    monthly.to_csv(result_dir / 'monthly_metrics.csv', index=False)
    monthly.pivot(index='month', columns='model', values='MAE').plot(kind='bar', figsize=(11, 4))
    plt.ylabel('MAE (ug/m3)')
    plt.title('Test MAE by month')
    plt.tight_layout()
    plt.savefig(figures / 'monthly_mae.png', dpi=160)
    plt.close()
