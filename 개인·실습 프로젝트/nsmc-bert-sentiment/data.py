"""NSMC download/clean/split without executing remote dataset scripts."""
import csv
import hashlib
import json
import random
import urllib.request
from pathlib import Path

BASE = 'https://raw.githubusercontent.com/e9t/nsmc/master/'

def download_and_read(directory, name):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / name
    if not path.exists():
        temporary = path.with_suffix('.partial')
        with urllib.request.urlopen(BASE + name, timeout=60) as response:
            temporary.write_bytes(response.read())
        temporary.replace(path)
    with path.open(encoding='utf-8', newline='') as handle:
        rows = list(csv.DictReader(handle, delimiter='\t'))
    return rows, hashlib.sha256(path.read_bytes()).hexdigest()

def clean(rows):
    # Collapse whitespace only; keep punctuation/emoticons/negation.
    groups = {}
    empty = 0
    for row in rows:
        text = ' '.join(row['document'].split())
        if not text:
            empty += 1
            continue
        label = int(row['label'])
        if label not in (0, 1):
            raise ValueError('Unexpected label')
        groups.setdefault(text, []).append({'id': row['id'], 'text': text, 'label': label})
    conflicts = {text for text, values in groups.items() if len({r['label'] for r in values}) > 1}
    kept = [values[0] for text, values in groups.items() if text not in conflicts]
    return kept, {'raw': len(rows), 'empty': empty, 'conflicting_texts': len(conflicts),
                  'duplicate_rows': sum(len(v)-1 for v in groups.values()), 'clean': len(kept)}

def stratified_sample(rows, count, seed):
    if count <= 0 or count >= len(rows):
        return list(rows)
    if count < 2:
        raise ValueError('Sample size must be at least two')
    rng = random.Random(seed)
    result = []
    positive_count = round(count * sum(r['label'] == 1 for r in rows) / len(rows))
    for label, size in [(0, count-positive_count), (1, positive_count)]:
        group = [r for r in rows if r['label'] == label]
        result.extend(rng.sample(group, size))
    rng.shuffle(result)
    return result

def prepare(directory='data', sample_size=10000, seed=42, validation_ratio=0.2):
    if not 0 < validation_ratio < 1:
        raise ValueError('validation_ratio must be between 0 and 1')
    raw_train, train_hash = download_and_read(directory, 'ratings_train.txt')
    raw_test, test_hash = download_and_read(directory, 'ratings_test.txt')
    train_pool, train_stats = clean(raw_train)
    test, test_stats = clean(raw_test)
    # Remove test overlaps against the ENTIRE training pool, not just the sample.
    train_texts = {r['text'] for r in train_pool}
    test_before = len(test)
    test = [r for r in test if r['text'] not in train_texts]
    sampled = stratified_sample(train_pool, sample_size, seed)
    validation = stratified_sample(sampled, max(2, round(len(sampled)*validation_ratio)), seed+1)
    validation_texts = {r['text'] for r in validation}
    train = [r for r in sampled if r['text'] not in validation_texts]
    if not train or not validation:
        raise ValueError('Not enough samples to split')
    stats = {'seed': seed, 'requested_sample_size': sample_size, 'train_cleaning': train_stats,
             'test_cleaning': test_stats, 'test_train_overlap_removed': test_before-len(test),
             'sha256': {'ratings_train.txt': train_hash, 'ratings_test.txt': test_hash},
             'splits': {name: {'size': len(rows), 'negative': sum(r['label']==0 for r in rows),
                                'positive': sum(r['label']==1 for r in rows)}
                        for name, rows in [('train', train), ('validation', validation), ('test', test)]}}
    Path(directory, 'data_summary.json').write_text(json.dumps(stats, ensure_ascii=False, indent=2), encoding='utf-8')
    return train, validation, test, stats

if __name__ == '__main__':
    _, _, _, summary = prepare()
    print(json.dumps(summary, ensure_ascii=False, indent=2))
