"""Check installed HD sprite sheets. Run with python tools/pixellab/check_hd.py (Pillow)."""
import json
import re
from pathlib import Path

from PIL import Image

HD = Path(__file__).resolve().parents[2] / "src" / "art" / "hd"
DOG_POSES = ("standA", "standB", "walkA", "walkB", "sniffA", "sniffB", "blink", "jump")


def check():
    errors = []
    sizes = {}
    animated = 0
    for file in sorted(HD.glob("*.png")):
        key, _, size = file.stem.partition("@")
        if key in sizes:
            errors.append(f"{file.name}: duplicate key {key}")
        with Image.open(file) as image:
            image.load()
            if not size:
                sizes[key] = image.size
                continue
            if not re.fullmatch(r"[1-9]\d*x[1-9]\d*", size):
                errors.append(f"{file.name}: invalid frame dimensions")
                continue
            w, h = map(int, size.split("x"))
            sizes[key] = w, h
            if image.width % w or image.height % h:
                errors.append(f"{file.name}: partial frame")
                continue
            rgba = image.convert("RGBA")
        frames = [
            rgba.crop((x, y, x + w, y + h))
            for y in range(0, rgba.height, h)
            for x in range(0, rgba.width, w)
        ]
        for i, frame in enumerate(frames):
            # The dolphin dives under the river for the last two frames.
            if not frame.getbbox() and not (key == "critter-manaus-boto" and i in (4, 5)):
                errors.append(f"{key}: empty frame {i}")
        if len(frames) > 1:
            animated += 1
            if all(frame.tobytes() == frames[0].tobytes() for frame in frames[1:]):
                errors.append(f"{key}: every animation frame is identical")
        if key.startswith("dog-"):
            if len(frames) != len(DOG_POSES):
                errors.append(f"{key}: expected {len(DOG_POSES)} poses")
            seen = {}
            for pose, frame in zip(DOG_POSES, frames):
                pixels = frame.tobytes()
                if pixels in seen:
                    errors.append(f"{key}: {pose} duplicates {seen[pixels]}")
                seen[pixels] = pose

    meta = json.loads((HD / "meta.json").read_text(encoding="utf-8"))
    for dog, info in meta.items():
        width, height = info["size"]
        x, y = info["collar"]
        if not (0 <= x < width and 0 <= y < height):
            errors.append(f"{dog}: collar outside frame")
        for collar in range(4):
            key = f"{dog}-{collar}"
            if sizes.get(key) != (width * 2, height * 2):
                errors.append(f"{key}: missing or inconsistent with meta.json")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(sizes)} HD keys, {animated} animated sheets and {len(meta)} breeds.")


if __name__ == "__main__":
    check()
