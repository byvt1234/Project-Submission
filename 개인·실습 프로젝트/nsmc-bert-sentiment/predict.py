"""Interactive predictions from the fine-tuned model only."""
import argparse
import json
from pathlib import Path

def load_predictor(model_dir):
    import torch
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    path = Path(model_dir)
    if not (path/'inference_settings.json').exists():
        raise FileNotFoundError('Fine-tuned model missing. Complete train.py first.')
    length = json.loads((path/'inference_settings.json').read_text())['max_length']
    tokenizer = AutoTokenizer.from_pretrained(path, local_files_only=True)
    model = AutoModelForSequenceClassification.from_pretrained(path, local_files_only=True)
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    model.to(device).eval()
    def predict(text):
        if not text.strip():
            raise ValueError('문장을 입력하세요.')
        text = ' '.join(text.split())
        original_length = len(tokenizer(text, verbose=False)['input_ids'])
        inputs = tokenizer(text, return_tensors='pt', truncation=True, max_length=length).to(device)
        with torch.inference_mode():
            probabilities = model(**inputs).logits.softmax(dim=-1)[0].cpu().tolist()
        label = max(range(2), key=lambda i: probabilities[i])
        return {'text': text, 'label': '긍정' if label else '부정',
                'negative_score': probabilities[0], 'positive_score': probabilities[1],
                'truncated': original_length > length}
    return predict

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', default='outputs/run/model')
    parser.add_argument('--text')
    args = parser.parse_args()
    predictor = load_predictor(args.model_dir)
    if args.text:
        print(json.dumps(predictor(args.text), ensure_ascii=False, indent=2))
    else:
        print('종료하려면 /quit 입력. 점수는 보정된 실제 정확도가 아닙니다.')
        while True:
            try:
                text = input('리뷰> ')
                if text.strip() == '/quit': break
                print(json.dumps(predictor(text), ensure_ascii=False, indent=2))
            except (EOFError, KeyboardInterrupt): break
            except ValueError as error: print(error)
