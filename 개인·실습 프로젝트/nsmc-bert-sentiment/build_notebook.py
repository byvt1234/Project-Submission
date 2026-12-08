"""Build a self-contained Colab notebook using the exact tested scripts."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
cells = []
def markdown(text):
    cells.append({'cell_type':'markdown', 'metadata':{}, 'source':text.splitlines(True)})
def code(text):
    cells.append({'cell_type':'code', 'metadata':{}, 'execution_count':None,
                  'outputs':[], 'source':text.splitlines(True)})

markdown('''# 과제 3. 한국어 BERT 영화 리뷰 감성 분류

모델 `klue/bert-base` / 데이터 NSMC / 부정 0, 긍정 1.

Colab에서 **런타임 → 런타임 유형 변경 → GPU**를 선택한 뒤 순서대로 실행하세요.
아래 노트북에 필요한 스크립트가 모두 포함되어 있습니다. 실행 전 출력은 비어 있으며 성능 수치를 미리 넣지 않았습니다.
GPU 학습 시간과 성능은 실행 환경에 따라 달라집니다. 기본 학습은 8,000개, 검증 2,000개, 테스트는 정제된 전체 데이터입니다.
''')
markdown('## 1. 라이브러리와 환경')
code('%pip install "transformers==4.57.1" "torch>=2.6,<3" "accelerate>=1.0,<2" "scikit-learn>=1.5,<2" "pandas>=2.2,<3" "matplotlib>=3.9,<4" safetensors\n')
code('''import torch
print('PyTorch:', torch.__version__)
print('CUDA:', torch.cuda.is_available())
if torch.cuda.is_available():
    print(torch.cuda.get_device_name(0))
else:
    print('본 학습에는 GPU 런타임을 선택하세요.')
''')
markdown('''## 2. 데이터 다운로드·정제·분할

다음 셀은 읽을 수 있는 Python 스크립트를 생성합니다. 빈 리뷰와 중복을 처리하고, 같은 텍스트의 상충 라벨을 제외합니다.
전체 학습 풀과 테스트 간 중복을 제거합니다. 학습·검증 분할은 라벨 비율을 유지하며 seed를 고정합니다.
원문이 가진 감성 단서를 유지하도록 공백만 정리합니다.
''')
code('%%writefile data.py\n'+(root/'data.py').read_text(encoding='utf-8'))
code('''from data import prepare
train_rows, validation_rows, test_rows, summary = prepare()
import json
print(json.dumps(summary, ensure_ascii=False, indent=2))
print(train_rows[:3])
''')
markdown('''## 3. Tokenizer 전처리 확인

서브워드로 변환하고 최대 128토큰으로 제한합니다. 학습에서는 배치마다 동적 패딩을 사용합니다.
여기서는 원문·토큰·입력 ID·마스크를 직접 확인합니다.
''')
code('''from transformers import AutoTokenizer
tokenizer = AutoTokenizer.from_pretrained('klue/bert-base')
example = train_rows[0]['text']
encoded = tokenizer(example, truncation=True, max_length=128)
print('원문:', example)
print('토큰:', tokenizer.convert_ids_to_tokens(encoded['input_ids']))
print('입력:', encoded)
''')
markdown('''## 4. 사전학습 모델 Fine-tuning

새로운 분류층과 BERT 전체를 학습합니다. 분류층 초기화 경고는 정상입니다.
검증 Macro F1으로 최적 체크포인트를 선택한 뒤에만 테스트를 평가합니다.
학습률 2e-5, 3 epoch, batch 16, warmup 0.1, weight decay 0.01입니다.
메모리가 부족하면 batch를 8/4로 줄이고 출력 폴더도 새 이름으로 변경하세요.
''')
code('%%writefile train.py\n'+(root/'train.py').read_text(encoding='utf-8'))
code('''from train import run
OUTPUT = 'outputs/run'
result_dir = run(sample_size=10000, epochs=3, batch_size=16, max_length=128, output=OUTPUT)
''')
markdown('''## 5. 실제 학습 과정과 성능 평가

아래 결과는 바로 위 학습을 끝낸 뒤 생성된 실제 파일에서 읽습니다.
테스트 정제 후 크기와 Accuracy, Macro F1, 클래스별 Precision/Recall/F1을 함께 기록하세요.
원본 50,000개 테스트의 공개 성능과 직접 비교하지 마세요.
''')
code('''from pathlib import Path
import pandas as pd
from IPython.display import display, Image
metrics = json.loads(Path(OUTPUT, 'metrics.json').read_text(encoding='utf-8'))
print(json.dumps(metrics, ensure_ascii=False, indent=2))
display(pd.read_csv(Path(OUTPUT, 'training_history.csv')).tail(10))
display(Image(filename=str(Path(OUTPUT, 'loss_curve.png'))))
display(Image(filename=str(Path(OUTPUT, 'confusion_matrix.png'))))
''')
markdown('## 6. 새로운 문장 직접 입력\n\n학습한 모델을 다시 불러옵니다. 점수는 보정된 실제 정확도가 아니며 중립 클래스는 없습니다.')
code('%%writefile predict.py\n'+(root/'predict.py').read_text(encoding='utf-8'))
code('''from predict import load_predictor
predict = load_predictor(Path(OUTPUT, 'model'))
examples = [
    '연기도 좋고 이야기에도 몰입해서 정말 재미있게 봤다.',
    '전개가 지루해서 끝까지 보기 힘들었다.',
    '기대하지 않았는데 생각보다 괜찮았다.',
    '배우는 좋았지만 이야기가 너무 별로였다.',
    '덕분에 두 시간 동안 아주 푹 잤네요.',
]
example_results = pd.DataFrame([predict(text) for text in examples])
display(example_results)
example_results.to_csv(Path(OUTPUT, 'example_predictions.csv'), index=False, encoding='utf-8-sig')
''')
code('''# 이 셀을 다시 실행해 다른 문장을 시험하세요.
my_review = input('영화 리뷰를 입력하세요: ')
print(json.dumps(predict(my_review), ensure_ascii=False, indent=2))
''')
markdown('''## 7. 오류 분석 및 개선

오분류 20개를 읽고 `error_category`, `analysis`를 직접 작성하세요.
반어법, 부정 표현, 복합 감정, 오타, 라벨 의심, 도메인 차이를 검토합니다.
실제 오류를 확인하기 전에는 이런 문제가 발생했다고 단정하지 마세요.
중립 데이터 추가, 도메인별 미세조정, early stopping 등은 관찰한 문제에 연결합니다.
테스트 오류로 개선 방향을 정했다면 최종 검증에는 새로운 독립 평가 데이터가 필요합니다.
''')
code('''errors = pd.read_csv(Path(OUTPUT, 'error_analysis.csv'))
display(errors.head(20))
''')
markdown('## 8. 결과 저장\n\nColab 세션 종료 전에 ZIP을 내려받으세요. 가중치까지 저장하므로 파일이 클 수 있습니다.')
code('''import shutil
archive = shutil.make_archive('nsmc_bert_results', 'zip', OUTPUT)
print('결과 ZIP:', archive)
try:
    from google.colab import files
    files.download(archive)
except ImportError:
    print('로컬에서는 표시된 ZIP 파일을 사용하세요.')
''')
markdown('''## 참고 자료

- [KLUE BERT 모델 카드](https://huggingface.co/klue/bert-base)
- [NSMC 공식 저장소](https://github.com/e9t/nsmc)
- [Hugging Face 문장 분류 가이드](https://huggingface.co/docs/transformers/tasks/sequence_classification)
''')
notebook = {'cells':cells, 'metadata':{'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'},
           'language_info':{'name':'python','version':'3.12'}, 'accelerator':'GPU'}, 'nbformat':4, 'nbformat_minor':5}
# Stable ids meet notebook format 4.5.
for index, cell in enumerate(cells): cell['id'] = f'cell-{index:03}'
(root/'NSMC_BERT_Project.ipynb').write_text(json.dumps(notebook, ensure_ascii=False, indent=2), encoding='utf-8')
print('Created self-contained notebook:', len(cells), 'cells')
