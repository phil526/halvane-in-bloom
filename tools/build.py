# Builds dist/index.html: one file with the game code and every picture inlined (works as a Claude artifact
# and on GitHub Pages). python3 tools/build.py
import base64, json, os, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
html = src('src/index.template.html')
sprites = {}
for f in sorted(glob.glob(os.path.join(R, 'assets', '**', '*.*'), recursive=True)):
    ext = f.rsplit('.', 1)[1].lower()
    if ext not in ('png', 'webp', 'jpg', 'jpeg'): continue
    name = os.path.splitext(os.path.basename(f))[0]
    mime = 'image/jpeg' if ext in ('jpg', 'jpeg') else 'image/' + ext
    sprites[name] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(f, 'rb').read()).decode())
code = '\n'.join(src('src/' + n) for n in ['levels.js', 'audio.js', 'game.js'])
code = code.replace("if (typeof module !== 'undefined') module.exports", "if (false) module.exports")
html = html.replace('/*SPRITES*/', 'window.HB_SPRITES=' + json.dumps(sprites) + ';')
html = html.replace('/*GAME*/', code.replace('</script', '<\\/script'))
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
open(os.path.join(R, 'dist', 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(html)  # GitHub Pages serves the root
print('dist/index.html', len(html) // 1024, 'KB,', len(sprites), 'pictures')
