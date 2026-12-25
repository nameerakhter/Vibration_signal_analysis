# Bearing fault pipeline, 2026 re-implementation

This folder trains and tests the 1D CNN, PCA and SVM classifier behind the `/model` page. It is a new implementation in PyTorch and scikit-learn. It does not use the original 2024 weights. The 2024 code is in `original/`.

## Run it

You need [uv](https://docs.astral.sh/uv/). Run these commands in this folder:

```sh
uv sync                              # exact versions from uv.lock
uv run python download.py            # 16 recordings from CWRU into data/
uv run python export_recordings.py   # public/data/recordings
uv run python pipeline.py            # public/data/model/results.json
uv run python export_model.py        # browser model, test windows, parity fixture
```

The CWRU server is slow and drops connections. `download.py` retries, and it keeps finished files when you run it again.

## Data

- Case Western Reserve University Bearing Data Center, drive-end accelerometer, 12 kHz.
- Four classes: normal, ball fault, inner race fault, and outer race fault at 6 o'clock. All faults are 0.007 inch.
- Four motor loads: 0, 1, 2 and 3 hp.
- The first 120,000 samples of each file. `99.mat` contains two signals, and the pipeline reads `X099`.

## Method

1. Split each recording by time: the first 70 % for training, the last 30 % for testing.
2. Cut windows of 1024 samples with a stride of 512. This gives 652 training and 276 test windows per load.
3. Scale each window position to 0..1 with the range of the training windows.
4. Train the CNN for one epoch with Adam and batches of 32. It has three Conv1D layers (32, 64 and 128 channels, kernel 3, ReLU). Max pooling by 5 follows each layer.
5. Flatten to 1024 features and reduce them to 50 with PCA.
6. Classify with an RBF SVM, C = 2 and gamma = scale.

The CNN has no classification layer. Its loss is cross-entropy on the flattened features, divided by their sum. Features 0 to 3 therefore act as class scores during training.

The `untrainedCnn` baseline is a different model. Its convolutions keep their random starting weights, its pooling strides are 5, 3 and 3 with padding, it has no PCA, and its SVM uses C = 1.

## Results

Accuracy in percent, mean and sample standard deviation over seeds 0 to 9, trained and tested at the same load:

| Load | CNN, PCA, SVM | Untrained CNN, SVM |
| ---- | ------------- | ------------------ |
| 0 hp | 97.90 ± 1.14  | 96.45 ± 1.45       |
| 1 hp | 98.99 ± 1.08  | 99.86 ± 0.46       |
| 2 hp | 99.75 ± 0.30  | 98.59 ± 0.43       |
| 3 hp | 99.24 ± 0.75  | 97.64 ± 0.82       |

`results.json` also has the confusion matrices, the 4 x 4 cross-load matrix and every seed.

In 28 of the 40 trained networks, one epoch leaves fewer than 100 of the 1024 features active. The others keep more than 700. `activeFeatures` in `results.json` has the counts.

## Browser model

`export_model.py` exports seed 0 at load 0. It is the first run of the first load, not the best one. `model.bin` holds little-endian float32 values, and `model.json` gives the shape and offset of each array. `parity.fixture.json` holds 12 test windows with their PCA values and labels. A test in `src/lib/model` checks that the TypeScript inference gives the same result as scikit-learn.

## Limits

The same physical bearings are in training and test. There is one fault size, and the data comes from one laboratory rig. These scores do not show how the method performs on another bearing.
