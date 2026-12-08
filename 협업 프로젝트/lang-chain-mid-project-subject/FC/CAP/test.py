import torch
from pathlib import Path

data = Path() / "models" / "face_densenet121_ver2_best.pth"
print(data.resolve())
checkpoint = torch.load(data)
print(checkpoint.keys())
print(checkpoint["class_to_idx"])

