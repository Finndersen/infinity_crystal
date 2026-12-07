# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless>=4.9", "numpy>=1.26"]
# ///
"""Stabilise a handheld clip of the crystal so it looks tripod-mounted.

The camera path is measured from the black pedestal: it is found automatically as
the largest dark blob in the lower part of the first frame, and only features on
and around it are tracked (the crystal itself is unusable — its LEDs animate and
its mirrors reflect a moving room). Every frame is then warped towards a heavily
smoothed version of that path (near-locked, but tolerant of slow deliberate
camera moves), cropped inwards to hide the moving borders, and piped to ffmpeg.

Usage: uv run docs/images/stabilise_clip.py <in.mp4> <out.mp4> [--crop 0.08] [--smooth-s 2.5]
"""
import argparse
import subprocess
from collections.abc import Iterator
from dataclasses import dataclass

import cv2
import numpy as np


@dataclass(frozen=True)
class Motion:
    dx: float
    dy: float
    da: float  # rotation, radians
    ds: float  # log scale


@dataclass(frozen=True)
class Box:
    x0: int
    y0: int
    x1: int
    y1: int

    def shifted(self, dx: float, dy: float, w: int, h: int) -> "Box":
        return Box(
            int(np.clip(self.x0 + dx, 0, w - 1)), int(np.clip(self.y0 + dy, 0, h - 1)),
            int(np.clip(self.x1 + dx, 1, w)), int(np.clip(self.y1 + dy, 1, h)),
        )


NO_MOTION = Motion(0.0, 0.0, 0.0, 0.0)
DARK_LEVEL = 45      # pedestal pixels are darker than this (0-255 grey)
BRIGHT_LEVEL = 170   # LED glow on the pedestal is brighter than this; never tracked


TRACK_WIDTH = 540  # motion is measured on frames downscaled to this width


def iter_frames(path: str) -> Iterator[np.ndarray]:
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise FileNotFoundError(path)
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                return
            yield frame
    finally:
        cap.release()


def video_info(path: str) -> tuple[int, int, float]:
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise FileNotFoundError(path)
    w, h, fps = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)), cap.get(cv2.CAP_PROP_FPS)
    cap.release()
    return w, h, fps


def tracking_frames(path: str, scale: float) -> list[np.ndarray]:
    grays = [cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
             for f in iter_frames(path)]
    if len(grays) < 2:
        raise ValueError(f"{path}: need at least 2 frames, got {len(grays)}")
    return grays


def find_pedestal(gray: np.ndarray, margin: float = 0.3) -> Box:
    h, w = gray.shape
    top = int(h * 0.5)
    dark = (gray[top:] < DARK_LEVEL).astype(np.uint8)
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, _, stats, centroids = cv2.connectedComponentsWithStats(dark)
    central = [i for i in range(1, n) if w * 0.15 < centroids[i][0] < w * 0.85]
    if not central:
        raise ValueError("no dark pedestal found in the lower half of the first frame")
    i = max(central, key=lambda k: stats[k, cv2.CC_STAT_AREA])
    x, y, bw, bh = (int(v) for v in stats[i, :4])
    mx, my = int(bw * margin), int(bh * margin)
    return Box(max(0, x - mx), max(0, top + y - my), min(w, x + bw + mx), min(h, top + y + bh + my))


def tracking_mask(gray: np.ndarray, box: Box) -> np.ndarray:
    mask = np.zeros_like(gray)
    mask[box.y0:box.y1, box.x0:box.x1] = 255
    glow = cv2.dilate((gray > BRIGHT_LEVEL).astype(np.uint8), np.ones((15, 15), np.uint8))
    mask[glow > 0] = 0
    return mask


