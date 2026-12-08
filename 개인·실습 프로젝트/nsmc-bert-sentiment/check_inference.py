"""Check a real saved model's reload, scores, and boundary inputs."""
import argparse
from predict import load_predictor

def main(model_dir):
    predict = load_predictor(model_dir)
    result = predict('정말 재미있는 영화였다.')
    assert abs(result['negative_score'] + result['positive_score'] - 1) < 1e-5
    assert predict('좋은 영화 ' * 600)['truncated']
    try:
        predict('   ')
    except ValueError:
        pass
    else:
        raise AssertionError('Empty input accepted')
    print('PASS: model reload, score sum, long input truncation, empty input rejection')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', default='outputs/smoke_verified/model')
    main(parser.parse_args().model_dir)
