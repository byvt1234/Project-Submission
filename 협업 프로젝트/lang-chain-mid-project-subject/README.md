# 얼굴 인식 및 AR 필터 프로젝트

> 제출용 사본입니다. 얼굴 데이터·모델·이미지·PDF는 포함하지 않았습니다. 실행 준비와 제외 범위는 [SUBMISSION.md](SUBMISSION.md)를 확인하세요.

OpenCV와 딥러닝 모델을 활용해 웹캠 영상에서 얼굴을 검출하고, 팀원 얼굴을 분류한 뒤 AR 아이템과 영상 필터를 적용하는 프로젝트입니다.

## 참여자

- 박건희
- 윤재빈
- 이승연
- 최한빈
- 허완

## 주요 기능

- OpenCV 기반 실시간 웹캠 처리
- YuNet ONNX 모델을 이용한 얼굴 검출
- ResNet18, DenseNet121 기반 얼굴 분류 모델 학습 및 비교
- 얼굴 이미지 데이터셋 수집 및 전처리
- 콧수염, 왕관, 배경 등 AR 아이템 적용
- grayscale, blur, edge, sharpen, pink 등 영상 필터 적용

## 프로젝트 구조

```text
.
├── FC/
│   ├── CAP/                 # 웹캠 실행, 얼굴 데이터셋, AR 아이템, 학습 모델
│   ├── Desnet/              # DenseNet121 학습, 평가, 추론 코드
│   └── requirements.txt     # Python 의존성 목록
├── hurwan_densenet_study/   # DenseNet 논문 및 학습 정리 자료
├── 발표용_자료/             # 발표 자료와 모델 비교 자료
└── OpenCV_팀플 과제.pdf
```

## 실행 환경

- Python
- OpenCV
- PyTorch
- torchvision
- scikit-learn
- matplotlib

의존성은 다음 명령으로 설치할 수 있습니다.

```bash
pip install -r FC/requirements.txt
```

## 실행 방법

실시간 얼굴 인식 및 필터 프로그램은 다음 명령으로 실행합니다.

```bash
python FC/CAP/camera.py
```

DenseNet 모델 학습 및 평가는 다음 파일을 사용합니다.

```bash
python FC/Desnet/train.py
python FC/Desnet/evaluate.py
```

## 데이터셋

얼굴 이미지 데이터셋은 `FC/CAP/face_dataset/` 아래에 참여자별 폴더로 구성되어 있습니다. 각 폴더 이름이 분류 클래스 이름으로 사용됩니다.

## 모델 및 자료

- `FC/CAP/models/`: ResNet, DenseNet 학습 결과와 모델 가중치
- `FC/Desnet/`: DenseNet121 학습, 평가, 추론 코드
- `발표용_자료/`: 발표용 모델 구조 및 성능 비교 자료
