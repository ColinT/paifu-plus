"""
Pass 2 — read a player's hand from a close-up frame.

The broadcast cuts to each seat's hand in close-up (the on-table nameplate says
whose). Given such a frame + the seat, this segments the row of face-up tiles and
classifies each with the ORB matcher over `tiles/`, escalating unrecognised tiles
as labeled crops (which grow the library).

Segmentation: the hand sits on the felt at an angle and recedes in perspective,
so we (1) mask bright tile faces, (2) rectify the row to horizontal using its
dominant orientation, (3) split into tiles at the dark gaps between faces
(gap-based, so varying tile widths from perspective are fine).

Recognition uses ORB (rotation/scale robust) — the hand is tilted and perspective-
skewed, so the overlay's fixed-scale template matcher would not do.

Status: recognition + the labeling loop are solid; segmentation is calibrated
per-broadcast and is the part that most benefits from `--debug` tuning. Steep
close-ups (large tilt) need the rectify step; near-horizontal hands segment as-is.
"""
from __future__ import annotations

import argparse
import json
import os

import cv2
import numpy as np
from skimage.filters import threshold_multiotsu

import tiles
from frames import make_source
from pass0_overlay import crop, scale_region, source_link

SEATS = ("E", "S", "W", "N")


_CLAHE = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))


def whitish(bgr):
    """Mask of white tile-face pixels, chosen ADAPTIVELY per frame (no fixed
    0-255 cutoffs).

    Discriminator is 'whiteness' = min(R,G,B): a pixel is only white if ALL
    channels are high, which rejects the bluish felt (low R) and the orange edge
    (low B) — a plain HSV low-sat test fails here because this felt is only weakly
    saturated and merges with the tiles. The level is adaptive: the full frame is
    trimodal (dark foreground / felt / bright tiles), so we take the brightest
    class of a 3-way multi-Otsu (with CLAHE evening out exposure so shadowed tiles
    survive), falling back to binary Otsu if multi-Otsu can't split."""
    mn = _CLAHE.apply(bgr.min(axis=2).astype("uint8"))
    try:
        t = threshold_multiotsu(mn, classes=3)
        m = ((mn > t[-1]).astype("uint8")) * 255
    except ValueError:
        # too few distinct intensity levels to split into 3 classes (e.g. a
        # near-blank crop) -- fall back to binary Otsu. NOT for a missing
        # skimage import: that should fail loudly, not silently degrade
        # segmentation (see requirements.txt).
        _, m = cv2.threshold(mn, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    return cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), "uint8"))


def tile_edges(bgr, dilate=5):
    """Canny edges as carving BARRIERS. Every tile boundary is an edge — crucially
    the seam where the hand's bright top edge abuts the wall behind it, which has no
    intensity/colour contrast (both bright) but a clear edge. Carving these out of
    the whitish mask snaps the vertical hand<->wall bridge; the row is re-bridged
    horizontally afterwards. Auto thresholds off the frame median (no magic cutoffs)."""
    g = cv2.GaussianBlur(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), (3, 3), 0)
    v = float(np.median(g))
    e = cv2.Canny(g, int(max(0, 0.66 * v)), int(min(255, 1.33 * v)))
    return cv2.dilate(e, np.ones((dilate, dilate), "uint8"))


def select_haipai(mask, n_tiles, min_long_frac=0.20):
    """Pick the blob shaped like a haipai. A row of N tiles (each 3 wide : 4 high)
    has overall aspect ~3N/4, so we score each component's rotated-box long/short
    ratio against that target — a nameplate (~4:1) or logo (~1:1) won't match.
    Returns (component_mask | None, candidates)."""
    target = 3.0 * n_tiles / 4.0
    ncomp, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    H, W = mask.shape[:2]
    cand = []
    for i in range(1, ncomp):
        if stats[i, cv2.CC_STAT_AREA] < 0.0015 * mask.size:
            continue
        bottom = int(stats[i, cv2.CC_STAT_TOP] + stats[i, cv2.CC_STAT_HEIGHT])
        if bottom > 0.85 * H:              # bottom score-bar overlay, not a hand
            continue
        pts = np.column_stack(np.where(lab == i)[::-1]).astype(np.float32)
        (_, _), (w, h), _ = cv2.minAreaRect(pts)
        long, short = max(w, h), max(1.0, min(w, h))
        if long < min_long_frac * W:
            continue
        cand.append({"id": i, "ratio": round(long / short, 1), "bottom": bottom,
                     "long": int(long), "short": int(short),
                     "area": int(stats[i, cv2.CC_STAT_AREA])})
    # Aspect ~3N/4 alone also matches the walls, so among aspect-plausible blobs
    # pick the LOWEST one on screen — the near (player's own) hand is closest to
    # the camera, i.e. at the bottom of the frame; walls sit higher up.
    plausible = [c for c in cand if 0.6 * target <= c["ratio"] <= 1.5 * target]
    pool = plausible or cand
    # Aspect is degenerate for a thin bright LINE (a stick-tray edge below the hand
    # can match the target ratio and sit lower than the hand). A real N-tile row has
    # far more AREA than such a sliver, so drop the small blobs before taking the
    # lowest — the row wins over the line.
    if pool:
        amax = max(c["area"] for c in pool)
        pool = [c for c in pool if c["area"] >= 0.3 * amax] or pool
    best = max(pool, key=lambda c: c["bottom"]) if pool else None
    comp = ((lab == best["id"]).astype("uint8") * 255) if best else None
    return comp, {"target": round(target, 1), "picked": best, "candidates": cand}


