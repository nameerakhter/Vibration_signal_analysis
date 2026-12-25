"""CWRU recordings: file numbers, reading, and the chronological train/test windows."""

from pathlib import Path

import numpy as np
import scipy.io

DATA = Path(__file__).parent / "data"
PUBLIC = Path(__file__).parent.parent / "public" / "data"

# CWRU file number per motor load (0, 1, 2, 3 hp): 12 kHz drive end, 0.007 inch faults
FILES = {
    "ball": [118, 119, 120, 121],
    "inner": [105, 106, 107, 108],
    "normal": [97, 98, 99, 100],
    "outer": [130, 131, 132, 133],
}
CLASSES = list(FILES)
LOADS = range(4)

SAMPLES = 120_000
SPLIT = 84_000  # first 70 percent of SAMPLES
WINDOW = 1024
STRIDE = 512


def load_mat(number: int) -> dict:
    return scipy.io.loadmat(DATA / f"{number}.mat")


def read_signal(number: int) -> np.ndarray:
    # The key holds the file number because 99.mat also contains the X098 signal
    signal = load_mat(number)[f"X{number:03d}_DE_time"].ravel()[:SAMPLES]
    return signal.astype(np.float32)


def window_starts(part: str) -> range:
    begin, end = (0, SPLIT) if part == "train" else (SPLIT, SAMPLES)
    return range(begin, end - WINDOW, STRIDE)


def windows(load: int, part: str) -> tuple[np.ndarray, np.ndarray]:
    """Windows and class indices. The split comes first, so no window crosses it."""
    x, y = [], []
    for label, name in enumerate(CLASSES):
        signal = read_signal(FILES[name][load])
        for start in window_starts(part):
            x.append(signal[start : start + WINDOW])
            y.append(label)
    return np.array(x), np.array(y)
