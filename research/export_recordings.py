"""Write public/data/recordings: raw float32 signals and their index."""

import json

from data import FILES, LOADS, PUBLIC, SOURCE_RATE, load_mat, read_signal

# CWRU's nominal speed per load, for the files that carry no RPM variable
NOMINAL_RPM = [1797, 1772, 1750, 1730]


def main():
    target = PUBLIC / "recordings"
    index = []
    for condition, numbers in FILES.items():
        for load in LOADS:
            number = numbers[load]
            rpm = load_mat(number).get(f"X{number:03d}RPM")
            signal = read_signal(condition, load)
            signal.astype("<f4").tofile(target / f"{condition}-{load}.f32")
            index.append(
                {
                    "id": f"{condition}-{load}",
                    "condition": condition,
                    "load": load,
                    "cwruFile": number,
                    "rpm": NOMINAL_RPM[load] if rpm is None else int(rpm.item()),
                    "rpmSource": "nominal" if rpm is None else "recorded",
                    "sourceRate": SOURCE_RATE[condition],
                    "samples": len(signal),
                }
            )
    (target / "index.json").write_text(json.dumps(index, indent=2))


if __name__ == "__main__":
    main()