CELL_W, CELL_H = 44, 64  # deskewed per-tile size (tile face aspect ~ w<h)


FACE_ASPECT = 1.45   # deskewed tile-face h/w (CELL_H/CELL_W = 64/44)


def _row_strip(bgr, n_tiles):
    """A thin blob tracing the tile row, used only as a geometric ANCHOR (axis +
    extent), never read. whitish minus dilated Canny edges snaps the hand<->wall
    fusion (their contact is bright, so only an edge separates them); a wide, 1px
    tall close re-bridges the tiles ALONG the row without re-linking the wall above.
    select_haipai picks the row; a final close solidifies it. Returns (strip, cand)."""
    m = whitish(bgr)
    m[tile_edges(bgr) > 0] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (25, 1)))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), "uint8"))
    comp, cand = select_haipai(m, n_tiles)
    if comp is None:
        return None, cand
    strip = cv2.morphologyEx(comp, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (15, 9)))
    return strip, cand


def _hough_angle(bgr, bbox):
    """Length-weighted mean angle of the near-horizontal Canny lines in bbox — the
    row's true skew, found per-seat (handles either camera side, incl. positive
    tilt when the camera sits opposite)."""
    x0, y0, x1, y1 = bbox
    g = cv2.GaussianBlur(cv2.cvtColor(bgr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY), (3, 3), 0)
    v = float(np.median(g))
    edges = cv2.Canny(g, int(max(0, 0.66 * v)), int(min(255, 1.33 * v)))
    lines = cv2.HoughLinesP(edges, 1, np.pi / 360, threshold=50,
                            minLineLength=int(0.30 * (x1 - x0)), maxLineGap=12)
    if lines is None:
        return None
    angs, wts = [], []
    for ax, ay, bx, by in lines.reshape(-1, 4):
        a = (np.degrees(np.arctan2(float(by - ay), float(bx - ax))) + 180) % 180
        if a > 90:
            a -= 180
        if abs(a) < 40:
            angs.append(a); wts.append(np.hypot(bx - ax, by - ay))
    return float(np.average(angs, weights=wts)) if angs else None


def row_quad(bgr, n_tiles):
    """Front-face quad of the tile row, built from EDGES — robust on the steep,
    oblique close-ups where a hull/minAreaRect fit collapses. (1) the row strip's
    two furthest-apart pixels give the row AXIS; (2) rotate it about its midpoint to
    the Hough skew (the strip's own extremes read a touch flat); (3) the band BOTTOM
    is the strip's lower extent and its HEIGHT is a full tile face (FACE_ASPECT *
    pitch), so the quad spans the WHOLE face (number on top, suit glyph below) rather
    than the strip's thin band. Returns (quad TL,TR,BR,BL, strip, cand) or
    (None, None, cand)."""
    strip, cand = _row_strip(bgr, n_tiles)
    if strip is None:
        return None, None, cand
    pts = cv2.findNonZero(strip).reshape(-1, 2).astype(float)
    hull = cv2.convexHull(pts.astype(np.float32)).reshape(-1, 2).astype(float)
    d2 = ((hull[:, None] - hull[None]) ** 2).sum(-1)
    i, j = np.unravel_index(int(np.argmax(d2)), d2.shape)
    a, b = hull[i], hull[j]
    if a[0] > b[0]:
        a, b = b, a
    mid, L = (a + b) / 2, float(np.hypot(*(b - a)))
    xs, ys = pts[:, 0], pts[:, 1]
    pad = 20
    bbox = (max(0, int(xs.min() - pad)), max(0, int(ys.min() - pad)),
            min(bgr.shape[1], int(xs.max() + pad)), min(bgr.shape[0], int(ys.max() + pad)))
    ang = _hough_angle(bgr, bbox)
    if ang is None:
        ang = np.degrees(np.arctan2(b[1] - a[1], b[0] - a[0]))
    th = np.radians(ang); u = np.array([np.cos(th), np.sin(th)])
    a2, b2 = mid - (L / 2) * u, mid + (L / 2) * u
    slope = np.tan(th)
    dy = float((ys - (a2[1] + slope * (xs - a2[0]))).max())     # strip's lower extent
    face = FACE_ASPECT * (L / n_tiles)
    top, bot = np.array([0.0, dy - face]), np.array([0.0, dy])
    quad = np.float32([a2 + top, b2 + top, b2 + bot, a2 + bot])  # TL,TR,BR,BL
    return quad, strip, cand


