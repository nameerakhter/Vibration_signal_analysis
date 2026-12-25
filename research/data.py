"""CWRU recordings: file numbers, reading, and the chronological train/test windows."""

from pathlib import Path

import numpy as np
import scipy.io
from scipy.signal import resample_poly

DATA = Path(__file__).parent / "data"
PUBLIC = Path(__file__).parent.parent / "public" / "data"

# CWRU file number per motor load (0, 1, 2, 3 hp): drive end, 0.007 inch faults
FILES = {
    "ball": [118, 119, 120, 121],
    "inner": [105, 106, 107, 108],
    "normal": [97, 98, 99, 100],
    "outer": [130, 131, 132, 133],
}
CLASSES = list(FILES)
# Hz. The normal files are 48 kHz, so read_signal brings them to the 12 kHz of the fault files
SOURCE_RATE = {"ball": 12_000, "inner": 12_000, "normal": 48_000, "outer": 12_000}
RATE = 12_000
LOADS = range(4)

SAMPLES = 120_000  # at most, after resampling
WINDOW = 1024
STRIDE = 512


def load_mat(number: int) -> dict:
    return scipy.io.loadmat(DATA / f"{number}.mat")


def read_signal(condition: str, load: int) -> np.ndarray:
    number = FILES[condition][load]
    # The key holds the file number because 99.mat also contains the X098 signal
    signal = load_mat(number)[f"X{number:03d}_DE_time"].ravel()
    if SOURCE_RATE[condition] != RATE:
        signal = resample_poly(signal, 1, SOURCE_RATE[condition] // RATE)
    return signal[:SAMPLES].astype(np.float32)


def window_starts(samples: int, part: str) -> range:
    """The first 70 percent of the samples are for training, the rest for testing."""
    split = samples * 7 // 10
    begin, end = (0, split) if part == "train" else (split, samples)
    return range(begin, end - WINDOW, STRIDE)


def windows(load: int, part: str) -> tuple[np.ndarray, np.ndarray]:
    """Windows and class indices. The split comes first, so no window crosses it."""
    x, y = [], []
    for label, name in enumerate(CLASSES):
        signal = read_signal(name, load)
        for start in window_starts(len(signal), part):
            x.append(signal[start : start + WINDOW])
            y.append(label)
    return np.array(x), np.array(y)
