"""모델 성능이 아니라 시간 정렬과 데이터 누출 방지를 검증한다."""
from pathlib import Path
import tempfile
import unittest
import numpy as np
import pandas as pd
from config import Config
from src.data import prepare


class DataIntegrityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config = Config()
        cls.datasets, cls.audit, cls.dates, cls.target, cls.splits = prepare(cls.config)

    def test_splits_and_exact_horizon(self):
        for split, ids in self.splits.items():
            times = self.dates[ids + self.config.horizon]
            delta = times.to_numpy() - self.dates[ids].to_numpy()
            self.assertTrue((delta == np.timedelta64(6, 'h')).all())
            self.assertTrue(np.isfinite(self.target[ids + 6]).all())
            if split == 'train':
                self.assertTrue((times.year <= 2012).all())
            else:
                self.assertTrue((times.year == {'val': 2013, 'test': 2014}[split]).all())
                self.assertTrue((self.dates[ids].year == {'val': 2013, 'test': 2014}[split]).all())

    def test_all_windows_finite_and_models_aligned(self):
        for split in self.splits:
            uni = self.datasets['univariate'][split]
            multi = self.datasets['multivariate'][split]
            np.testing.assert_array_equal(uni.origins, multi.origins)
            for t in multi.origins:
                self.assertTrue(np.isfinite(multi.features[t-23:t+1].numpy()).all())
            x, _ = multi[0]
            self.assertEqual(tuple(x.shape), (24, 8))

    def test_future_values_do_not_change_training_or_scaler(self):
        original = pd.read_csv(self.config.data_path)
        original.loc[original.year >= 2013, ['pm2.5', 'TEMP', 'DEWP', 'PRES']] = 99999
        with tempfile.TemporaryDirectory() as folder:
            changed_path = Path(folder) / 'changed.csv'
            original.to_csv(changed_path, index=False)
            changed, audit, _, _, splits = prepare(Config(data_path=changed_path))
        np.testing.assert_array_equal(self.splits['train'], splits['train'])
        np.testing.assert_allclose(self.audit['x_mean'], audit['x_mean'])
        np.testing.assert_allclose(self.audit['x_std'], audit['x_std'])
        self.assertEqual(self.audit['y_mean'], audit['y_mean'])
        self.assertEqual(self.audit['y_std'], audit['y_std'])
        for index in [0, len(splits['train'])-1]:
            old_x, old_y = self.datasets['multivariate']['train'][index]
            new_x, new_y = changed['multivariate']['train'][index]
            np.testing.assert_array_equal(old_x.numpy(), new_x.numpy())
            self.assertEqual(old_y.item(), new_y.item())


if __name__ == '__main__':
    unittest.main()
