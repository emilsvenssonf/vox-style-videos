"""Turns downloaded films, scans and photos into the files the film needs. Writes only to clips/NAME and img/NAME.
python bake.py clip NAME FILE START SECONDS [--crop auto|w:h:x:y] [--wide]    film -> clips/NAME/0001.jpg ... (24 per second)
    old 4:3 film loses its rough edges and gets a light clean-up. Wide film is kept as it is, and --wide forces that.
    --crop auto (the default) cuts off black bars. w:h:x:y is a box in the file's own pixels.
python bake.py page NAME FILE.pdf|IMAGE [PAGE]                                one page of a scanned document -> img/NAME.png
python bake.py still NAME IMAGE                                               a photo or cut-out -> img/NAME.jpg (.png if it is see-through)"""
import argparse, json, os, re, shutil, subprocess, sys
from collections import Counter
from PIL import Image, ImageFilter, ImageOps
Image.MAX_IMAGE_PIXELS = 400_000_000                                             # big map and newspaper scans are normal here
stop = lambda m: sys.exit('bake.py: ' + m)

def run(*a, log='error'):
    r = subprocess.run([a[0], '-hide_banner', '-v', log, *map(str, a[1:])], capture_output=True, text=True, errors='replace', stdin=subprocess.DEVNULL)
    if r.returncode: stop(f'{a[0]} could not read the film:\n' + r.stderr[-600:])
    return r.stdout + r.stderr
def bars(file, w, h, length):
    """The picture without black bars. Looks at 8 places in the whole film, because one dark shot would be cut too small."""
    box = None
    for i in range(8):
        for cw, ch, x, y in re.findall(r'crop=(\d+):(\d+):(\d+):(\d+)', run('ffmpeg', '-ss', round(length * (i + .5) / 8, 2), '-t', 1, '-i', file, '-an', '-vf', 'cropdetect=24:2:0', '-f', 'null', '-', log='info')):
            a, b, c, d = int(x), int(y), int(x) + int(cw), int(y) + int(ch); box = [min(box[0], a), min(box[1], b), max(box[2], c), max(box[3], d)] if box else [a, b, c, d]
    if not box: return w, h, 0, 0
    x, y = min(box[0], w - box[2]), min(box[1], h - box[3])                          # real bars are the same on both sides
    x, y = x * (x > w * .02), y * (y > h * .02); return w - 2 * x, h - 2 * y, x, y
def clip(a):
    i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,sample_aspect_ratio:format=duration', '-of', 'json', a.file], capture_output=True, text=True).stdout or '{}')
    if not i.get('streams'): stop('no film in ' + a.file)
    v = i['streams'][0]; w, h, length = v['width'], v['height'], float(i['format'].get('duration', 0)); n, d = (int(x) for x in v.get('sample_aspect_ratio', '1:1').split(':')); sar = n / d if n and d else 1
    if length and a.start >= length: stop(f'the film is only {length:.1f} s long')
    if a.crop == 'auto': cw, ch, x, y = bars(a.file, w, h, length)
    else:
        if not re.fullmatch(r'\d+:\d+:\d+:\d+', a.crop): stop('--crop is auto or w:h:x:y')
        cw, ch, x, y = map(int, a.crop.split(':'))
        if not (cw and ch and x + cw <= w and y + ch <= h): stop(f'the crop does not fit in the film, which is {w}x{h}')
    cut = (['-i', a.file, '-ss', a.start] if a.start < 120 else ['-ss', a.start, '-i', a.file]) + ['-t', a.seconds, '-an']; count = Counter()      # jumping ahead is fast but up to .2 s off in old MPEG files
    for k, c in re.findall(r'(TFF|BFF|Progressive|Undetermined): *(\d+)', ''.join(l for l in run('ffmpeg', *cut, '-vf', 'idet', '-f', 'null', '-', log='info').splitlines() if 'Multi frame' in l)): count[k] += int(c)
    combed = count['TFF'] + count['BFF'] > .1 * max(1, sum(count.values()))          # measured, because many files are labelled wrong
    wide = a.wide or cw * sar / ch > 1.5; size = f'1920:{round(1920 * ch / (cw * sar) / 2) * 2}' if wide else '1440:1080'
    f = ['bwdif=mode=send_frame'] * combed + ['fps=24', f'crop={cw}:{ch}:{x}:{y}'] + ([f'scale={size}:flags=lanczos'] if wide else ['crop=in_w*.955:in_h*.95', 'hqdn3d=2:1.5:3:3', f'scale={size}:flags=lanczos', 'unsharp=7:7:.7']) + ['setsar=1']
    new, old = f'clips/{a.name}.new', f'clips/{a.name}'; shutil.rmtree(new, ignore_errors=True); os.makedirs(new)
    run('ffmpeg', *cut, '-vf', ','.join(f), '-q:v', 3, new + '/%04d.jpg'); got = len(os.listdir(new))
    if not got: os.rmdir(new); stop('no pictures came out: check START and SECONDS')
    shutil.rmtree(old, ignore_errors=True); os.rename(new, old)                      # the old clip is only replaced once the new one worked
    print(f'{old}: {got} pictures, {got / 24:.1f} s, {size.replace(":", "x")},', 'deinterlaced' if combed else 'no deinterlacing needed', '' if got >= a.seconds * 24 - 2 else f'<- shorter than the {a.seconds:g} s you asked for')

