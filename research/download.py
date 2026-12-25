"""Download the 16 CWRU recordings into research/data."""

import shutil
import urllib.request
from pathlib import Path

from data import DATA, FILES

URL = "https://engineering.case.edu/sites/default/files/{}.mat"


ATTEMPTS = 5  # the CWRU server often stops in the middle of a file


def main():
    DATA.mkdir(exist_ok=True)
    for number in sorted(n for numbers in FILES.values() for n in numbers):
        target = DATA / f"{number}.mat"
        if not target.exists():
            download(number, target)
        print(f"{target.name} ready", flush=True)


def download(number: int, target: Path):
    partial = target.with_suffix(".part")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(URL.format(number), timeout=60) as response:
                expected = int(response.headers["Content-Length"])
                with partial.open("wb") as file:
                    shutil.copyfileobj(response, file)
            if partial.stat().st_size == expected:
                partial.rename(target)
                return
        except OSError as error:
            print(f"{target.name}, attempt {attempt}: {error}", flush=True)
    raise SystemExit(f"{target.name} did not download. Run the script again.")


if __name__ == "__main__":
    main()
