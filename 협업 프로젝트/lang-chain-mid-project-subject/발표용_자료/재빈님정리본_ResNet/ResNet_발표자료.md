# ResNet18 전이학습으로 등록 얼굴 분류하기

**CNN 전이학습 프로젝트 — ResNet Part**
사전학습 ResNet18
ResNet인가 — 잔차 학습

- 깊은 CNN일수록 오히려 학습이 안 되는 "열화 문제"가 존재
- 목표 함수 H(x)를 직접 배우지 않고, 잔차 F(x) = H(x) − x 만 학습
- 지름길 연결에는 추가 파라미터가 거의 없어, 원 논문 기준 152층까지도 안정적 학습 가능
- ImageNet 사전학습 가중치가 풍부해, 300장 규모의 소량 데이터 전이학습에 특히 유리

**블록 구조**: `x (입력)` → `Conv 3×3 + BN + ReLU` → `Conv 3×3 + BN` → `(+) 지름길 연결(x)` → 출력 `F(x) + x`

---

## 모델 구성 — Backbone Freeze

**적용 방식**

- ImageNet 사전학습 ResNet18 (`models.resnet18`, `weights=IMAGENET1K_V1`)
- backbone 전체 `requires_grad = False` → 역전파·갱신 없음 (feature extractor)
- 마지막 `model.fc` 를 `Linear(512, 3)` 으로 교체 → 등록 인원 수만큼 출력
- 학습되는 것은 새 `fc` 층 1,539개 파라미터뿐 — 300장으로도 과적합 없이 수렴

```python
model.fc = nn.Linear(model.fc.in_features, 3)
```

| 구분 | 파라미터 수 | 비율 |
|---|---|---|
| 학습 대상 (fc) | 1,539 | 0.014% |
| 동결 (backbone) | 11,176,512 | 99.986% |
| **전체** | **11,178,051** | 100% |

---

## 데이터 파이프라인

| 단계 | 내용 |
|---|---|
| 01. 수집 | 인당 100장 내외 수집. 조명·각도·표정 다양화 |
| 02. 정렬 / 크롭 | 얼굴 검출 후 224×224로 정렬·크롭 |
| 03. 분할 | stratified 8:2 → 학습 240장 · 검증 60장 |
| 04. 증강 | RandomResizedCrop · Flip · Affine · ColorJitter · RandomErasing |

> 핵심: 파일 복사 없이 인덱스만 stratified 분할(`TransformView`) → train/val에 서로 다른 transform 적용

---

## 학습 하이퍼파라미터

| 항목 | 값 |
|---|---|
| Optimizer | AdamW (lr = 1e-3, weight_decay = 1e-4) |
| Loss | CrossEntropyLoss (label_smoothing = 0.1) |
| Scheduler | ReduceLROnPlateau (factor 0.5, patience 2) |
| Batch size | 32 |
| Epoch | ≤20 (Early Stopping patience 5) |
| Seed | 2026 (재현성 고정) |


- 검증셋 60장 — 표본이 작아 100%가 다소 낙관적일 수 있음
- 촬영 세션(회차) 단위 분리 여부 재점검 필요 — 데이터 누수 가능성
- 실사용 환경(조명·각도·마스크 등) 변화에 대한 강건성 미검증

**다음 단계**

- seed 2~3개 반복 학습 → 평균 ± 편차로 신뢰도 보강
- 새로 촬영한 사진으로 held-out 테스트셋 별도 구성
- OpenCV(YuNet) 얼굴 검출 파이프라인과 실시간 연동
- layer4 부분 미세조정 등 추가 실험으로 상한선 탐색

