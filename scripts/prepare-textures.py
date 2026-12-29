"""
Turns source images into the web textures of the 3D Kitchen Studio.

  python scripts/prepare-textures.py <slab_png_dir> <polyhaven_dir>

Slabs: one file is one full slab, 126" x 63" (3.2 x 1.6 m). They were made with an
image model and are digital renditions, not photographs of slabs in stock.
Wood, floor and garden: Poly Haven, CC0. See docs/assets.md.
"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageEnhance, ImageFilter

Image.MAX_IMAGE_PIXELS = None
SLABS, PH = sys.argv[1:3]
OUT = 'public/textures'
SAT = {'macaubas-blue': .42, 'taj-mahal': .62, 'calacatta-gold': .82, 'blue-pearl': .72, 'calacatta-viola': .85}
BRI = {'black-galaxy': 1.15, 'taj-mahal': 1.02}


def slab(f):
    i = f[:-4]
    a = Image.open(os.path.join(SLABS, f)).convert('RGB')
    if i in SAT: a = ImageEnhance.Color(a).enhance(SAT[i])
    if i in BRI: a = ImageEnhance.Brightness(a).enhance(BRI[i])
    big = a.resize((2560, 1280), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 70, 2))
    big.save(f'{OUT}/stones/{i}.webp', quality=80, method=5)
    a.resize((1280, 640), Image.LANCZOS).save(f'{OUT}/stones/{i}-1280.webp', quality=78, method=5)
    a.resize((480, 240), Image.LANCZOS).save(f'{OUT}/stones/{i}-swatch.webp', quality=78, method=5)
    return i, a.resize((1, 1), Image.BOX).getpixel((0, 0)), os.path.getsize(f'{OUT}/stones/{i}.webp') // 1024


def toned(a, dark, light, contrast=1.0):
    """map the wood's own grain onto a two-colour ramp"""
    import numpy as np
    g = np.asarray(a.convert('L'), float) / 255
    lo, hi = np.percentile(g, 1), np.percentile(g, 99)
    g = np.clip((np.clip((g - lo) / (hi - lo), 0, 1) - .5) * contrast + .5, 0, 1)[..., None]
    c = np.array(dark) * (1 - g) + np.array(light) * g
    src = np.asarray(a, float); hue = src - src.mean(2, keepdims=True)
    return Image.fromarray(np.clip(c + hue * .18, 0, 255).astype('uint8'))


def tex(args):
    src, dst, size, q, ramp, rot = args
    a = Image.open(f'{PH}/{src}.jpg').convert('RGB').resize((size, size), Image.LANCZOS)
    if rot: a = a.rotate(90)
    if ramp: a = toned(a, *ramp)
    a.save(f'{OUT}/{dst}.webp', quality=q, method=5)
    return dst, os.path.getsize(f'{OUT}/{dst}.webp') // 1024


if __name__ == '__main__' and '--wood' in sys.argv: SLABS = None
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(slab, sorted(f for f in os.listdir(SLABS) if f.endswith('.png')) if SLABS else []): print(*r)
    # grain runs along v
    for r in ex.map(tex, [
        ('white_oak_veneer_diff', 'wood/oak', 1024, 80, ((150, 118, 84), (205, 178, 143)), False),
        ('american_walnut_veneer_diff', 'wood/walnut', 1024, 82, ((52, 33, 22), (122, 84, 58)), True),
        ('oak_wood_planks_diff', 'room/floor', 1536, 78, ((112, 84, 58), (200, 170, 134)), False),
        ('oak_wood_planks_nor', 'room/floor-n', 1024, 88, None, False), ('oak_wood_planks_rough', 'room/floor-r', 512, 70, None, False),
    ]): print(*r)
a = Image.open(f'{PH}/suburban_garden_s.jpg').convert('RGB').crop((400, 205, 1000, 455))
a = ImageEnhance.Color(a).enhance(.75).resize((768, 320), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
a.save(f'{OUT}/room/garden.webp', quality=72)
