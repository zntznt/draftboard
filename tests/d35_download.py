# Without a Claude host (as on GitHub Pages) every save path downloads a real file through the browser:
# exports in each format and scope, die lines as a separate zip, the project file and the style file.
from playwright.sync_api import sync_playwright
import http.server, threading, functools, zipfile, json, io
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='/home/claude/rw-forge'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, got = [], []
MAGIC = {'pdf': b'%PDF', 'png': b'\x89PNG', 'zip': b'PK', 'svg': b'<?xml', 'json': b'{'}
def check(dl, want_ext, label):
    name = dl.suggested_filename; data = open(dl.path(), 'rb').read()
    ext = name.rsplit('.', 1)[-1]
    if ext != want_ext: fails.append(f'{label}: got {name}')
    elif not data.startswith(MAGIC[ext]): fails.append(f'{label}: {name} is not a {ext} file')
    got.append(f'{label}={name} ({len(data)//1024} KB)'); return data
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#sample'); pg.wait_for_timeout(1500)
    if pg.evaluate('typeof window.claude') != 'undefined': fails.append('a Claude host is present')
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name', 'pages'); pg.check('input[name=np-sample][value="1"]', force=True); pg.click('#np-go'); pg.wait_for_timeout(2500)
    def export(scope, fmt, die=None):
        pg.keyboard.press('Control+e'); pg.wait_for_timeout(300)
        sub = pg.inner_text('#export-body .sub')
        if 'aren’t available' in sub: fails.append('export dialog says downloads are unavailable')
        pg.check(f'input[name=scope][value={scope}]', force=True); pg.check(f'input[name=fmt][value={fmt}]', force=True)
        if die: pg.select_option('#ex-die', die)
        with pg.expect_download(timeout=60000) as d: pg.click('#ex-go')
        pg.wait_for_timeout(300); msg = pg.inner_text('#ex-msg'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        if not msg.startswith('Downloaded'): fails.append(f'{scope}/{fmt}: message {msg!r}')
        return d.value
    check(export('board', 'pdf'), 'pdf', 'board pdf')
    check(export('board', 'png'), 'png', 'board png')
    check(export('board', 'svg'), 'svg', 'board svg')
    z = check(export('each', 'svg'), 'zip', 'each svg')
    n = len(zipfile.ZipFile(io.BytesIO(z)).namelist())
    if n < 2: fails.append(f'each svg zip holds {n} files')
    z = check(export('board', 'pdf', 'separate'), 'zip', 'die separate')
    names = zipfile.ZipFile(io.BytesIO(z)).namelist()
    if not any('-art' in x for x in names) or not any('-dielines' in x for x in names): fails.append(f'die zip holds {names}')
    pg.click('#b-proj'); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.click('[data-pf=save]')
    proj = json.loads(check(d.value, 'json', 'project'))
    if proj.get('name') != 'pages' or not proj.get('els'): fails.append('project file is not this project')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.click('[data-tab=style]'); pg.wait_for_timeout(400)
    with pg.expect_download() as d: pg.click('[data-sa=export]')
    st = json.loads(check(d.value, 'json', 'style'))
    if st.get('draftboardStyle') != 1 or not st.get('style'): fails.append('style file has no style')
    if errs: fails.append('page errors: ' + str(errs))
    b.close()
srv.shutdown()
print('d35 downloads:', 'pass ' + ', '.join(got) if not fails else 'FAIL ' + ' | '.join(fails))