def segment_tiles(crop_bgr, n_tiles):
    """Deskew the haipai to a rectangle, then split into n_tiles equal columns.

    Warping the row's quadrilateral to a rectangle removes tilt AND perspective
    in one step, so the split is a trivial equal division and every tile crop is
    upright at a normalized scale (much friendlier to recognition)."""
    quad, comp, cand = row_quad(crop_bgr, n_tiles)
    if quad is None:
        return [], None, None, None, cand
    crops, warp = deskew_split(crop_bgr, quad, n_tiles)
    return crops, comp, quad, warp, cand


def _dp_borders(dark, n_tiles, lam=2.0):
    """Solve for the n_tiles-1 borders by dynamic programming: minimize
    Sum darkness(border) + lam * (width deviation / pitch)^2. So each border is
    pulled toward a dark VALLEY (a white seam) while the quadratic term keeps the
    tiles ~evenly spaced. Where a seam is weak (e.g. two dense souzu whose gap
    nearly fills in), the spacing prior gracefully holds the border near its
    expected place instead of snapping to a wrong valley. Each border is searched
    only within +/-0.6 pitch of its expected position (keeps it ordered and fast)."""
    W = len(dark)
    d = (dark - dark.min()) / (dark.max() - dark.min() + 1e-9)   # 0=white, 1=symbol
    pitch = W / n_tiles
    win = int(0.6 * pitch)
    cand = [np.unique(np.clip(np.arange(round(i * pitch) - win, round(i * pitch) + win + 1), 1, W - 1))
            for i in range(1, n_tiles)]
    prev_pos, prev_cost, ptr = np.array([0.0]), np.array([0.0]), []
    for i in range(n_tiles - 1):
        xi = cand[i].astype(float)
        span = lam * ((xi[None, :] - prev_pos[:, None] - pitch) / pitch) ** 2
        span[xi[None, :] <= prev_pos[:, None]] = 1e18            # keep borders in order
        tot = prev_cost[:, None] + span
        bp = np.argmin(tot, axis=0)
        prev_cost = tot[bp, np.arange(len(xi))] + d[xi.astype(int)]
        ptr.append((xi, bp)); prev_pos = xi
    final = prev_cost + lam * ((W - prev_pos - pitch) / pitch) ** 2
    j, b = int(np.argmin(final)), []
    for i in reversed(range(n_tiles - 1)):
        xi, bp = ptr[i]; b.append(int(xi[j])); j = int(bp[j])
    return [0] + sorted(b) + [W]


def _trim_blank_edges(warp):
    """Drop leading/trailing FELT columns the quad overshot into, so the n-split
    isn't wasted on an empty slot (e.g. a blank left of the first tile). Only edge
    runs well below tile whiteness are shaved — interior dark symbol columns and
    clean edge-to-edge rows are left untouched."""
    H, W = warp.shape[:2]
    colw = warp.min(axis=2)[int(0.25 * H):int(0.75 * H)].mean(axis=0).astype(float)
    thr = 0.55 * float(np.percentile(colw, 80))    # tile columns >> felt columns
    lo, hi = 0, W - 1
    while lo < hi and colw[lo] < thr:
        lo += 1
    while hi > lo and colw[hi] < thr:
        hi -= 1
    return warp[:, lo:hi + 1] if hi - lo > 0.4 * W else warp


