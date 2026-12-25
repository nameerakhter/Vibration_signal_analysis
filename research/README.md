# Bearing fault pipeline, 2026 re-implementation

This folder trains and tests the 1D CNN, PCA and SVM classifier behind the `/model` page. It is a new implementation in PyTorch and scikit-learn. It does not use the original 2024 weights. `original/` holds the 2024 Streamlit app and signal notebook. The 2024 training code is not in this repository.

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

- Case Western Reserve University Bearing Data Center, drive-end accelerometer.
- CWRU recorded the normal bearing at 48 kHz and the faulty bearings at 12 kHz. The pipeline resamples each full normal recording to 12 kHz with `scipy.signal.resample_poly(x, 1, 4)`. Without this step, a model could recognize the normal class by its sampling rate and not by its vibration.
- Four classes: normal, ball fault, inner race fault, and outer race fault at 6 o'clock. All faults are 0.007 inch.
- Four motor loads: 0, 1, 2 and 3 hp.
- At most the first 120,000 samples at 12 kHz. The normal recording at 0 hp is shorter and has 60,985. `99.mat` contains two signals, and the pipeline reads `X099`.

## Method

1. Split each recording by time: the first 70 % for training, the last 30 % for testing.
2. Cut windows of 1024 samples with a stride of 512. This gives 571 training and 241 test windows at 0 hp, and 652 and 276 at each other load.
3. Scale each window position to 0..1 with the range of the training windows.
4. Train the CNN for one epoch with Adam and batches of 32. It has three Conv1D layers (32, 64 and 128 channels, kernel 3, ReLU). Max pooling by 5 follows each layer.
5. Flatten to 1024 features and reduce them to 50 with PCA.
6. Classify with an RBF SVM, C = 2 and gamma = scale.

The CNN has no classification layer. Its loss is cross-entropy on the flattened features, divided by their sum. Features 0 to 3 therefore act as class scores during training. PyTorch flattens channel by channel, and Keras flattens time step by time step. A Keras version of this network would therefore train different features.

The `untrainedCnn` baseline is a different model. Its convolutions keep their random starting weights, its pooling strides are 5, 3 and 3 with padding, it has no PCA, and its SVM uses C = 1.

## Results

Accuracy in percent, mean and sample standard deviation over seeds 0 to 9, trained and tested at the same load:

| Load | CNN, PCA, SVM | Balanced accuracy | Untrained CNN, SVM |
| ---- | ------------- | ----------------- | ------------------ |
| 0 hp | 98.01 ± 0.95  | 97.78 ± 1.30      | 85.81 ± 0.17       |
| 1 hp | 98.66 ± 1.26  | 98.66 ± 1.26      | 99.82 ± 0.46       |
| 2 hp | 99.82 ± 0.26  | 99.82 ± 0.26      | 98.88 ± 0.47       |
| 3 hp | 99.46 ± 0.67  | 99.46 ± 0.67      | 97.90 ± 0.88       |

The classes are not equal in size at 0 hp, so the table also gives balanced accuracy. The baseline has the higher mean at 1 hp. The two models differ in training, in PCA and in C, so the table does not show what PCA adds by itself.

`results.json` also has the confusion matrices, the 4 x 4 cross-load matrix and every seed.

In 28 of the 40 trained networks, one epoch leaves fewer than 100 of the 1024 features active. The others keep more than 700. `activeFeatures` in `results.json` has the counts.

## Browser model

`export_model.py` exports one network trained at 0 hp. It takes the seed that keeps the most features active, which is seed 4, so that the activation maps show something. Accuracy plays no part in the choice. `model.bin` holds little-endian float32 values, and `model.json` gives the shape and offset of each array. `parity.fixture.json` holds 12 test windows with their PCA values and labels. A test in `src/lib/model` checks that the TypeScript inference gives the same result as scikit-learn.

## Limits

The same physical bearings are in training and test. There is one fault size, and the data comes from one laboratory rig. These scores do not show how the method performs on another bearing.
