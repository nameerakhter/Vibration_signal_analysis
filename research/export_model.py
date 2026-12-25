"""Export one trained classifier for the browser, its test windows, and a parity fixture.

The model is seed 0, load 0: the first run of the first load, not the best run.
"""

import json
from pathlib import Path

import numpy as np
import torch

from data import CLASSES, LOADS, PUBLIC, window_starts, windows
from model import active_features, fit_classifier

SEED = 0
LOAD = 0
FIXTURE = Path(__file__).parent / "parity.fixture.json"


def main():
    torch.set_num_threads(2)
    x_train, y_train = windows(LOAD, "train")
    classifier = fit_classifier(x_train, y_train, SEED)
    convs = [classifier.cnn[i] for i in (0, 3, 6)]
    svm, pca = classifier.svm, classifier.pca
    arrays = {
        "scalerMin": classifier.low,
        "scalerMax": classifier.high,
        **{f"conv{i}Weight": conv.weight.detach().numpy() for i, conv in enumerate(convs, 1)},
        **{f"conv{i}Bias": conv.bias.detach().numpy() for i, conv in enumerate(convs, 1)},
        "pcaMean": pca.mean_,
        "pcaComponents": pca.components_,
        "supportVectors": svm.support_vectors_,
        "dualCoef": svm.dual_coef_,
        "intercept": svm.intercept_,
    }
    layout, offset = {}, 0
    for name, array in arrays.items():
        layout[name] = {"shape": list(array.shape), "offset": offset}
        offset += array.size

    tests = [windows(load, "test") for load in LOADS]
    projections = [classifier.project(x) for x, _ in tests]
    predictions = [svm.predict(projection) for projection in projections]
    manifest = {
        "label": "2026 re-run",
        "seed": SEED,
        "load": LOAD,
        "classes": CLASSES,
        "gamma": float(svm._gamma),
        "activationMax": activation_max(classifier, x_train),
        "explainedVariance": [float(v) for v in pca.explained_variance_ratio_[:2]],
        "activeFeatures": active_features(classifier, x_train),
        "supportCounts": svm.n_support_.tolist(),
        "length": offset,
        "arrays": layout,
        "accuracy": [100 * float((p == y).mean()) for p, (_, y) in zip(predictions, tests)],
    }
    target = PUBLIC / "model"
    target.mkdir(exist_ok=True)
    flat = np.concatenate([array.ravel() for array in arrays.values()]).astype("<f4")
    flat.tofile(target / "model.bin")
    (target / "model.json").write_text(json.dumps(manifest, indent=2))

    starts = list(window_starts("test"))
    points = [
        {
            "condition": CLASSES[y[i]],
            "load": load,
            "start": starts[i % len(starts)],
            "pc1": round(float(projections[load][i, 0]), 7),
            "pc2": round(float(projections[load][i, 1]), 7),
            "predicted": CLASSES[predictions[load][i]],
        }
        for load, (_, y) in enumerate(tests)
        for i in range(len(y))
    ]
    (target / "test-windows.json").write_text(json.dumps(points, separators=(",", ":")))
    write_fixture(points, projections, predictions)
    print("accuracy per load", manifest["accuracy"], "support vectors", manifest["supportCounts"])


def activation_max(classifier, x: np.ndarray) -> list[float]:
    """Largest activation per conv layer over the training windows: the heatmap scale."""
    scaled = torch.tensor(classifier.scale(x))[:, None]
    with torch.no_grad():
        return [float(classifier.cnn[:end](scaled).max()) for end in (2, 5, 8)]


def write_fixture(points, projections, predictions):
    """The first misclassified windows, then evenly spaced ones: 12 in total."""
    wrong = [i for i, point in enumerate(points) if point["condition"] != point["predicted"]]
    spaced = np.linspace(0, len(points) - 1, 8, dtype=int).tolist()
    pca, labels = np.concatenate(projections), np.concatenate(predictions)
    fixture = [
        {
            "recording": f"{points[i]['condition']}-{points[i]['load']}",
            "start": points[i]["start"],
            "pca": pca[i].tolist(),
            "label": CLASSES[labels[i]],
        }
        for i in wrong[:4] + spaced
    ]
    FIXTURE.write_text(json.dumps(fixture))


if __name__ == "__main__":
    main()
