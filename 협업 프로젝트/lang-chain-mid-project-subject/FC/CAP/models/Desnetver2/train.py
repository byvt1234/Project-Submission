"""
Desnet ver2 - 데이터 전처리는 Resnet.py 방식, 모델은 Desnet 방식(DenseNet121)

- 데이터: CAP/face_dataset/<사람이름>/*.jpg (사람별 폴더 하나)
  -> ImageFolder 1개 + 인덱스 stratified 분할 + TransformView (파일 복사 없음)   [Resnet 기반]
- 모델: ImageNet pretrained DenseNet121, features freeze, classifier=Linear(1024, N)  [Desnet 기반]
- 학습 + 검증 + best 체크포인트 저장 + 최종 리포트

실행:
    python Desnetver2/train.py
"""
import os
import json
import random

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms, datasets
from torchvision.models import densenet121, DenseNet121_Weights
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import platform

# OS 상태 가져오기
system = platform.system()

if system == "Darwin":      # macOS
    plt.rcParams["font.family"] = "AppleGothic"
elif system == "Windows":
    plt.rcParams["font.family"] = "Malgun Gothic"
else:                       # Linux 등
     plt.rcParams["font.family"] = "NanumGothic"
plt.rcParams["axes.unicode_minus"] = False

# torch.hub 가중치 다운로드 SSL 인증서 문제 방지 (macOS python.org)
import certifi
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
os.environ.setdefault("REQUESTS_CA_BUNDLE", certifi.where())

# ===== 초기 설정 ==========================================================
PROJECT_DIR = Path.cwd()
for base in [PROJECT_DIR, *PROJECT_DIR.parents]:
    if (base / "CAP" / "face_dataset").exists():
        FC_DIR = base
        break
else:
    FC_DIR = PROJECT_DIR

SOURCE_DIR = FC_DIR / "CAP" / "face_dataset"
MODEL_DIR = FC_DIR / "CAP" / "models"
MODEL_PATH = MODEL_DIR / "face_densenet121_ver2_best.pth"
HISTORY_PATH = MODEL_DIR / "densenet121_ver2_history.json"
CONFMAT_PATH = MODEL_DIR / "densenet121_ver2_confusion_matrix.png"

IMAGE_SIZE = 224
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
SEED = 2026

VAL_RATIO = 0.2
BATCH_SIZE = 32
NUM_WORKERS = 0
EPOCHS = 20
EARLY_STOPPING_PATIENCE = 5
LEARNING_RATE = 1e-3
WEIGHT_DECAY = 1e-4

if torch.cuda.is_available():
    DEVICE = torch.device("cuda")
elif torch.backends.mps.is_available():
    DEVICE = torch.device("mps")
elif hasattr(torch, "xpu") and torch.xpu.is_available():
    DEVICE = torch.device("xpu")
else:
    DEVICE = torch.device("cpu")

PIN_MEMORY = DEVICE.type == "cuda"
use_amp = DEVICE.type == "cuda"          # 혼합정밀도는 CUDA에서만

random.seed(SEED)
torch.manual_seed(SEED)

print(f"장치: {DEVICE}")
print(f"원본 데이터: {SOURCE_DIR} (존재: {SOURCE_DIR.exists()})")


# ===== 데이터 전처리 (Resnet 기반) =======================================
data_transforms = {
    "train": transforms.Compose([
        transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.8, 1.0)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomAffine(degrees=10, shear=8),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        transforms.RandomErasing(p=0.25),
    ]),
    "validation": transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(IMAGE_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ]),
}


class TransformView(Dataset):
    # base_dataset 의 일부 인덱스에만 지정한 transform 을 적용하는 뷰
    def __init__(self, dataset, indices, transform):
        self.dataset = dataset
        self.indices = list(indices)
        self.transform = transform

    def __len__(self):
        return len(self.indices)

    def __getitem__(self, i):
        image, label = self.dataset[self.indices[i]]
        return self.transform(image), label 