def estimate_motion(prev: np.ndarray, curr: np.ndarray, mask: np.ndarray) -> Motion:
    pts = cv2.goodFeaturesToTrack(prev, maxCorners=300, qualityLevel=0.005, minDistance=8, blockSize=7, mask=mask)
    if pts is None:
        return NO_MOTION
    nxt, status, _ = cv2.calcOpticalFlowPyrLK(prev, curr, pts, None)
    good = status.ravel() == 1
    if good.sum() < 6:
        return NO_MOTION
    m, _ = cv2.estimateAffinePartial2D(pts[good], nxt[good], method=cv2.RANSAC, ransacReprojThreshold=1.5)
    if m is None:
        return NO_MOTION
    scale = float(np.hypot(m[0, 0], m[1, 0]))
    return Motion(float(m[0, 2]), float(m[1, 2]), float(np.arctan2(m[1, 0], m[0, 0])), float(np.log(scale)))


def is_plausible(m: Motion, width: int) -> bool:
    """A handheld phone can't shift, turn or zoom much between consecutive frames; a bigger
    estimate means the tracker latched onto the wrong features."""
    return max(abs(m.dx), abs(m.dy)) < 0.08 * width and abs(m.da) < 0.03 and abs(m.ds) < 0.03


def camera_path(grays: list[np.ndarray]) -> np.ndarray:
    h, w = grays[0].shape
    pedestal = find_pedestal(grays[0])
    path = [np.zeros(4)]
    last = NO_MOTION
    rejected = 0
    for prev, curr in zip(grays, grays[1:]):
        # Follow the pedestal as the camera drifts so the mask stays on it.
        box = pedestal.shifted(path[-1][0], path[-1][1], w, h)
        m = estimate_motion(prev, curr, tracking_mask(prev, box))
        if is_plausible(m, w):
            last = m
        else:
            m = last  # assume the camera kept moving as it was
            rejected += 1
        path.append(path[-1] + (m.dx, m.dy, m.da, m.ds))
    if rejected:
        print(f"  rejected {rejected} implausible motion estimate(s)")
    return np.array(path)


def gaussian_smooth(path: np.ndarray, sigma_frames: float) -> np.ndarray:
    radius = max(1, int(3 * sigma_frames))
    k = np.exp(-0.5 * (np.arange(-radius, radius + 1) / sigma_frames) ** 2)
    k /= k.sum()
    padded = np.pad(path, ((radius, radius), (0, 0)), mode="edge")
    return np.stack([np.convolve(padded[:, c], k, mode="valid") for c in range(path.shape[1])], axis=1)


def correction_matrix(c: np.ndarray, centre: tuple[float, float], crop: float) -> np.ndarray:
    dx, dy, da, ds = c
    zoom = np.exp(ds) / (1 - 2 * crop)
    # getRotationMatrix2D's positive angle has the opposite sign to the measured affine rotation.
    rot = cv2.getRotationMatrix2D(centre, -np.degrees(da), zoom)
    rot[:, 2] += (dx, dy)
    return rot


def stabilise(src: str, dst: str, crop: float, smooth_s: float) -> None:
    w, h, fps = video_info(src)
    scale = min(1.0, TRACK_WIDTH / w)
    trajectory = camera_path(tracking_frames(src, scale))
    trajectory[:, :2] /= scale
    corrections = gaussian_smooth(trajectory, smooth_s * fps) - trajectory

    ff = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}",
         "-r", f"{fps}", "-i", "-", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", dst],
        stdin=subprocess.PIPE,
    )
    assert ff.stdin is not None
    for frame, c in zip(iter_frames(src), corrections):
        m = correction_matrix(c, (w / 2, h / 2), crop)
        ff.stdin.write(cv2.warpAffine(frame, m, (w, h), borderMode=cv2.BORDER_REFLECT).tobytes())
    ff.stdin.close()
    if ff.wait() != 0:
        raise RuntimeError(f"ffmpeg failed writing {dst}")
    print(f"{src}: {len(corrections)} frames, max correction {np.abs(corrections[:, :2]).max() * scale:.1f}px at {TRACK_WIDTH}px wide")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--crop", type=float, default=0.08, help="fraction trimmed from each edge to hide borders")
    ap.add_argument("--smooth-s", type=float, default=2.5, help="camera-path smoothing (seconds); larger = more locked")
    args = ap.parse_args()
    stabilise(args.src, args.dst, args.crop, args.smooth_s)


if __name__ == "__main__":
    main()
