"""python sheet.py [out.jpg] [columns]: every picture in stills/ on one sheet, with its second written on it"""
import glob, os, sys
from PIL import Image, ImageDraw
f = sorted(glob.glob('stills/*.jpg')); assert f, 'stills/ is empty: run node render.mjs with some seconds first'
out = sys.argv[1] if len(sys.argv) > 1 else 'sheet.jpg'; a = Image.open(f[0]); n = int(sys.argv[2]) if len(sys.argv) > 2 else (5 if a.width > a.height else 8)
w = 1920 // n; h = round(w * a.height / a.width); W = Image.new('RGB', (n * w, -(-len(f) // n) * h))
for i, p in enumerate(f):
    im = Image.open(p).convert('RGB').resize((w - 4, h - 4)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 46, 14), fill=(0, 0, 0)); d.text((4, 1), os.path.basename(p)[1:-4].lstrip('0') or '0', fill=(255, 255, 0)); W.paste(im, (i % n * w, i // n * h))
W.save(out, quality=88); print(out, len(f), 'pictures')
