/* Runs the tests that work from any checkout, two at a time, and prints the output of those that fail: node tests/run_portable.js [part of a name ...] */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe', env = { ...process.env }, want = process.argv.slice(2);
if (process.platform === 'win32' && !env.CHROMIUM && fs.existsSync(chrome)) env.CHROMIUM = chrome;
const list = fs.readdirSync(__dirname).filter(f => /\.js$/.test(f) && f !== path.basename(__filename) && !['deadfield.js', 'mark_audit.js', 'gen_schema.js'].includes(f) /* two reports to read, and a file maker */ && (!want.length || want.some(w => f.includes(w)))).sort();
let bad = 0;
const run = f => new Promise(done => { const t = Date.now(); let out = '', late = false; const p = spawn(process.execPath, [path.join(__dirname, f)], { env, cwd: path.dirname(__dirname) }), k = setTimeout(() => { late = true; p.kill(); }, 600000);
  for (const s of [p.stdout, p.stderr]) s.on('data', d => { out = (out + d).slice(-6000); });
  p.on('close', c => { clearTimeout(k); c = c || late || /\bFAIL|\b[1-9]\d* bad\b/.test(out) || !out.trim(); /* the older ones say so, but end like the others */ if (c) bad++; console.log(`${c ? 'FAIL' : 'ok  '} ${f} ${Math.round((Date.now() - t) / 1000)} s${late ? ', stopped after 10 minutes' : ''}`); if (c) console.log(out.split('\n').filter(l => !/^ok/.test(l)).slice(-12).map(l => '     ' + l.slice(0, 260)).join('\n')); done(); }); });
(async () => { const q = [...list]; await Promise.all([0, 1].map(async () => { while (q.length) await run(q.shift()); })); console.log(`${list.length - bad} of ${list.length} pass`); process.exit(bad ? 1 : 0); })();
