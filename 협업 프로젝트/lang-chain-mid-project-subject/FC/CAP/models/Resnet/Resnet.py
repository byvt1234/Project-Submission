import os
import random
import json

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms, datasets
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay
import matplotlib
import platform

# OS 상태 가져오기
system = platform.system()

matplotlib.use("Agg")            # 창 없이 파일로만 저장
import matplotlib.pyplot as plt
if system == "Darwin":      # macOS
    plt.rcParams["font.family"] = "AppleGothic"
elif system == "Windows":
    plt.rcParams["font.family"] = "Malgun Gothic"
else:                       # Linux 등
     plt.rcParams["font.family"] = "NanumGothic"
plt.rcParams["axes.unicode_minus"] = False

# ===== SSL 인증서 (macOS python.org 배포판에서 torch.hub 다운로드 실패 방지) =====
import certifi
os.environ.setdefault("SSL_CERT_FILE", certifi.where())
os.environ.setdefault("REQUESTS_CA_BUNDLE", certifi.where())

# ===== 초기 설정 ============================================================
PROJECT_DIR = Path.cwd()
for base in [PROJECT_DIR, *PROJECT_DIR.parents]:
    if (base / "CAP" / "face_dataset").exists():
        FC_DIR = base
        break
else:
    FC_DIR = PROJECT_DIR

SOURCE_DIR = FC_DIR / "CAP" / "face_dataset"          # 원본: 사람별 폴더 (분할 전)
MODEL_DIR = FC_DIR / "CAP" / "models"
MODEL_PATH = MODEL_DIR / "best_face_resnet18.pth"
HISTORY_PATH = MODEL_DIR / "train_history.json"
CONFMAT_PATH = MODEL_DIR / "confusion_matrix.png"

IMAGE_SIZE = 224
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
SEED = 2026

VAL_RATIO = 0.2
BATCH_SIZE = 32
NUM_WORKERS = 0
EPOCHS = 20
EARLY_STOPPING_PATIENCE = 5

if torch.cuda.is_available():
    DEVICE = torch.device("cuda")
elif torch.backends.mps.is_available():
    DEVICE = torch.device("mps")
elif hasattr(torch, "xpu") and torch.xpu.is_available():
    DEVICE = torch.device("xpu")
else:
    DEVICE = torch.device("cpu")

PIN_MEMORY = DEVICE.type == "cuda"
# 혼합정밀도(AMP)는 CUDA에서만 확실히 이득. MPS/CPU는 float32로 진행
use_amp = DEVICE.type == "cuda"

random.seed(SEED)
torch.manual_seed(SEED)

print(f"장치: {DEVICE}")
print(f"원본 데이터: {SOURCE_DIR} (존재: {SOURCE_DIR.exists()})")

# ===== 데이터 증강 =========================================================
data_transforms = {
    "train": transforms.Compose([
        # crop 한 후 리사이징 해주기
        transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.8, 1.0)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomAffine(degrees=10, shear=8),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        
    ]),
    "validation": transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(IMAGE_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ]),
}


# ===== 실제 폴더가 없으므로 인덱스 분할 + 뷰(view)로 처리 =====================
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
    """
    {"train", "validate"} 가 존재하는 dataloaders: dict 객체를 반환하며
    base_dataset.classes와
    base_dataset.class_to_idx를 함꼐 반환합니다.
    """
    # 데이터셋에서 [얼굴 이미지, 이름] 으로 라벨링 된 값을 반환하는 Dataset를 받기
    # transform으르 적용하지 않고, TransformView Dataset을 이용해서 transform 적용해주는 방식을 사용하였음.
    base_dataset = datasets.ImageFolder(SOURCE_DIR)          # transform 없이 원본만 로드
    # (경로, label)가 저장되어있는 base_dataset.sameples에서 labels들만 뽑아주기
    targets = [label for _, label in base_dataset.samples]

    # 인덱스를 임의로 나누어서 train/valid _idx로 나누어주기
    train_idx, val_idx = train_test_split(
        range(len(base_dataset)),
        test_size=VAL_RATIO,
        stratify=targets,          # 클래스 비율 유지
        random_state=SEED,
    )

    # base_dataset에서 인덱스와 함께 등록을 해줌으로써
    image_datasets = {
        "train": TransformView(base_dataset, train_idx, data_transforms["train"]),
        "validation": TransformView(base_dataset, val_idx, data_transforms["validation"]),
    }

    # 제너레이터 시드 설정해주기
    generator = torch.Generator()
    generator.manual_seed(SEED)

    """
    각각의 train과 validation에 대해서 DataLoader을 만들어주게 설정하기.
    
    워커, 제너레이터 등은 모두 전역 설정에 따라주기
    batch_size: 전체 이미지를 몇개 단위로 분할할지
    shuffle: 넣는 Dataset에 대해서 순서를 섞을지
    num_workers: 로드하는데 병렬로 로드를 할지
    pin_memory: 메모리에서 디바이스로 옮겨줄 떄 사용할 fixed_pages를 사용할지 
    """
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


