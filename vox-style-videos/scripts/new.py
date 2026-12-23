"""python new.py short|documentary FOLDER "Title"   makes a video project and installs what it needs inside it
python new.py check                              only checks this computer"""
import importlib.util, json, os, shutil, subprocess, sys
skill = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); need = {'numpy': 'numpy', 'scipy': 'scipy', 'PIL': 'pillow', 'faster_whisper': 'faster-whisper', 'pypdf': 'pypdf'}
def browser():
    if sys.platform == 'win32': return any(os.path.exists(os.path.join(os.environ.get(v, ''), p)) for v in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA') for p in (r'Google\Chrome\Application\chrome.exe', r'Microsoft\Edge\Application\msedge.exe'))
    if sys.platform == 'darwin': return any(os.path.exists(f'/Applications/{a}.app') for a in ('Google Chrome', 'Microsoft Edge'))
    return any(shutil.which(b) for b in ('google-chrome', 'google-chrome-stable', 'microsoft-edge'))
def check():
    bad = [f'{t} is missing: {how}' for t, how in (('node', 'install Node.js 20 or newer from nodejs.org'), ('npm', 'it comes with Node.js'), ('ffmpeg', 'Windows: winget install Gyan.FFmpeg, Mac: brew install ffmpeg'), ('ffprobe', 'it comes with ffmpeg')) if not shutil.which(t)]
    if not browser(): bad.append('Google Chrome or Microsoft Edge is missing: it draws the pictures')
    miss = [p for m, p in need.items() if not importlib.util.find_spec(m)]
    if miss: bad.append(f'Python parts are missing: "{sys.executable}" -m pip install ' + ' '.join(miss))
    print('\n'.join('!! ' + b for b in bad) or 'This computer has everything.'); return not bad
a = sys.argv[1:]
if a == ['check']: sys.exit(not check())
if len(a) != 3 or a[0] not in ('short', 'documentary'): raise SystemExit(__doc__)
kind, folder, title = a; folder = os.path.abspath(folder)
if os.path.exists(folder) and os.listdir(folder): raise SystemExit(folder + ' is not empty: pick a new folder')
ok = check()
for part in ('shared', kind): shutil.copytree(os.path.join(skill, 'kit', part), folder, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__', 'node_modules'))
json.dump(dict(format=kind, title=title, world=os.path.join(skill, 'data', 'world.json').replace('\\', '/')), open(os.path.join(folder, 'video.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
if shutil.which('npm'):
    if subprocess.run([shutil.which('npm'), 'install', '--no-audit', '--no-fund', '--loglevel=error'], cwd=folder).returncode: raise SystemExit('npm install failed: see the message above')
print('project ready:', folder); sys.exit(not ok)