def split_by_symbols(warp, n_tiles):
    """Cut the deskewed strip at the real tile seams, not on a blind even grid.

    Residual skew makes an even N-split straddle boundaries — a cell ends up half
    one tile, half the next, and classifies to neither. The column-darkness profile
    dips at the white seams between tiles and rises over the symbols; a DP solver
    (`_dp_borders`) places the n_tiles-1 borders at those valleys under a soft
    equal-spacing prior."""
    warp = _trim_blank_edges(warp)
    H, W = warp.shape[:2]
    gray = cv2.cvtColor(warp, cv2.COLOR_BGR2GRAY).astype(float)
    dark = 255 - gray[int(0.18 * H):int(0.82 * H), :].mean(axis=0)
    dark = np.convolve(dark, np.ones(7) / 7, mode="same")
    borders = _dp_borders(dark, n_tiles)
    return [cv2.resize(warp[:, borders[i]:borders[i + 1]], (CELL_W, CELL_H)) for i in range(n_tiles)]


def deskew_split(img, quad, n_tiles):
    """Warp the haipai quad to a rectangle and cut it at the tile symbols.
    quad is (TL,TR,BR,BL) in image pixels. Returns (crops, warp)."""
    W, H = CELL_W * n_tiles, CELL_H
    dst = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    warp = cv2.warpPerspective(img, cv2.getPerspectiveTransform(quad, dst), (W, H))
    return split_by_symbols(warp, n_tiles), warp


def _motion_band(shape):
    """Lower-centre region where the near hand sits (relative to frame size)."""
    h, w = shape[:2]
    return (slice(int(0.45 * h), int(0.78 * h)), slice(int(0.28 * w), int(0.88 * w)))


def scan_median(source, at, half, step, n_tiles):
    """Colour-free hand removal via the temporal dimension.

    The hand MOVES and the tiles are ~static, so the per-pixel median over nearby
    frames averages the transient hand away and keeps the tiles. We sample a
    window around the operator's `at` (a hint, not gospel), measure per-frame
    motion (deviation from the median) in the near-hand band, keep the STILL
    frames, and return the median over just those — a clean, hand-free image to
    segment. Robust to gloves / any skin tone (unlike skin-colour subtraction).

    Returns (median_img, best_t, per-frame motions)."""
    times, t = [], at - half
    while t <= at + half + 1e-6:
        times.append(round(t, 2)); t += step
    imgs = [source.grab(tt) for tt in times]
    stack = np.stack(imgs).astype(np.float32)
    med0g = cv2.cvtColor(np.median(stack, axis=0).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    band = _motion_band(imgs[0].shape)
    motions = [float(np.abs(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) - med0g)[band].mean())
               for im in imgs]
    lo, hi = min(motions), np.median(motions)
    thr = lo + 0.5 * (hi - lo)                       # keep the low-motion (settled) frames
    still = [im for im, m in zip(imgs, motions) if m <= thr]
    med = np.median(np.stack(still).astype(np.float32) if len(still) >= 3 else stack, axis=0)
    best_t = times[int(np.argmin(motions))]
    return med.astype(np.uint8), best_t, list(zip(times, [round(m, 1) for m in motions]))


# Deskewed cells are upright and fixed-scale, so the normalized-correlation
# template matcher (not ORB) is the right classifier — cross-frame matches land
# at ~0.95+, wrong tiles well below, so this threshold cleanly flags unknowns.
TILE_THRESH = 0.85