# ===== 전이학습 모델 =======================================================
def build_model(num_classes):
    weights = models.ResNet18_Weights.IMAGENET1K_V1
    model = models.resnet18(weights=weights)

    for parameter in model.parameters():      # backbone 전체 동결
        parameter.requires_grad = False

    # ResNet 은 마지막이 단일 Linear 인 model.fc → 등록 인원 수만큼 출력 (다중 분류)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    # print("resnet in_features:", model.fc.in_features)
    return model.to(DEVICE)


# ===== 1 epoch 학습/검증 ===================================================
def run_epoch(model, loader, criterion, device, optimizer=None, scaler=None):
    """사용할 모델, 데이터 로더, 손실함수, 사용 디바이스, 옵티마이저, 스케일러 (amp 사용시)를 할당받아 적용을 합니다."""
    # 옵티마이저가 없으면 훈련 생태라고 인식을 합니다.
    is_training = optimizer is not None
    # 훈련 상태이면 모델의 BatchNorm, Dropout을 비활성화 시킵니다.
    model.train() if is_training else model.eval()

    # 누적할 총 loss 평균
    running_loss = 0.0
    # 맞춘 것의 개수를 통해 정확도를 출력할 준비를 해줍니다.
    running_correct = 0
    # 사용한 총 샘플들의 개수를 구합니다.
    running_samples = 0

    # 훈련 상태에 따라 컨택스트 (런타임 환경)을 변경해줍니다.
    # train이라면 grad를 사용해주고, val 또는 test이라면 (옵티마이저가 존재하지 않는다면) 추론 모드로 DAG 생성 자체를 막아버립니다.
    # 참고로 inference_mode는 DAG 생성만을 막고 Dropout, BN 은 따로 관리해야합니다.
    grad_context = torch.enable_grad() if is_training else torch.inference_mode()
    # 컨텍스트를 __enter__ 하여 시작합니다.
    with grad_context:
        # 하나의 Batch에서 ((B, C, H, W), (B))를 꺼내줍니다.
        for images, labels in loader:
            # 각 변수를 모두 모델의 디바이스와 일치하는 하드웨어로 보내줍니다.
            images = images.to(device, non_blocking=PIN_MEMORY)
            labels = labels.to(device, non_blocking=PIN_MEMORY)

            # train상태라면 옵티마이저에 grad를 누적시키지 않습니다.
            # val/test 상태에서 optimizer을 사용하게 된다면 None has no attribute 에러가 터지게 됩니다.
            if is_training:
                optimizer.zero_grad()

            # use_amp = DEVICE.type == "cuda" 이라면 써주고, 오토캐스팅 타입 대상은 float16으로 설정해줍니다.
            #
            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=use_amp):
                # 이미지를 모델에 넣어 로짓을 받아줍니다.
                logits = model(images)
                # 나온 로짓들과 labels를 넣어서 한번에 손실함수를 생성(학습시)하며 손실값을 계산합니다.
                loss = criterion(logits, labels)

            # 훈련중이라면 step를 밟아줍ㄴ디ㅏ.
            if is_training:
                if use_amp:
                    # 역전파를 실행할 때, amp를 사용하는 상태라면 loss를 스케일링하여 backward()를 시켜줍니다.
                    # 이때 각 requires_grad=True인 파라미터에 .grad += 미분 chain_rule 적용 결과가 적용되게 됩니다.
                    # 이때 미분결과가 사라지지 않게 loss로부터 scaler가 곱해주는 방식을 사용하며 그 미분 결과들에 대해서 곱할 값들은 scaler 객체 내부적으로 저장하게 됩니다.
                    # 모든 미분 값에 대해서 각각 저장하는 것이 아닌 모든 미분 결과에 곱해줄 scaler의 크기는 동일합니다.
                    scaler.scale(loss).backward()
                    # 이후에 누적되어있는 parameters의 grad를 이용하여 parameter을 학습률 및 옵티마이저의 방식을 적용하여 업데이트 해줍니다.
                    # 이때 scaler 객체 내부에 존재하는 미분결과에 대한 가중값을 다시 빼준다음에 적용시켜줍니다.
                    # 만약 업데이트 하는 값중에 inf/NaN이 존재한다면 해당 step는 건너뛰어주게 됩니다.
                    scaler.step(optimizer)
                    # scaler이 위에서 설정한 scale 값이 더 개선될 여지가 존재한다면 그 값을 업데이트 시켜줍니다.
                    # 이때 이전 step에서 inf/NaN이 존재하였다면 scale을 줄여주거나 높여주게 됩니다.
                    scaler.update()
                else:
                    # scale을 할 필요가 없다면 그냥 건너뛰어줍니다.
                    loss.backward()
                    optimizer.step()

            # 예측값에서 인덱스를 꺼낸 다음에 이후 correct 개수를 구하기 위해 사용해줍니다.
            predictions = logits.argmax(dim=1)
            # batch_size를 구하여 총 1_epoch에서 사용되는 데이터의 개수를 구해줍니다.
            batch_size = labels.size(0)
            # 구해진 손실함수는 batch_size 평균이기 때문에 이를 다시 곱해서 누적시켜줍니다.
            running_loss += loss.item() * batch_size
            running_correct += (predictions == labels).sum().item()
            running_samples += batch_size

    # 평균 loss와 평균 acc를 반환해줍니다.
    return running_loss / running_samples, running_correct / running_samples


