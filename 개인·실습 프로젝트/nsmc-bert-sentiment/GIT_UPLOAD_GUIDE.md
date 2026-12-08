# Git 업로드 파일 분류

이 저장소의 범위는 `sentiment_project` 프로젝트다. 상위 폴더의 논문 PDF, 과제 1·2 문서, 배포 ZIP, PDF 렌더링 임시 파일은 포함하지 않는다. 제외는 로컬 파일 삭제를 의미하지 않는다.

## 업로드할 파일

| 파일 | 이유 |
|---|---|
| `data.py`, `train.py`, `predict.py` | 다운로드·전처리·학습·평가·예측 코드 |
| `NSMC_BERT_Project.ipynb` | 출력과 실행 번호가 비어 있는 실행 노트북 |
| `build_notebook.py` | 로컬 코드에서 노트북 재생성 |
| `check_data.py`, `check_inference.py` | 누수 및 저장 모델 예측 검증 |
| `requirements.txt` | 다른 환경에서 설치할 의존성 |
| `README.md`, `REPORT_TEMPLATE.md`, `VALIDATION.md` | 실행 방법, 보고서 틀, 실제 검증 범위 |
| `.gitignore`, `.gitattributes`, 이 문서 | 제외 규칙과 텍스트 파일 관리 |

## 업로드하지 않을 파일

| 분류 | 경로·패턴 | 제외 이유 |
|---|---|---|
| 비밀 정보 | `.env`, `.env.*`, `*.pem`, `*.key`, `credentials.json`, `token.json` | 토큰·비밀번호·개인 키 노출 방지. `.env.example`에는 실제 값을 넣지 않는다. |
| Python 환경 | `.venv/`, `venv/`, `env/` | 크고 운영체제에 종속됨. requirements로 다시 설치 가능 |
| 다운로드 캐시 | `.hf-cache/` | 사전학습 모델과 다운로드 캐시는 다시 받을 수 있음 |
| 원본 데이터 | `data/` | 공식 출처에서 재다운로드. 중복 저장과 데이터 재배포를 피함 |
| 학습 결과 | `outputs/`, `runs/`, `wandb/` | 체크포인트·가중치·예측 CSV·로그는 소스와 분리 |
| 모델 가중치 | `*.pt`, `*.pth`, `*.bin`, `*.safetensors`, `*.ckpt`, `*.onnx` | 대용량 바이너리. 필요하면 별도 승인된 모델 저장소나 Git LFS 사용 |
| 임시 파일 | `__pycache__/`, `*.py[cod]`, `.pytest_cache/`, `.ipynb_checkpoints/`, `*.log` | 자동 생성되며 재현에 불필요 |
| 로컬 설정 | `.idea/`, `.vscode/`, `requirements-local-lock.txt` | 개인 작업 환경 및 이번 CPU 검증 환경에 종속됨 |
| 압축 묶음 | `*.zip` | 이미 관리하는 소스를 다시 담은 중복 파일 |

평가 수치와 그래프를 제출하거나 공유하려면 검토한 결과만 별도 `reports/`에 넣을 수 있다. 테스트 리뷰 원문, 민감한 입력, 모델 가중치를 함께 복사하지 않는다. 기능 검증용 smoke 지표를 본 학습 성능으로 표시하지 않는다.

## 커밋 전에 확인

```powershell
git status --short
git diff --cached --stat
git diff --cached
git ls-files
```

노트북을 직접 실행했다면 커밋 전에 `python build_notebook.py`로 다시 생성하여 출력·실행 번호를 비운다. 실제 입력이나 로그가 들어간 셀도 확인한다. `.gitignore`는 이미 추적한 파일을 자동으로 제외하지 않으므로, 이후 추가한 파일은 반드시 staged diff를 확인한다.