def read_hand(lib, crop_bgr, n_tiles):
    """Classify each of the n_tiles deskewed cells. Returns (codes, crops, meta)."""
    crops, mask, quad, warp, cand = segment_tiles(crop_bgr, n_tiles)
    codes = [tiles.classify(t, lib, thresh=TILE_THRESH) for t in crops]
    return codes, crops, {"quad": quad, "warp": warp, "cand": cand}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--url")
    ap.add_argument("--video")
    ap.add_argument("--image", help="classify a local frame PNG directly")
    ap.add_argument("--at", type=float, help="timestamp (s) for --url/--video")
    ap.add_argument("--clip-start", type=float, default=0.0)
    ap.add_argument("--seat", type=int, help="0-3 whose hand this is (else unknown)")
    ap.add_argument("--count", type=int, default=13, help="tile count (14 for the dealer's haipai)")
    ap.add_argument("--region", help="hand-band bbox 'x,y,w,h' (ref coords); else config.hand_band")
    ap.add_argument("--quad", help="operator-supplied haipai corners in ref coords, "
                                   "TL,TR,BR,BL as 'x0,y0,x1,y1,x2,y2,x3,y3' (reliable deskew)")
    ap.add_argument("--tiles", default="tiles")
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--scan", type=float, default=0.0,
                    help="±seconds to scrub around --at for the cleanest (hand-free) frame")
    ap.add_argument("--scan-step", type=float, default=0.3, help="scan sample interval (s)")
    ap.add_argument("--out", default=None)
    ap.add_argument("--debug", action="store_true", help="save mask/segmentation viz")
    args = ap.parse_args()

    with open(args.config, encoding="utf-8") as f:
        cfg = json.load(f)

    if args.image:
        img = cv2.imread(args.image)
    else:
        url = args.url
        if not url and not args.video:
            src = cfg.get("source", {})
            if src.get("type") == "youtube" and src.get("id"):
                url = f"https://www.youtube.com/watch?v={src['id']}"
        source = make_source(url=url, video=args.video, clip_start=args.clip_start, height=args.height)
        if args.scan > 0:
            img, chosen, motions = scan_median(source, args.at, args.scan, args.scan_step, args.count)
            if args.debug:
                print(f"scan: temporal median over {len(motions)} frames; stillest t={chosen}")
                for tt, m in motions:
                    print(f"   t={tt} motion={m}")
            args.at = chosen  # deep links point at the settled moment
        else:
            img = source.grab(args.at)

    h, w = img.shape[:2]
    sx, sy = w / cfg["ref_width"], h / cfg["ref_height"]
    lib = tiles.load_library(args.tiles)
    hand_crop = None

    if args.quad:
        # operator-anchored corners -> reliable deskew, no auto row-detection
        p = [float(v) for v in args.quad.split(",")]
        quad = np.float32([[p[i] * sx, p[i + 1] * sy] for i in range(0, 8, 2)])
        tile_crops, warp = deskew_split(img, quad, args.count)
        codes = [tiles.classify(t, lib, thresh=TILE_THRESH) for t in tile_crops]
        meta = {"quad": quad, "warp": warp}
    else:
        # No crop by default — the haipai fills much of the frame, and a fixed box
        # can clip it. The aspect filter finds the haipai among all bright blobs.
        # --region is an optional manual restriction.
        if args.region:
            R = scale_region([int(v) for v in args.region.split(",")], w, h,
                             cfg["ref_width"], cfg["ref_height"])
            hand_crop = crop(img, R)
        else:
            hand_crop = img
        codes, tile_crops, meta = read_hand(lib, hand_crop, args.count)
        if args.debug:
            print(f"debug: aspect target={meta['cand']['target']} picked={meta['cand']['picked']}")
            for c in meta["cand"]["candidates"]:
                print(f"   cand {c}")

    out_dir = os.path.dirname(args.out) if args.out else "out"
    unlabeled = os.path.join(out_dir, "unlabeled")
    hand, questions = [], []
    for i, ((code, score), tc) in enumerate(zip(codes, tile_crops)):
        if code is None:
            os.makedirs(unlabeled, exist_ok=True)
            p = os.path.join(unlabeled, f"hand_{args.seat}_{i}.png")
            cv2.imwrite(p, tc)
            questions.append({"kind": "tile", "seat": args.seat, "index": i,
                              "prompt": f"Unrecognised hand tile #{i} (best match {score}). "
                                        f"Label: python tiles.py add --code <t> --image {p}",
                              "link": source_link(cfg, args.at) if args.at else None})
            hand.append(None)
        else:
            hand.append(code)

    if args.debug and meta["warp"] is not None:
        os.makedirs(out_dir, exist_ok=True)
        viz = (hand_crop if hand_crop is not None else img).copy()
        cv2.polylines(viz, [meta["quad"].astype(int)], True, (0, 0, 255), 2)
        cv2.imwrite(os.path.join(out_dir, "hand_quad.png"), viz)
        warp = meta["warp"].copy()
        for i in range(1, args.count):
            cv2.line(warp, (i * CELL_W, 0), (i * CELL_W, CELL_H), (0, 0, 255), 1)
        cv2.imwrite(os.path.join(out_dir, "hand_deskewed.png"), warp)
        print(f"debug: deskewed {warp.shape[1]}x{warp.shape[0]}, {args.count} cells -> {out_dir}")

    result = {"seat": SEATS[args.seat] if args.seat is not None else None,
              "tiles_found": len(tile_crops), "hand": hand,
              "recognised": sum(1 for c in hand if c is not None), "questions": questions}
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.out:
        os.makedirs(out_dir, exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(text)
    print(text)


if __name__ == "__main__":
    main()