def scan(file, number):
    """The one scanned picture that fills a PDF page."""
    from pypdf import PdfReader
    pages = PdfReader(file).pages
    if not 1 <= number <= len(pages): stop(f'{file} has {len(pages)} pages')
    p = pages[number - 1]; box = p.mediabox; why = f'page {number} of {file} is not one single scanned picture (it is made of text, or of several pictures).\nOpen the PDF, save or screenshot that page as a large PNG, then: python bake.py page NAME that.png'
    try: pics = [i.image for i in p.images]
    except Exception as e: stop(f'{why}\n({type(e).__name__}: {e})')
    pics = [i for i in pics if i]; big = max(pics, key=lambda i: i.width * i.height, default=None)
    if not big or max(big.size) < 1000 or sum(i.width * i.height > .1 * big.width * big.height for i in pics) > 1 or abs(big.width / big.height / float(box.width / box.height) - 1) > .15: stop(why)
    return big.rotate(-p.rotation, expand=True) if p.rotation else big
def page(a):
    im = scan(a.file, a.page) if a.file.lower().endswith('.pdf') else ImageOps.exif_transpose(Image.open(a.file))
    if im.mode == '1':                                                               # black-or-white scan -> smooth letters at twice the size
        im = im.convert('L').resize((im.width * 2, im.height * 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.6)).point([min(255, max(0, int((i / 255 - .5) * 816 + 127.5))) for i in range(256)])
    elif im.mode not in ('L', 'RGB'): im = im.convert('RGB')
    im.thumbnail((8000, 8000), Image.LANCZOS); save(im, a.name + '.png')
    if im.width < 2000: print('  small scan: a close-up of one line will look soft')
def still(a):
    im = ImageOps.exif_transpose(Image.open(a.file)); clear = im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info; im = im.convert('RGBA' if clear else 'RGB'); im.thumbnail((3840, 3840), Image.LANCZOS); save(im, a.name + ('.png' if clear else '.jpg'))
def save(im, name): os.makedirs('img', exist_ok=True); im.save('img/' + name, quality=93); print(f'img/{name}: {im.width}x{im.height}')

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest='job', required=True)
    for job, extra in ((clip, (('start', float), ('seconds', float))), (page, ()), (still, ())):
        q = s.add_parser(job.__name__); q.add_argument('name'); q.add_argument('file'); q.set_defaults(go=job)
        for n, t in extra: q.add_argument(n, type=t)
        if job is page: q.add_argument('page', type=int, nargs='?', default=1)
        if job is clip: q.add_argument('--crop', default='auto'); q.add_argument('--wide', action='store_true')
    a = p.parse_args()
    if not re.fullmatch(r'[\w-]+', a.name): stop('NAME may only use letters, numbers, - and _')      # so nothing is ever written outside clips/ and img/
    if not os.path.isfile(a.file): stop('no such file: ' + a.file)
    if a.job == 'clip' and not (a.start >= 0 and a.seconds > 0): stop('START and SECONDS must be positive')
    a.go(a)
