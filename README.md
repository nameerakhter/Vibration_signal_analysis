# Bearing fault investigation with a 1D CNN, PCA and SVM

Interactive companion to a paper on finding bearing faults from vibration signals. It runs on real recordings from the Case Western Reserve University (CWRU) Bearing Data Center. Everything runs in the browser, with no server and no database.

![The study page: a section of the SKF 6205 bearing above a recording of an outer race fault](docs/study.jpg)

> R. Kumar, R. S. Anand, M. N. Akhtar and R. Khanna, "An Improved Bearing Fault Investigation Scheme Using 1D CNN with PCA and SVM", IEEE IATMSI 2025. [doi:10.1109/iatmsi64286.2025.10985009](https://doi.org/10.1109/iatmsi64286.2025.10985009)

## Pages

| Page                          | What you can do                                                                                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Study (`/`)                   | See how a defect becomes a repeating knock, listen to the signal, and read the method, the published results and their limits                                               |
| Signal explorer (`/explorer`) | Inspect 16 real recordings or your own `.mat` or `.csv` file: time signal, spectrum, envelope spectrum, spectrogram and segments, with calculated defect frequencies marked |
| Model (`/model`)              | Run the trained network on held-out data, see each layer respond, and compare it with the 2026 re-run                                                                       |

An uploaded file stays on your computer.

## Run it

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

`bun run check` formats, lints and checks types. `bun run test` runs the tests. `bun run build` writes the static site to `dist/`.

## Deploy

Import the repository at [vercel.com/new](https://vercel.com/new) and select Deploy. `vercel.json` has the settings. No environment variables are needed.

## Repository

| Path                                          | Content                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/`                                        | The site: React, TanStack Router, Tailwind CSS and Vite+                       |
| `src/lib/dsp`, `src/lib/mat`, `src/lib/model` | Signal processing, MATLAB file reader and network inference in TypeScript      |
| `research/`                                   | Python pipeline that trains the model and writes the results shown on the site |
| `research/original/`                          | The 2024 Streamlit app and signal notebook                                     |
| `public/data/`                                | Recordings at 12 kHz, the trained model and the results                        |

The model on the site is a 2026 re-implementation. It does not use the 2024 weights. [research/README.md](research/README.md) has the method, the results and the limits.

## Credit

Recordings: [CWRU Bearing Data Center](https://engineering.case.edu/bearingdatacenter). The normal recordings are resampled from 48 kHz to 12 kHz to match the fault recordings.