def build_dataloaders():
    base_dataset = datasets.ImageFolder(SOURCE_DIR)          # transform 없이 원본만 로드
    targets = [label for _, label in base_dataset.samples]

    train_idx, val_idx = train_test_split(
        range(len(base_dataset)),
        test_size=VAL_RATIO,
        stratify=targets,          # 클래스 비율 유지
        random_state=SEED,
    )

    image_datasets = {
        "train": TransformView(base_dataset, train_idx, data_transforms["train"]),
        "validation": TransformView(base_dataset, val_idx, data_transforms["validation"]),
    }

    generator = torch.Generator()
    generator.manual_seed(SEED)

    dataloaders = {
        "train": DataLoader(
            image_datasets["train"], batch_size=BATCH_SIZE, shuffle=True,
            num_workers=NUM_WORKERS, pin_memory=PIN_MEMORY, generator=generator,
            persistent_workers=NUM_WORKERS > 0,
        ),
        "validation": DataLoader(
            image_datasets["validation"], batch_size=BATCH_SIZE, shuffle=False,
            num_workers=NUM_WORKERS, pin_memory=PIN_MEMORY,
            persistent_workers=NUM_WORKERS > 0,
        ),
    }
    return dataloaders, base_dataset.classes, base_dataset.class_to_idx


# ===== 모델 (Desnet 기반: DenseNet121) ==================================
class FaceDenseNet121(nn.Module):
    """
    ImageNet pretrained DenseNet121 을 얼굴 분류기로 전이학습.
    feature extractor 는 freeze, classifier 만 사람 수에 맞게 새로 학습.
    """

    def __init__(self, num_classes: int, freeze_features: bool = True):
        super().__init__()
        self.freeze_features = freeze_features
        self.backbone = densenet121(weights=DenseNet121_Weights.DEFAULT)

        if self.freeze_features:
            for parameter in self.backbone.features.parameters():
                parameter.requires_grad = False

        in_features = self.backbone.classifier.in_features   # DenseNet121: 1024
        self.backbone.classifier = nn.Linear(in_features, num_classes)

    def forward(self, x):
        return self.backbone(x)

    def train(self, mode: bool = True):
        # freeze 된 features 의 BatchNorm/Dropout 도 eval 로 고정
        super().train(mode)
        if mode and self.freeze_features:
            self.backbone.features.eval()
        return self


def build_model(num_classes):

    model = FaceDenseNet121(num_classes, freeze_features=True).to(DEVICE)

    # 2026-09-04 07:33:56 - 수정: 이미 학습되던 상태 있으면 불러오기
    # torch.save({
    #     "model_state_dict": model.state_dict(),
    #     "class_to_idx": class_to_idx,
    #     "image_size": IMAGE_SIZE,
    #     "mean": IMAGENET_MEAN,
    #     "std": IMAGENET_STD,
    #     "best_val_loss": best_val_loss,
    #     "best_val_acc": val_acc,
    # }, MODEL_PATH)
    try:
        if MODEL_PATH.exists():
            checkpoint = torch.load(
                MODEL_PATH,
                map_location=DEVICE
            )
            model.load_state_dict(checkpoint["model_state_dict"])
            print("[build_model] [load_state_load] 학습 상태를 불러왔습니다..")
    except Exception as e:
        print("[build_model] [load_state_error] 학습 상태를 불러오는데 실패하였습니다.", e)
    return model


# ===== 1 epoch 학습/검증 (Resnet 기반) =================================
def run_epoch(model, loader, criterion, device, optimizer=None, scaler=None):
    is_training = optimizer is not None
    model.train() if is_training else model.eval()

    running_loss = 0.0
    running_correct = 0
    running_samples = 0

    grad_context = torch.enable_grad() if is_training else torch.inference_mode()
    with grad_context:
        for images, labels in loader:
            images = images.to(device, non_blocking=PIN_MEMORY)
            labels = labels.to(device, non_blocking=PIN_MEMORY)

            if is_training:
                optimizer.zero_grad()

            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=use_amp):
                logits = model(images)
                loss = criterion(logits, labels)

            if is_training:
                if use_amp:
                    scaler.scale(loss).backward()
                    scaler.step(optimizer)
                    scaler.update()
                else:
                    loss.backward()
                    optimizer.step()

            predictions = logits.argmax(dim=1)
            batch_size = labels.size(0)
            running_loss += loss.item() * batch_size
            running_correct += (predictions == labels).sum().item()
            running_samples += batch_size

    return running_loss / running_samples, running_correct / running_samples


