# 한국어 BERT 영화 리뷰 감성 분류

과제 3의 모델 소개 → 전처리 → 미세조정 → 평가 → 직접 입력 → 오류 분석을 수행하는 프로젝트입니다.

## 빠른 시작: Colab

1. `NSMC_BERT_Project.ipynb`를 Google Colab에 업로드합니다.
2. **런타임 → 런타임 유형 변경 → GPU**를 선택합니다.
3. 위에서부터 셀을 실행합니다. 노트북에 실행 코드가 포함되어 있어 다른 파일을 업로드할 필요가 없습니다.
4. 설치 후 이미 import한 라이브러리와 충돌한다면 런타임을 다시 시작하고 실행합니다.
5. 마지막 셀에서 결과 ZIP을 다운로드합니다. Colab 임시 저장소의 결과는 세션 종료 시 사라질 수 있습니다.

## 로컬 실행: PowerShell

Python 3.10~3.12 환경을 권장합니다. GPU로 학습하려면 환경에 맞는 CUDA 지원 PyTorch를 설치해야 합니다.

```powershell
cd /path/to/project
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train.py --output outputs/run
.\.venv\Scripts\python.exe predict.py --model-dir outputs/run/model
```

이번 작업에서 만들어 둔 `.venv`는 CPU 환경입니다. 기본 학습은 GPU가 없으면 안내 오류로 종료합니다. CPU에서는 다음과 같이 실행 경로만 확인할 수 있습니다.

```powershell
.\.venv\Scripts\python.exe train.py --sample-size 20 --batch-size 2 --max-length 32 --max-steps 1 --test-size 10 --allow-cpu --output outputs/smoke
```

이것은 성능을 평가하는 본 학습이 아닙니다. 실제 제출용 결과에는 기본 설정의 본 학습을 사용하세요. 같은 출력 폴더 재사용은 거부하므로 다른 실험은 `--output outputs/run2`처럼 이름을 바꾸세요.

## 모델 및 데이터

- 모델: `klue/bert-base`, 한국어 BERT 인코더. `AutoModelForSequenceClassification`으로 2개 클래스 분류층을 추가하고 전체 파라미터를 미세조정합니다.
- 데이터: NSMC의 `ratings_train.txt` 150,000개와 `ratings_test.txt` 50,000개.
- 라벨: 0 부정, 1 긍정. 중립 평점은 원 데이터에서 제외됩니다.
- 학습·검증: 정제된 학습 풀에서 10,000개를 라벨 비율에 맞춰 추출한 뒤 8,000/2,000개로 분리합니다.
- 테스트: 빈 문장, 중복·상충 라벨, 학습 풀과 같은 문장을 제외한 48,416개. 원본 50,000개 벤치마크와 평가 대상이 다르므로 숫자를 직접 비교하지 않습니다.
- 데이터 출처를 SHA-256으로 기록합니다. 자동 다운로드한 파일을 임의 수정하지 마세요.

원격 데이터 로딩 스크립트를 실행하지 않고 공식 저장소의 TSV를 읽습니다. 빈 문장과 같은 텍스트의 중복을 제거하고, 같은 텍스트에 서로 다른 라벨이 있으면 해당 텍스트를 제외합니다. 테스트와 전체 학습 풀의 겹침을 제거하여 샘플링 이후에도 평가 누수를 막습니다. 텍스트 정규화는 공백 정리에 한정합니다. 느낌표, 이모티콘, 부정 표현은 유지합니다.

## Tokenizer와 학습 설정

`AutoTokenizer`로 `input_ids`, `attention_mask`, `token_type_ids`를 만들고 최대 128토큰으로 자릅니다. `DataCollatorWithPadding`으로 배치 내 최대 길이에 맞춰 패딩합니다. 문자열 라벨이 아닌 정수 `labels`를 사용합니다.

기본 설정: seed 42, 3 epoch, learning rate 2e-5, batch size 16, weight decay 0.01, warmup ratio 0.1. GPU에서는 FP16을 사용합니다. 메모리가 부족하면 batch size를 8 또는 4로 줄이세요. 검증 Macro F1이 가장 높은 체크포인트를 선택한 뒤 테스트를 한 번 평가합니다. 테스트 성능을 보며 설정을 조정하지 마세요.

분류층이 새로 초기화됐다는 메시지는 정상입니다. 사전학습 BERT를 직접 감성 분류기로 사용하는 것이 아니라 그 분류층을 함께 학습합니다.

## 결과 파일

| 파일 | 내용 |
|---|---|
| `run_config.json` | 실제 환경, 모델 commit, 학습 설정과 데이터 통계 |
| `metrics.json` | 실제 Accuracy, Macro F1, 클래스별 Precision/Recall/F1, 혼동행렬 |
| `training_history.csv` | 학습·검증 loss와 검증 지표 |
| `loss_curve.png` | 학습·검증 loss 그래프 |
| `confusion_matrix.png` | 실제 클래스와 예측 클래스 비교 |
| `test_predictions.csv` | 평가한 모든 문장의 예측 |
| `error_analysis.csv` | 점수가 높은 오분류 최대 100개와 분석용 빈 칸 |
| `model/` | 저장한 미세조정 모델과 tokenizer |

## 직접 입력 및 분석

노트북의 예시 문장과 직접 입력 셀, 또는 `predict.py`를 사용합니다. 긍정/부정과 두 클래스 softmax 점수를 표시합니다. 점수는 실제 정답 확률로 보정된 값이 아닙니다. 입력이 학습 최대 길이를 초과하면 `truncated`가 true가 됩니다.

오류 분석 CSV에서 20개를 선정해 반어법, 부정 표현, 복합 감정, 오타, 라벨 의심 등의 유형을 적어 보세요. 모델의 예측만 보고 라벨을 자동 변경하지 않습니다. 평가 데이터에서 발견한 문제를 학습 데이터로 바로 추가하면 새롭고 독립적인 테스트 데이터가 필요합니다.

## 출처

- [KLUE BERT 모델 카드](https://huggingface.co/klue/bert-base)
- [NSMC 공식 저장소](https://github.com/e9t/nsmc)
- [Hugging Face 문장 분류 가이드](https://huggingface.co/docs/transformers/tasks/sequence_classification)