# ===== 최종 검증 리포트 ====================================================
@torch.inference_mode()
def evaluate_report(model, loader, class_names):
    model.eval()
    all_labels, all_preds = [], []
    for images, labels in loader:
        images = images.to(DEVICE, non_blocking=PIN_MEMORY)
        preds = model(images).argmax(dim=1).cpu()
        all_labels.extend(labels.tolist())
        all_preds.extend(preds.tolist())

    print("\n=== Vaolidatin 성능 ===")
    print(classification_report(all_labels, all_preds, target_names=class_names,
                                digits=4, zero_division=0))
    print("confusion matrix (행=정답, 열=예측)")
    print(confusion_matrix(all_labels, all_preds))

    # 혼동행렬 이미지 저장
    disp = ConfusionMatrixDisplay.from_predictions(
        all_labels, all_preds, display_labels=class_names, cmap="Blues",
    )
    disp.ax_.set_title("Validation Confusion Matrix")
    plt.tight_layout()
    plt.savefig(CONFMAT_PATH, dpi=120)
    plt.close(disp.figure_)
    print(f"\n혼동행렬 이미지 저장: {CONFMAT_PATH}")


# ===== 학습 루프 ===========================================================
def main():

    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    #    데이터 빌더 준비해주고 class_names, class_to_idx 가져와주기    #
    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    dataloaders, class_names, class_to_idx = build_dataloaders()
    print(f"클래스: {class_names}")
    print(f"학습 {len(dataloaders['train'].dataset)}장 / 검증 {len(dataloaders['validation'].dataset)}장")

    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    #           여기에서 모델 빌드해주고 파라미터 상태 확인해주기          #
    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    model = build_model(len(class_names))
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    print(f"학습 파라미터: {trainable:,} / 전체 {total:,}")

    return

    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    #           학습 설정 해주기
    #               1. 손실함수: CE (5명 인식)
    #               2. 옵티마이저: AdamW - 많지 않은 데이터셋에 대해서 안정적으로 학습시켜주기 위한 둔감한 옵티마이저
    #               3. 스케줄러: 학습률을 최적화시키기 위한 ReduceLROnPlateau
    #               4.
    # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
    criterion = nn.CrossEntropyLoss(label_smoothing=0.1)

    # AdamW는 가중치 감쇠를 시키는 옵티마이저로
    optimizer = optim.AdamW(
        filter(lambda p: p.requires_grad, model.parameters()),
        lr=1e-3, weight_decay=1e-4,
    )

    # 3번까지 학습률이 나아지지 않는다면 학습률을 절반으로 줄여줍니다.
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode="min", factor=0.5, patience=2)
    # train에서 사용될 scaler을 설정해줍니다.
    scaler = torch.amp.GradScaler(DEVICE.type, enabled=use_amp)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    # 최종적으로 josn형태로 저장하기 위한 값입니다.
    history = {"train_loss": [], "train_acc": [], "val_loss": [], "val_acc": []}
    # 최저 loss 값을 저장하기 위해 inf로 저장하며 전역적으로 처리해줍니다.
    best_val_loss = float("inf")
    # val_loss > best_val_loss 가 지속되는 것을 기록하기 위한 값입니다.
    epochs_without_improvement = 0

    for epoch in range(1, EPOCHS + 1):
        # train datasets Loader을 이용하여 loss와 acc를 구해줍니다.
        train_loss, train_acc = run_epoch(model, dataloaders["train"], criterion,
                                          DEVICE, optimizer=optimizer, scaler=scaler)
        val_loss, val_acc = run_epoch(model, dataloaders["validation"], criterion, DEVICE)
        # 위에서 구해진 val_loss를 이용하여 lr을 설정해주기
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

        # 현재 구해진 검증 값이
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            epochs_without_improvement = 0
            torch.save({
                "model_state_dict": model.state_dict(),
                "class_to_idx": class_to_idx,
                "image_size": IMAGE_SIZE,
                "mean": IMAGENET_MEAN,
                "std": IMAGENET_STD,
                "best_val_loss": best_val_loss,
                "best_val_acc": val_acc,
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