# ===== 최종 검증 리포트 (sklearn) =====================================
@torch.inference_mode()
def evaluate_report(model, loader, class_names):
    model.eval()
    all_labels, all_preds = [], []
    for images, labels in loader:
        images = images.to(DEVICE, non_blocking=PIN_MEMORY)
        preds = model(images).argmax(dim=1).cpu()
        all_labels.extend(labels.tolist())
        all_preds.extend(preds.tolist())

    print("\n=== Validation 성능 ===")
    print(classification_report(all_labels, all_preds, target_names=class_names,
                                digits=4, zero_division=0))
    print("confusion matrix (행=정답, 열=예측)")
    print(confusion_matrix(all_labels, all_preds))

    disp = ConfusionMatrixDisplay.from_predictions(
        all_labels, all_preds, display_labels=class_names, cmap="Blues",
    )
    disp.ax_.set_title("DenseNet121 ver2 - Validation Confusion Matrix")
    plt.tight_layout()
    plt.savefig(CONFMAT_PATH, dpi=120)
    plt.close(disp.figure_)
    print(f"\n혼동행렬 이미지 저장: {CONFMAT_PATH}")


# ===== 학습 + 검증 + 저장 =============================================
def main():
    dataloaders, class_names, class_to_idx = build_dataloaders()
    print(f"클래스: {class_names}")
    print(f"학습 {len(dataloaders['train'].dataset)}장 / 검증 {len(dataloaders['validation'].dataset)}장")

    model = build_model(len(class_names))
    # print("model\n", model)
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    print(f"학습 파라미터: {trainable:,} / 전체 {total:,}")
    # return
    # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    #                   train config                      #
    # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    criterion = nn.CrossEntropyLoss(label_smoothing=0.1)
    optimizer = optim.AdamW(
        filter(lambda p: p.requires_grad, model.parameters()),
        lr=LEARNING_RATE, weight_decay=WEIGHT_DECAY,
    )
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode="min", factor=0.5, patience=2)
    scaler = torch.amp.GradScaler(DEVICE.type, enabled=use_amp)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    history = {"train_loss": [], "train_acc": [], "val_loss": [], "val_acc": []}
    best_val_loss = float("inf")
    epochs_without_improvement = 0

    for epoch in range(1, EPOCHS + 1):
        train_loss, train_acc = run_epoch(model, dataloaders["train"], criterion,
                                          DEVICE, optimizer=optimizer, scaler=scaler)
        val_loss, val_acc = run_epoch(model, dataloaders["validation"], criterion, DEVICE)
        scheduler.step(val_loss)
        current_lr = optimizer.param_groups[0]["lr"]

        history["train_loss"].append(train_loss)
        history["train_acc"].append(train_acc)
        history["val_loss"].append(val_loss)
        history["val_acc"].append(val_acc)

        print(
            f"Epoch {epoch:02d}/{EPOCHS} | "
            f"Train Loss {train_loss:.4f} Acc {train_acc * 100:.2f}% | "
            f"Val Loss {val_loss:.4f} Acc {val_acc * 100:.2f}% | "
            f"LR {current_lr:.2e}"
        )

        if val_loss < best_val_loss:
            best_val_loss = val_loss
            epochs_without_improvement = 0
            torch.save({
                "model_name": "densenet121",
                "model_state_dict": model.state_dict(),
                "class_to_idx": class_to_idx,
                "num_classes": len(class_names),
                "image_size": IMAGE_SIZE,
                "mean": IMAGENET_MEAN,
                "std": IMAGENET_STD,
                "best_val_loss": best_val_loss,
                "best_val_acc": val_acc,
                "epoch": epoch,
            }, MODEL_PATH)
            print(f"  ↳ 최고 모델 저장: {MODEL_PATH}")
        else:
            epochs_without_improvement += 1

        if epochs_without_improvement >= EARLY_STOPPING_PATIENCE:
            print("검증 손실이 개선되지 않아 Early Stopping.")
            break

    HISTORY_PATH.write_text(json.dumps(history, ensure_ascii=False, indent=2))
    print(f"\n학습 종료. best val loss = {best_val_loss:.4f}")
    print(f"history 저장: {HISTORY_PATH}")

    # 저장된 best 가중치로 최종 검증 리포트
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    model.load_state_dict(checkpoint["model_state_dict"])
    evaluate_report(model, dataloaders["validation"], class_names)


if __name__ == "__main__":
    main()
