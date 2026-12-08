"""Meaningful checks for data leakage and conflicting labels."""
from data import clean, prepare

def main():
    cleaned, stats = clean([
        {'id':'1','document':'  좋은  영화 ','label':'1'},
        {'id':'2','document':'좋은 영화','label':'1'},
        {'id':'3','document':'모순','label':'0'},
        {'id':'4','document':'모순','label':'1'},
        {'id':'5','document':' ','label':'0'}])
    assert cleaned == [{'id':'1','text':'좋은 영화','label':1}]
    assert stats['conflicting_texts'] == 1 and stats['empty'] == 1
    train, validation, test, stats = prepare()
    texts = [{r['text'] for r in rows} for rows in (train, validation, test)]
    assert not texts[0] & texts[1]
    assert not texts[0] & texts[2]
    assert not texts[1] & texts[2]
    assert all(len(rows) == len(unique) for rows,unique in zip((train,validation,test),texts))
    assert all({r['label'] for r in rows} == {0,1} for rows in (train,validation,test))
    print('PASS: conflicting labels, empty reviews, uniqueness, split leakage, both labels')

if __name__ == '__main__': main()
