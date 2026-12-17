"""Derive missing HD facade combos from a style's installed fronts, without generating (no credits).

usage: python hdderive.py TAG TARGET SOURCE [--max N] [--dry OUTDIR]
  TAG     style/area tag (fac-<TAG>_...), e.g. colonial
  TARGET  kind-wWfF-dD to make, e.g. casa-w1f3-d0
  SOURCE  kind-wWfF-dD to make it from (all its variants), e.g. casa-w2f3-d0

Operations (pixels are copied, never resampled):
- fewer bays: keep the door bay and the bays next to it (crop on a bay seam, the cut edge gets a party-wall line);
- more bays: repeat a window bay, cut where the two columns that meet match best;
- door bay moved to the middle: mirror the window bays to the door's left;
- more storeys: repeat a middle storey (or the top storey's window band), cut where the rows that meet match best.
-> src/art/hd/fac-TAG_TARGET-<n>.png, numbered after the existing ones."""
import os, sys, glob
from PIL import Image, ImageOps

HD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
B = 32


def parse(c):
    kind, rest = c.split('-w'); w, rest = rest.split('f'); f, d = rest.split('-d')
    return kind, int(w), int(f), int(d)


def diff(a, b):
    return sum(abs(x - y) for p, q in zip(a, b) for x, y in zip(p[:3], q[:3]))


def col(im, x): return [im.getpixel((x, y)) for y in range(im.height)]
def row(im, y): return [im.getpixel((x, y)) for x in range(im.width)]


def grow(im, axis, n, lo, hi):
    """Insert n copies of a 32px band [a, a+32) with lo <= a <= hi, choosing the seam that matches best."""
    for _ in range(n):
        L = im.width if axis == 'x' else im.height
        if min(hi, L - B - 1) < max(1, lo):  # a single bay/storey: repeat it whole
            out = Image.new('RGBA', (im.width + B, im.height) if axis == 'x' else (im.width, im.height + B))
            out.paste(im, (0, 0)); out.paste(im, (B, 0) if axis == 'x' else (0, B)); im = out; continue
        get = (lambda i: col(im, i)) if axis == 'x' else (lambda i: row(im, i))
        best = min(range(max(1, lo), min(hi, L - B - 1) + 1), key=lambda a: diff(get(a + B - 1), get(a - 1)) + diff(get(a + B), get(a)))
        if axis == 'x':
            out = Image.new('RGBA', (im.width + B, im.height))
            out.paste(im.crop((0, 0, best + B, im.height)), (0, 0)); out.paste(im.crop((best, 0, im.width, im.height)), (best + B, 0))
        else:
            out = Image.new('RGBA', (im.width, im.height + B))
            out.paste(im.crop((0, 0, im.width, best + B)), (0, 0)); out.paste(im.crop((0, best, im.width, im.height)), (0, best + B))
        im = out
    return im


def shrink_x(im, keep0, keep1):
    """Keep bays keep0..keep1-1, with a 1px party-wall shade on a cut edge."""
    out = im.crop((keep0 * B, 0, keep1 * B, im.height)).copy(); px = out.load()
    for y in range(out.height):
        if keep0 > 0: px[0, y] = tuple(int(v * 0.7) for v in px[0, y][:3]) + (255,)
        if keep1 * B < im.width: px[out.width - 1, y] = tuple(int(v * 0.7) for v in px[out.width - 1, y][:3]) + (255,)
    return out


def heal(im, x):
    """Hide the outline a bay brought to an inner seam at x: columns darker than their inner neighbours take its colours."""
    px = im.load(); lum = lambda c: sum(px[c, y][0] + px[c, y][1] + px[c, y][2] for y in range(im.height))
    for c, ref in ((x, x + 2), (x + 1, x + 2), (x - 1, x - 3), (x - 2, x - 3)):
        if 0 <= ref < im.width and 0 <= c < im.width and lum(c) < 0.8 * lum(ref):
            for y in range(im.height): px[c, y] = px[ref, y]
    return im


