"""DenseNet 내부 가중치를 뜯어보기"""

from pathlib import Path

point = Path().resolve()  / ".." / "face_densenet121_ver2_best.pth"

print(".pth file exists:", point.exists())

import torch
import numpy as np
import matplotlib.pyplot as plt

checkpoint = torch.load(point, map_location="cpu")

# print(type(checkpoint))

view = {"model_name", "class_to_idx", "mean", "std", "best_val_loss", "best_val_acc", "epoch"}


# for k, v in checkpoint.items():
#     # print(k)
#     if k in view:
#         print(k, v)
"""
현재 .pth에 존재하는 속성들
- model_name: densenet121
- model_state_dict: 
- class_to_idx: 실제로 backbone.feature에 존재하는 출력 값(은 아니고 사실 직접 넣은 값)
- num_classes
- image_size
- mean
- std
- best_val_loss
- best_val_acc
- epoch
"""

print(type(checkpoint["model_state_dict"]))

c = 1
w_norm_dense_b_1_l_1_n_1 = None
w_conv_0 = None

cache = None
prev_block = None

mode = 1
for k, v in checkpoint["model_state_dict"].items():
    if mode == 2:
        k = k.split(".")
        if (
                k[0] == "backbone" and
                k[1] == "features" and
                k[2] == "denseblock1" and
                k[4] in {"conv1", "conv2"}
        ):
            """
            각 레이어에서 
            conv1로 128채널 -> 64 채널롤 압축하고
            conv2로 32채널 -> 128
            """
            if cache != k[3]:
                print()
            cache = k[3]
            print(".".join(k), ":", v.shape)

    if mode == 1:
        if c > 0:
            print(type(k))
            print(type(v))
            c-=1
        if k == "backbone.features.denseblock1.denselayer1.norm1.weight":
            w_norm_dense_b_1_l_1_n_1= v
        elif k == "backbone.features.conv0.weight":
            w_conv_0 = v

        # backbone.features.denseblock3.denselayer24.conv2.weight torch.Size([32, 128, 3, 3])
        # denseblock3 마지막 부분은 64 + 32*(3-1)
        print(k, v.shape if hasattr(v, "shape") else None)

    if mode == 3:
        k = k.split(".")
        if len(k) > 2 and k[2] != prev_block:
            print(".".join(k), ":", v.shape)
        prev_block = k[2]

if mode == 1:
    # norm은 채널 개수만큼 있음
    print("\n\n", w_norm_dense_b_1_l_1_n_1.shape)
    print(w_norm_dense_b_1_l_1_n_1[:3])
    # conv 크기는 batch_size, channel (RGB), k, k 형태로 존재함.
    print("\n\n", w_conv_0.shape)

    print("backbone.features.denseblock3.denselayer15.norm2.num_batches_tracked:", checkpoint["model_state_dict"]["backbone.features.denseblock3.denselayer15.norm2.num_batches_tracked"])
    # weight 구해서 출력해보기 (시각화)

