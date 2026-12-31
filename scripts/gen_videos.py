#!/usr/bin/env python3
"""Generate short, project-relevant demo walkthrough clips for the seed data.

Each clip cross-fades the project's three static SVG screens (thumbnail, screen 2,
screen 3) into a small MP4 served from public/videos/. This replaces unrelated
third-party YouTube placeholders in the seed content with honest in-repo demo media.

Requirements: rsvg-convert (librsvg2-bin) and ffmpeg.
Run from the repository root: python3 scripts/gen_videos.py
"""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
THUMBS = ROOT / "public" / "thumbs"
OUT = ROOT / "public" / "videos"
OUT.mkdir(parents=True, exist_ok=True)

SLUGS = [
    "campusloop", "selarasa", "lumen", "ruangakses", "shortcut", "kodekita",
    "trashtalk", "labslot", "ecopulse", "studiomap",
]


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def build_clip(slug: str, tmpdir: Path) -> None:
    sources = [THUMBS / f"{slug}.svg", THUMBS / f"{slug}-2.svg", THUMBS / f"{slug}-3.svg"]
    slides = []
    for idx, src in enumerate(sources):
        png = tmpdir / f"{slug}-{idx}.png"
        run(["rsvg-convert", str(src), "-w", "800", "-h", "500", "-o", str(png)])
        slide = tmpdir / f"{slug}-{idx}.mp4"
        run([
            "ffmpeg", "-y", "-loop", "1", "-t", "1.7", "-i", str(png),
            "-vf", "scale=800:500,format=yuv420p,fps=24",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
            "-pix_fmt", "yuv420p", "-an", str(slide),
        ])
        slides.append(slide)

    out = OUT / f"{slug}.mp4"
    run([
        "ffmpeg", "-y",
        "-i", str(slides[0]), "-i", str(slides[1]), "-i", str(slides[2]),
        "-filter_complex",
        "[0:v][1:v]xfade=transition=fade:duration=0.3:offset=1.4[x1];"
        "[x1][2:v]xfade=transition=fade:duration=0.3:offset=2.8,format=yuv420p[v]",
        "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(out),
    ])


def main() -> None:
    if not shutil.which("rsvg-convert") or not shutil.which("ffmpeg"):
        raise SystemExit("rsvg-convert and ffmpeg are required to regenerate demo videos")
    with tempfile.TemporaryDirectory(prefix="showcase-videos-") as tmp:
        tmpdir = Path(tmp)
        for slug in SLUGS:
            build_clip(slug, tmpdir)
    total = sum((OUT / f"{slug}.mp4").stat().st_size for slug in SLUGS)
    print(f"Generated {len(SLUGS)} demo clips ({total / 1024:.0f} KB) in {OUT}")


if __name__ == "__main__":
    main()