def height(im, sf, tf):
    if tf > sf:
        # A middle storey if there is one, else the top storey's band under its cornice.
        lo, hi = (B - 4, im.height - 2 * B + 4) if sf >= 3 else (6, im.height - B - B)
        im = grow(im, 'y', tf - sf, lo, max(lo, hi))
    elif tf < sf:
        # Drop middle storeys (keep the top and the ground floor).
        top, ground = im.crop((0, 0, im.width, B)), im.crop((0, im.height - (tf - 1) * B, im.width, im.height))
        out = Image.new('RGBA', (im.width, tf * B)); out.paste(top, (0, 0)); out.paste(ground, (0, B)); im = out
    return im


def derive(im, sw, sf, sd, tw, tf, td):
    # Door to bay 0 first (mirroring), then width, then the door's final bay, then height.
    if sd == sw - 1 and sd != 0: im = ImageOps.mirror(im); sd = 0
    if sd != 0 and td > 0 and td < tw - 1:
        # Door in the middle of both: keep each side's outer bays (they carry the edges), repeat a bay if short.
        def side(part, n, left):
            have = part.width // B
            if n == 0: return None
            if n < have: return part.crop(((have - n) * B if not left else 0, 0, (have - n) * B + n * B if not left else n * B, part.height))
            return grow(part, 'x', n - have, 1 if left else 1, part.width - B) if n > have else part
        L = side(im.crop((0, 0, sd * B, im.height)), td, True)
        R = side(im.crop(((sd + 1) * B, 0, im.width, im.height)), tw - 1 - td, False)
        out = Image.new('RGBA', (tw * B, im.height)); out.paste(L, (0, 0)); out.paste(im.crop((sd * B, 0, (sd + 1) * B, im.height)), (td * B, 0)); out.paste(R, ((td + 1) * B, 0))
        heal(heal(out, td * B), (td + 1) * B)
        im, sw, sd = out, tw, td
        im = height(im, sf, tf)
        assert im.size == (tw * B, tf * B), im.size
        return im
    if sd != 0: im = im.crop((sd * B, 0, im.width, im.height)); sw -= sd; sd = 0
    # Width: right of the door we need (tw-1-td) bays, left td bays.
    right = tw - 1 - td
    have = sw - 1
    if right < have: im = shrink_x(im, 0, 1 + right)
    elif right > have: im = grow(im, 'x', right - have, B - 4, im.width - B)
    if td > 0:
        if have < 1: raise SystemExit('need a window bay to mirror')
        win = ImageOps.mirror(im.crop((im.width - td * B, 0, im.width, im.height))) if right >= td else None
        if win is None:
            src = grow(im, 'x', td - right, B - 4, im.width - B) if td > right else im
            win = ImageOps.mirror(src.crop((src.width - td * B, 0, src.width, src.height)))
        out = Image.new('RGBA', (im.width + td * B, im.height)); out.paste(win, (0, 0)); out.paste(im, (td * B, 0)); im = heal(out, td * B)
    im = height(im, sf, tf)
    assert im.size == (tw * B, tf * B), im.size
    return im


if __name__ == '__main__':
    a = sys.argv[1:]
    tag, target, source = a[0], a[1], a[2]
    mx = int(a[a.index('--max') + 1]) if '--max' in a else 99
    dry = a[a.index('--dry') + 1] if '--dry' in a else None
    tk, tw, tf, td = parse(target); sk, sw, sf, sd = parse(source)
    srcs = sorted(glob.glob(os.path.join(HD, f'fac-{tag}_{source}-*.png')), key=lambda p: int(p.rsplit('-', 1)[1][:-4]))[:mx]
    if not srcs: raise SystemExit(f'no source fac-{tag}_{source}')
    outdir = dry or HD
    os.makedirs(outdir, exist_ok=True)
    n0 = len(glob.glob(os.path.join(HD, f'fac-{tag}_{target}-*.png'))) if not dry else 0
    for i, p in enumerate(srcs):
        im = derive(Image.open(p).convert('RGBA'), sw, sf, sd, tw, tf, td)
        im.save(os.path.join(outdir, f'fac-{tag}_{target}-{n0 + i}.png'))
    print(tag, target, 'from', source, len(srcs))
