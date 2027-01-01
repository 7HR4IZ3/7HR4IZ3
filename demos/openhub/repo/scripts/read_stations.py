"""Turns a harbour's wave table into JSON the site can read."""

import json
import sys
from dataclasses import asdict, dataclass


@dataclass
class Wave:
    name: str
    amplitude: float
    speed: float
    phase: float


def read_waves(lines):
    """One wave a line: name, amplitude, speed and phase, split by spaces."""
    for number, line in enumerate(lines, start=1):
        line = line.split("#")[0].strip()
        if not line:
            continue
        try:
            name, *values = line.split()
            amplitude, speed, phase = map(float, values)
        except ValueError:
            raise SystemExit(f"line {number}: expected a name and three numbers")
        yield Wave(name, amplitude, speed, phase % 360)


def main():
    waves = sorted(read_waves(sys.stdin), key=lambda w: -w.amplitude)
    json.dump([asdict(w) for w in waves], sys.stdout, indent=2)


if __name__ == "__main__":
    main()
