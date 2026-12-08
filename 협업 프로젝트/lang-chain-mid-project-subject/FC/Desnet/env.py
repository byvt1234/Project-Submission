import os
from pathlib import Path
import random

import numpy as np
import torch

# torch.hub 가중치 다운로드 시 macOS python.org SSL 인증서 문제 방지
try:
    import certifi
    os.environ.setdefault("SSL_CERT_FILE", certifi.where())
    os.environ.setdefault("REQUESTS_CA_BUNDLE", certifi.where())
except ImportError:
    pass


# -----------------------------
# Path
# -----------------------------
TRAIN_PACKAGE_DIR = Path(__file__).resolve().parent

# Desnet/ 의 상위(FC)부터 위로 올라가며 CAP/face_dataset 를 찾는다
for _base in [TRAIN_PACKAGE_DIR.parent, *TRAIN_PACKAGE_DIR.parents]:
    if (_base / "CAP" / "face_dataset").exists():
        PROJECT_DIR = _base
        break
else:
    PROJECT_DIR = TRAIN_PACKAGE_DIR.parent

# 원본 데이터: CAP/face_dataset/<사람이름>/*.jpg  (train/test 하위 폴더 없음)
DATASET_DIR = PROJECT_DIR / "CAP" / "face_dataset"

# 이 데이터셋은 사람별 폴더 하나뿐이라 train/validation 은 코드에서 분할한다.
# 별도의 held-out test 폴더가 없으므로 평가도 같은 폴더를 사용한다
# (evaluate.py 결과에는 학습에 쓰인 이미지가 포함되므로 참고용 지표).
TRAIN_DATA_DIR = DATASET_DIR
TEST_DATA_DIR = DATASET_DIR

MODEL_DIR = PROJECT_DIR / "CAP" / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

CHECKPOINT_FILE = MODEL_DIR / "face_densenet121_best.pth"


# -----------------------------
# Runtime
# -----------------------------
SEED = 42

if torch.cuda.is_available():
    DEVICE = torch.device("cuda")
elif torch.backends.mps.is_available():
    DEVICE = torch.device("mps")
else:
    DEVICE = torch.device("cpu")

IMAGE_SIZE = 224
BATCH_SIZE = 32
NUM_WORKERS = 0

VAL_SIZE = 0.2

EPOCHS = 30
LEARNING_RATE = 1e-3
WEIGHT_DECAY = 1e-4

EARLY_STOPPING_PATIENCE = 7

# CUDA일 때만 AMP 사용 (MPS/CPU 는 float32)
USE_AMP = DEVICE.type == "cuda"

# checkpoint가 있고 현재 클래스 구성이 같으면 이어서 학습
RESUME_TRAINING = True


# DenseNet121 ImageNet pretrained normalization
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def seed_everything(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)

    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


seed_everything()
