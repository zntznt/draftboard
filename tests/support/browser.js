/* Serves this checkout on a free port and opens the editor in headless Chrome, for the node tests that need the real app.
   PLAYWRIGHT: path of the playwright module, if require('playwright') does not find it.
   CHROMIUM, FIREFOX, WEBKIT: path of a browser, if playwright's own is not installed. BROWSER: firefox or webkit instead of Chrome, with playwright's own. */
const http = require('http'), fs = require('fs'), path = require('path');
const browsers = require(process.env.PLAYWRIGHT || 'playwright'), BROWSER = process.env.BROWSER || 'chromium';
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };

function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(file, (err, data) => {
      res.writeHead(err ? 404 : 200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(err ? '' : data);
    });
  });
  return new Promise(done => server.listen(0, '127.0.0.1', () => done(server)));
}

/* expose: names of functions inside editor.js to put on window.__ed, as {name: 'expression'} */
async function open({ expose = {} } = {}) {
  const server = await serve(), errors = [];
  let browser;
  const close = async () => { if (browser) await browser.close(); server.close(); };
  try {
    browser = await browsers[BROWSER].launch(process.env[BROWSER.toUpperCase()] ? { executablePath: process.env[BROWSER.toUpperCase()] } : {});
    const page = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', e => errors.push(String(e)));
    await page.route(url => url.hostname !== '127.0.0.1' && /^http/.test(url.protocol), route => route.abort());
    const names = Object.entries(expose).map(([k, v]) => `${k}:${v}`).join(',');
    await page.route('**/editor.js', async route => {
      const response = await route.fetch(), body = await response.text();
      await route.fulfill({ response, body: body.replace('window.__forge={', () => `window.__ed={${names}};window.__forge={`) });
    });
    const url = `http://127.0.0.1:${server.address().port}/index.html`;
    /* the editor on a fresh sample project, with its fonts in */
    const fresh = async () => {
      await page.goto('about:blank'); // the same address again would not load anything
      await page.goto(url + '#sample');
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForFunction(() => window.__forge && window.RW);
      await page.waitForTimeout(900);
    };
    await fresh();
    return { page, errors, fresh, close };
  } catch (e) { await close(); throw e; }
}
module.exports = { open };
