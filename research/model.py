"""The 1D CNN, PCA and SVM classifier, and the untrained CNN baseline."""

from dataclasses import dataclass

import numpy as np
import torch
from sklearn.decomposition import PCA
from sklearn.svm import SVC
from torch import nn

BATCH = 32
COMPONENTS = 50


@dataclass
class Classifier:
    low: np.ndarray
    high: np.ndarray
    cnn: nn.Sequential
    pca: PCA
    svm: SVC

    def project(self, x: np.ndarray) -> np.ndarray:
        return self.pca.transform(features(self.cnn, self.scale(x)))

    def predict(self, x: np.ndarray) -> np.ndarray:
        return self.svm.predict(self.project(x))

    def scale(self, x: np.ndarray) -> np.ndarray:
        return (x - self.low) / (self.high - self.low)


def fit_classifier(x: np.ndarray, y: np.ndarray, seed: int) -> Classifier:
    torch.manual_seed(seed)
    low, high = x.min(0), x.max(0)
    scaled = (x - low) / (high - low)
    cnn = build_cnn([nn.MaxPool1d(5), nn.MaxPool1d(5), nn.MaxPool1d(5)])
    train_one_epoch(cnn, scaled, y)
    pca = PCA(COMPONENTS, random_state=0).fit(features(cnn, scaled))
    svm = SVC(C=2.0, kernel="rbf", gamma="scale").fit(pca.transform(features(cnn, scaled)), y)
    return Classifier(low, high, cnn, pca, svm)


def untrained_cnn_accuracy(x, y, x_test, y_test, seed: int) -> float:
    """Random convolutions that are never trained, then an RBF SVM with C=1. No PCA."""
    torch.manual_seed(seed)
    low, high = x.min(0), x.max(0)
    cnn = build_cnn([SamePool(5), SamePool(3), SamePool(3)])
    svm = SVC(C=1.0).fit(features(cnn, (x - low) / (high - low)), y)
    return svm.score(features(cnn, (x_test - low) / (high - low)), y_test)


class SamePool(nn.Module):
    """Max pooling, width 5, padded so the output length is ceil(length / stride)."""

    def __init__(self, stride: int):
        super().__init__()
        self.stride = stride

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        length = x.shape[-1]
        pad = max((-(-length // self.stride) - 1) * self.stride + 5 - length, 0)
        padded = nn.functional.pad(x, (pad // 2, pad - pad // 2), value=-1e9)
        return nn.functional.max_pool1d(padded, 5, self.stride)


def build_cnn(pools: list[nn.Module]) -> nn.Sequential:
    layers: list[nn.Module] = []
    for inputs, outputs, pool in zip([1, 32, 64], [32, 64, 128], pools):
        layers += [nn.Conv1d(inputs, outputs, 3, padding=1), nn.ReLU(), pool]
    return nn.Sequential(*layers, nn.Flatten()).apply(init_weights)


def init_weights(layer: nn.Module):
    if isinstance(layer, nn.Conv1d):
        nn.init.xavier_uniform_(layer.weight)
        nn.init.zeros_(layer.bias)


def train_one_epoch(cnn: nn.Sequential, x: np.ndarray, y: np.ndarray):
    """The network has no classification layer. The loss is cross-entropy on the flattened
    features themselves, divided by their sum, so features 0 to 3 act as class scores."""
    inputs, labels = torch.tensor(x)[:, None], torch.tensor(y)
    optimizer = torch.optim.Adam(cnn.parameters(), lr=1e-3, eps=1e-7)
    for batch in torch.randperm(len(labels)).split(BATCH):
        flat = cnn(inputs[batch])
        share = (flat / flat.sum(1, keepdim=True).clamp_min(1e-7)).clamp(1e-7, 1)
        loss = -share[range(len(batch)), labels[batch]].log().mean()
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()


def features(cnn: nn.Sequential, x: np.ndarray) -> np.ndarray:
    with torch.no_grad():
        return cnn(torch.tensor(x)[:, None]).numpy()


def active_features(classifier: Classifier, x: np.ndarray) -> int:
    """Flattened features that are above zero for at least one window."""
    return int((features(classifier.cnn, classifier.scale(x)).max(0) > 0).sum())
