"""실험 설정. 시간 단위는 hour."""
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent


@dataclass
class Config:
    data_path: Path = ROOT / 'data/raw/PRSA_data_2010.1.1-2014.12.31.csv'
    sequence_length: int = 24
    horizon: int = 6
    hidden_size: int = 32
    num_layers: int = 1
    batch_size: int = 128
    learning_rate: float = 0.001
    epochs: int = 30
    patience: int = 5
    seed: int = 42
    threads: int = 4
