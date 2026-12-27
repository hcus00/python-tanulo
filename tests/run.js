/* A PyTanuló automatikus tesztje.
 *   cd tests && npm install && npx playwright install chromium && npm test
 * Egy valódi böngészőben (Playwright) végigmegy az oldalon:
 *  - minden téma minden feladatát megoldja a felületen át (teszt, beírós, kódolós, hibakereső, sorbarendezős, nyomkövetési táblázat),
 *  - minden érettségi feladatsort kipróbál (a mintamegoldás teljes pontot kap, a kezdőkód és a „beégetett” kimenet nem),
 *  - ellenőrzi, hogy nincs konzolhiba és vízszintes görgetés telefonméreten,
 *  - lefuttatja az axe akadálymentességi ellenőrzést.
 * A Pyodide a tests/node_modules-ból jön, az interneten nem kell elérni semmit. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PYD = path.dirname(require.resolve('pyodide/package.json'));
let AXE = null;
try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { console.log('(az axe-core nincs telepítve, az akadálymentességi ellenőrzés kimarad)'); }

const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', json: 'application/json', wasm: 'application/wasm', zip: 'application/zip', webmanifest: 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u.startsWith('/__pyodide/') ? path.join(PYD, u.slice(10)) : path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) && !f.startsWith(PYD)) { r.statusCode = 403; return r.end(); }
  try { r.setHeader('content-type', MIME[f.split('.').pop()] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }
  catch (e) { r.statusCode = 404; r.end(); }
});

const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const want = (n) => !ONLY.length || ONLY.includes(n);
const problems = [];
const bad = (...a) => { problems.push(a.join(' ')); console.log('  HIBA:', ...a); };
const section = (s) => console.log('\n== ' + s);

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.PY_BASE = '/__pyodide/'; });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(base);

  /* a résztesztek a tests/t/ mappában, a fájlnév sorszáma szerinti sorrendben futnak (egy közös oldalon, egymás állapotára építve) */
  const T = { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT };
  for (const f of fs.readdirSync(path.join(__dirname, 't')).filter(f => /^\d+-[a-z]+\.js$/.test(f)).sort()) {
    const name = f.replace(/^\d+-|\.js$/g, '');
    if (want(name)) await require('./t/' + f)(T);
  }

  if (errs.length) errs.forEach(e => bad('konzolhiba:', e));
  await browser.close(); server.close();
  console.log('\n' + (problems.length ? problems.length + ' hiba.' : 'Minden teszt sikerült.'));
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
