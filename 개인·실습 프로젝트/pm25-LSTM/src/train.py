import random
import numpy as np
import pandas as pd
import torch
from torch.utils.data import DataLoader
from .model import PM25LSTM


def seed_everything(seed):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def fit(datasets, config, name, output_dir, checkpoint_dir, audit):
    seed_everything(config.seed)
    input_size = datasets['train'].features.shape[1]
    model = PM25LSTM(input_size, config.hidden_size, config.num_layers)
    optimizer = torch.optim.Adam(model.parameters(), lr=config.learning_rate)
    criterion = torch.nn.MSELoss()
    loaders = {split: DataLoader(dataset, batch_size=config.batch_size,
                                shuffle=(split == 'train'), num_workers=0)
               for split, dataset in datasets.items() if split != 'test'}
    best, stale, history = float('inf'), 0, []
    checkpoint = checkpoint_dir / f'{name}.pt'
    for epoch in range(1, config.epochs + 1):
        losses = {}
        for split, loader in loaders.items():
            model.train(split == 'train')
            total = 0.0
            for x, y in loader:
                with torch.set_grad_enabled(split == 'train'):
                    prediction = model(x)
                    loss = criterion(prediction, y)
                    if split == 'train':
                        optimizer.zero_grad()
                        loss.backward()
                        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                        optimizer.step()
                total += loss.item() * len(y)
            losses[split] = total / len(loader.dataset)
        if not np.isfinite(list(losses.values())).all():
            raise RuntimeError('학습 loss가 유한하지 않습니다.')
        history.append({'epoch': epoch, 'train_mse': losses['train'], 'val_mse': losses['val']})
        print(f'{name} epoch {epoch:02d}: train={losses["train"]:.4f}, val={losses["val"]:.4f}', flush=True)
        if losses['val'] < best:
            best, stale = losses['val'], 0
            torch.save({'state_dict': model.state_dict(), 'epoch': epoch,
                        'input_size': input_size, 'hidden_size': config.hidden_size,
                        'num_layers': config.num_layers, 'preprocessing': audit}, checkpoint)
        else:
            stale += 1
        if stale >= config.patience:
            break
    saved = torch.load(checkpoint, weights_only=True, map_location='cpu')
    model.load_state_dict(saved['state_dict'])
    pd.DataFrame(history).to_csv(output_dir / f'{name}_history.csv', index=False)
    return model, saved['epoch']


def predict(model, dataset, config):
    model.eval()
    with torch.no_grad():
        return np.concatenate([model(x).numpy() for x, _ in
                               DataLoader(dataset, batch_size=config.batch_size)])
