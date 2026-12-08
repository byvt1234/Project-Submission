""" 결과 history 시각화 코드"""
import json
from pathlib import Path
import matplotlib.pyplot as plt

here = Path(__file__)

RESNET_HISTORY = here / ".." / "train_history.json"
DENSENET_HISTORY = here / ".." / "densenet121_ver2_history.json"

# print(RESNET_HISTORY.resolve())

# # # # # # # # # # # # # # # # # # # #
#            matplotlib 준비           #
# # # # # # # # # # # # # # # # # # # #
# axes[0]: val_loss / epoch
# axes[1]: val_acc  / epochs
fig, axes = plt.subplots(1, 2, figsize=(12, 6))

ax_loss = axes[0]
ax_acc  = axes[1]

for name, file in {
    "ResNet": RESNET_HISTORY,
    "DenseNet": DENSENET_HISTORY
}.items():
    print(f"\n === {name} === \n")
    # RESNET_HISTORY 파일을 r 방식으로 읽어주기
    with open(file, "r", encoding="utf-8") as f:
        resnet_history = json.load(f)

    # print(resnet_history)
    # print(resnet_history.keys())

    # 2026-09-05 14:14:43 기준 key와 value개수(20개) 보여주기
    # 그리고 matplotlib에 저장할 도표를 위해 저장하기
    val_loss = []
    val_acc  = []
    for k, v in resnet_history.items():
        print(f"{k}: {len(v)}")
        if k == "val_loss":
            val_loss += v
        elif k == "val_acc":
            val_acc += v

    # print("val_loss:", val_loss)
    # print("val_acc:", val_acc)

    # # # # # # # # # # # # # # # #
    #       axes에 저장하기         #
    # # # # # # # # # # # # # # # #
    epochs = range(1, len(val_loss)+1)
    ax_loss.plot(
        epochs,
        val_loss,
        label=name,
        marker="o"
    )
    ax_acc.plot(
        epochs,
        val_acc,
        label=name,
        marker="o"
    )

ax_loss.set_title("loss")

for name, _ax in [("Loss", ax_loss), ("Accuracy", ax_acc)]:

    _ax.legend()
    _ax.set_title(name)

    _ax.set_xlim(0, 22)
    _ax.set_xlabel("Epochs")
    _ax.set_ylabel(f"Validation {name}")

    _ax.get_xaxis().set_visible(True)
    _ax.get_yaxis().set_visible(True)

plt.tight_layout()
plt.show()





