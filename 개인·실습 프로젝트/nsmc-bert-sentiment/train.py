"""Fine-tune KLUE BERT and export actual metrics and error examples."""
import argparse
import json
import platform
from pathlib import Path
from data import prepare, stratified_sample

def run(sample_size=10000, epochs=3, batch_size=16, max_length=128,
        output='outputs/run', data_dir='data', seed=42, test_size=0,
        max_steps=-1, allow_cpu=False):
    import numpy as np
    import pandas as pd
    import torch
    import transformers
    import sklearn
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix, ConfusionMatrixDisplay
    from transformers import (AutoTokenizer, AutoModelForSequenceClassification,
                              DataCollatorWithPadding, Trainer, TrainingArguments, set_seed)
    if not torch.cuda.is_available() and not allow_cpu:
        raise RuntimeError('GPU unavailable. Use Colab GPU, or --allow-cpu for a small smoke run.')
    if sample_size < 10 and sample_size != 0:
        raise ValueError('sample_size must be 0 (full data) or at least 10')
    set_seed(seed)
    out = Path(output)
    if out.exists() and any(out.iterdir()):
        raise FileExistsError('Choose a new output directory to avoid mixing different runs.')
    out.mkdir(parents=True, exist_ok=True)
    model_name = 'klue/bert-base'
    train_rows, val_rows, test_rows, summary = prepare(data_dir, sample_size, seed)
    test_rows = stratified_sample(test_rows, test_size, seed+2)
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(
        model_name, num_labels=2, id2label={0: 'NEGATIVE', 1: 'POSITIVE'},
        label2id={'NEGATIVE': 0, 'POSITIVE': 1})
    class Reviews(torch.utils.data.Dataset):
        def __init__(self, rows):
            self.rows = rows
            self.tokens = tokenizer([r['text'] for r in rows], truncation=True, max_length=max_length)
        def __len__(self):
            return len(self.rows)
        def __getitem__(self, index):
            return {**{k: v[index] for k,v in self.tokens.items()}, 'labels': self.rows[index]['label']}
    def metrics(prediction):
        logits, labels = prediction
        predicted = np.argmax(logits, axis=-1)
        return {'accuracy': accuracy_score(labels, predicted),
                'macro_f1': f1_score(labels, predicted, average='macro', zero_division=0)}
    warmup_ratio = 0.0 if max_steps > 0 else 0.1
    config = dict(model=model_name, sample_size=sample_size, epochs=epochs, batch_size=batch_size,
                  max_length=max_length, seed=seed, learning_rate=2e-5, test_size=test_size,
                  max_steps=max_steps, warmup_ratio=warmup_ratio, python=platform.python_version(), torch=torch.__version__,
                  transformers=transformers.__version__, sklearn=sklearn.__version__,
                  device=torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU',
                  model_commit=getattr(model.config, '_commit_hash', None), data=summary)
    (out/'run_config.json').write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding='utf-8')
    args = TrainingArguments(output_dir=str(out/'checkpoints'), learning_rate=2e-5,
        per_device_train_batch_size=batch_size, per_device_eval_batch_size=batch_size,
        num_train_epochs=epochs, max_steps=max_steps, weight_decay=0.01,
        warmup_ratio=warmup_ratio, eval_strategy='epoch', save_strategy='epoch',
        load_best_model_at_end=True, metric_for_best_model='macro_f1', greater_is_better=True,
        save_total_limit=1, logging_steps=1 if max_steps > 0 else 10, report_to='none', seed=seed, data_seed=seed,
        dataloader_num_workers=0, fp16=torch.cuda.is_available())
    trainer = Trainer(model=model, args=args, train_dataset=Reviews(train_rows),
        eval_dataset=Reviews(val_rows), processing_class=tokenizer,
        data_collator=DataCollatorWithPadding(tokenizer), compute_metrics=metrics)
    print('Training:', len(train_rows), 'Validation:', len(val_rows), 'Test:', len(test_rows), flush=True)
    trainer.train()
    # The test split never enters training or checkpoint selection.
    result = trainer.predict(Reviews(test_rows), metric_key_prefix='test')
    predictions = result.predictions.argmax(axis=-1)
    probabilities = torch.softmax(torch.tensor(result.predictions), dim=-1).numpy()
    report = classification_report(result.label_ids, predictions, labels=[0,1],
        target_names=['NEGATIVE','POSITIVE'], output_dict=True, zero_division=0)
    actual = {'status': 'completed', 'smoke_run': max_steps > 0,
              'evaluation_scope': 'sampled_test' if test_size else 'cleaned_full_test',
              'test_count': len(test_rows), 'metrics': result.metrics, 'classification_report': report,
              'confusion_matrix': confusion_matrix(result.label_ids, predictions, labels=[0,1]).tolist()}
    (out/'metrics.json').write_text(json.dumps(actual, ensure_ascii=False, indent=2), encoding='utf-8')
    history = pd.DataFrame(trainer.state.log_history)
    history.to_csv(out/'training_history.csv', index=False, encoding='utf-8-sig')
    fig, ax = plt.subplots()
    for column, label in [('loss','Training loss'),('eval_loss','Validation loss')]:
        if column in history:
            points = history.dropna(subset=[column])
            ax.plot(points['step'], points[column], marker='o', label=label)
    ax.set(xlabel='Step', ylabel='Loss', title='KLUE BERT / NSMC')
    ax.legend()
    fig.tight_layout(); fig.savefig(out/'loss_curve.png'); plt.close(fig)
    fig, ax = plt.subplots()
    ConfusionMatrixDisplay.from_predictions(result.label_ids, predictions, labels=[0,1],
        display_labels=['NEGATIVE','POSITIVE'], ax=ax, colorbar=False)
    fig.tight_layout(); fig.savefig(out/'confusion_matrix.png'); plt.close(fig)
    evaluated = pd.DataFrame(test_rows)
    evaluated['prediction'] = predictions
    evaluated['score'] = probabilities.max(axis=-1)
    evaluated['correct'] = predictions == result.label_ids
    evaluated.to_csv(out/'test_predictions.csv', index=False, encoding='utf-8-sig')
    errors = evaluated[~evaluated['correct']].sort_values('score', ascending=False).copy()
    errors['error_category'] = ''; errors['analysis'] = ''
    errors.head(100).to_csv(out/'error_analysis.csv', index=False, encoding='utf-8-sig')
    trainer.save_model(str(out/'model')); tokenizer.save_pretrained(out/'model')
    (out/'model'/'inference_settings.json').write_text(json.dumps({'max_length': max_length}), encoding='utf-8')
    print(json.dumps(actual, ensure_ascii=False, indent=2))
    return out

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--sample-size', type=int, default=10000)
    parser.add_argument('--epochs', type=float, default=3)
    parser.add_argument('--batch-size', type=int, default=16)
    parser.add_argument('--max-length', type=int, default=128)
    parser.add_argument('--output', default='outputs/run')
    parser.add_argument('--data-dir', default='data')
    parser.add_argument('--seed', type=int, default=42)
    parser.add_argument('--test-size', type=int, default=0)
    parser.add_argument('--max-steps', type=int, default=-1)
    parser.add_argument('--allow-cpu', action='store_true')
    run(**vars(parser.parse_args()))
