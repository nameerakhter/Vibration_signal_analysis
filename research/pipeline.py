"""Run every seed and load, then write public/data/model/results.json."""

import json
import platform
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import scipy
import sklearn
import torch
from sklearn.metrics import balanced_accuracy_score, confusion_matrix

from data import CLASSES, LOADS, PUBLIC, windows
from model import active_features, fit_classifier, untrained_cnn_accuracy

SEEDS = range(10)


def main():
    with ProcessPoolExecutor(max_workers=len(LOADS)) as pool:
        runs = list(pool.map(run_load, LOADS))
    accuracy = np.array([run["accuracy"] for run in runs])  # train load, seed, test load
    results = {
        "label": "2026 re-run",
        "seeds": list(SEEDS),
        "versions": {
            "python": platform.python_version(),
            "torch": torch.__version__,
            "scikit-learn": sklearn.__version__,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "classes": CLASSES,
        "loads": [
            {
                "load": load,
                "windows": {
                    part: np.bincount(windows(load, part)[1]).tolist() for part in ("train", "test")
                },
                "cnnPca": summary(accuracy[load, :, load]),
                "balanced": summary(np.array(runs[load]["balanced"])),
                "untrainedCnn": summary(np.array(runs[load]["untrained"])),
                "activeFeatures": runs[load]["active"],
                "confusion": np.mean(runs[load]["confusion"], axis=0).tolist(),
            }
            for load in LOADS
        ],
        "crossLoad": {
            "mean": accuracy.mean(1).tolist(),
            "std": accuracy.std(1, ddof=1).tolist(),
        },
    }
    target = PUBLIC / "model"
    target.mkdir(exist_ok=True)
    (target / "results.json").write_text(json.dumps(results, indent=2))
    for row in results["loads"]:
        for name in ("cnnPca", "balanced", "untrainedCnn"):
            print(row["load"], name, f"{row[name]['mean']:.2f} ± {row[name]['std']:.2f}")
    print(accuracy.mean(1).round(2))


def run_load(load: int) -> dict:
    torch.set_num_threads(2)
    x, y = windows(load, "train")
    tests = [windows(other, "test") for other in LOADS]
    accuracy, confusion, untrained, active, balanced = [], [], [], [], []
    for seed in SEEDS:
        classifier = fit_classifier(x, y, seed)
        predictions = [classifier.predict(x_test) for x_test, _ in tests]
        accuracy.append(
            [100 * float((p == y_test).mean()) for p, (_, y_test) in zip(predictions, tests)]
        )
        confusion.append(confusion_matrix(tests[load][1], predictions[load], labels=range(4)))
        balanced.append(100 * float(balanced_accuracy_score(tests[load][1], predictions[load])))
        active.append(active_features(classifier, x))
        untrained.append(100 * untrained_cnn_accuracy(x, y, *tests[load], seed))
    return {
        "accuracy": accuracy,
        "confusion": confusion,
        "untrained": untrained,
        "active": active,
        "balanced": balanced,
    }


def summary(values: np.ndarray) -> dict:
    """Percent. The deviation is the sample standard deviation over seeds."""
    return {
        "mean": float(values.mean()),
        "std": float(values.std(ddof=1)),
        "seeds": values.tolist(),
    }


if __name__ == "__main__":
    main()
