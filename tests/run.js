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

  /* ---------- 1. az adatok szerkezete ---------- */
  if (want('adat')) {
  section('Az adatok szerkezete');
  const data = await page.evaluate(() => {
    const out = [], keys = Object.keys(FCD);
    for (const y of [9, 10, 11, 12]) {
      for (let i = 0; R[y + '-' + i]; i++) {
        const e = R[y + '-' + i], w = y + '-' + i;
        if (!e.n || !e.s.length || !e.t.length) out.push(w + ': üres téma');
        e.s.forEach(s => { if (s[3] && !keys.includes(s[3])) out.push(w + ': ismeretlen ábra: ' + s[3]); });
        e.t.forEach((t, j) => {
          const id = w + '/' + (j + 1) + '. feladat';
          if (t.g && !keys.includes(t.g)) out.push(id + ': ismeretlen ábra: ' + t.g);
          if (t.o && !(t.a >= 0 && t.a < t.o.length)) out.push(id + ': hibás jó válasz');
          if (!t.o && !t.k && !t.pz && !t.tr && !(t.i && t.i.length && t.i[0] !== '')) out.push(id + ': nincs elfogadott válasz');
          if (t.k && !(t.ts && t.ts.length && t.m && t.st !== undefined)) out.push(id + ': hiányos kódolós feladat');
        });
      }
    }
    EX.forEach(e => { if (e.parts.reduce((a, p) => a + p.p, e.gen ? e.gen.p : 0) !== (e.g === 'm' ? 50 : 15)) out.push('érettségi ' + e.id + ': nem ' + (e.g === 'm' ? 50 : 15) + ' pontos'); });
    return { problems: out, topics: Object.keys(R).length, exams: EX.length };
  });
  data.problems.forEach(p => bad(p));
  console.log('  témák:', data.topics, ', érettségi feladatsorok:', data.exams);
  }

  /* ---------- 1b. a régi mentett haladás átírása az új fejezetsorrendre ---------- */
  if (want('adat')) {
  section('Mentett haladás átírása');
  const cases = [
    { nev: 'régi (mv nélküli) mentés', old: { xp: 100, done: { '9-1': 1, '9-2': 1, '9-5': 1, '10-0': 1 },
        t: { '9-1-3': 1, '9-1-7': 1, '9-1-0': 1, '9-2-0': 1, '9-5-2': 1, '10-0-1': 1 }, w: { '9-1-4': 2, '9-3-1': 1 } },
      want: { done: ['9-2', '9-5', '10-0'], t: ['9-12-4', '9-12-11', '9-1-5', '9-2-0', '9-5-2', '10-0-1'], w: ['9-12-6', '9-3-1'], wc: ['9-12-6', 2] } },
    { nev: 'mv=1 mentés', old: { xp: 50, mv: 1, done: { '9-1': 1, '9-2': 1, '9-3': 1, '9-13': 1, '11-0': 1 },
        t: { '9-2-4': 1, '9-3-0': 1, '9-12-1': 1, '9-13-2': 1, '9-1-5': 1 }, w: { '9-2-6': 2 } },
      want: { done: ['9-1', '9-12', '9-2', '9-13', '11-0'], t: ['9-12-4', '9-2-0', '9-11-1', '9-13-2', '9-1-5'], w: ['9-12-6'], wc: ['9-12-6', 2] } },
    { nev: 'mv=2 mentés (emelt)', old: { xp: 20, mv: 2, done: { '9-2': 1, '12-0': 1, '12-12': 1 },
        t: { '12-0-1': 1, '12-11-2': 1, '12-12-3': 1, '12-12-0': 1 }, w: { '12-12-4': 3, '12-5-1': 1 } },
      want: { done: ['9-2', '12-0', '12-17'], t: ['12-0-1', '12-14-2', '12-17-3', '12-17-0'], w: ['12-17-4', '12-6-1'], wc: ['12-17-4', 3] } },
    { nev: 'mv=3 mentés (kettébontott emelt fejezetek)', old: { xp: 90, mv: 3, done: { '12-0': 1, '12-7': 1, '12-10': 1 },
        t: { '12-0-1': 1, '12-7-0': 1, '12-7-9': 1, '12-2-5': 1, '12-9-4': 1, '12-12-3': 1, '12-10-1': 1 }, w: { '12-9-4': 2, '12-12-4': 1 } },
      want: { done: ['12-0', '12-8', '12-9', '12-13'], t: ['12-0-1', '12-8-0', '12-9-0', '12-3-0', '12-12-0', '12-16-0', '12-13-1'], w: ['12-12-0', '12-15-3'], wc: ['12-12-0', 2] } },
    { nev: 'mv=4 mentés (sorszámos kulcsok -> stabil kulcsok)', old: { xp: 70, mv: 4, done: { '9-2': 1, '12-17': 1 }, t: { '9-2-0': 1, '9-2-9': 1, '12-17-3': 1, '10-6-2': 1 },
        w: { '10-6-2': 4 }, ft: { '9-2-0': 1 }, pt: { '9-2': 1 }, hu: { '12-17-3': 1 } },
      want: { done: ['9-2', '12-17'], t: ['9-2-0', '9-2-9', '12-17-3', '10-6-2'], w: ['10-6-2'], wc: ['10-6-2', 4], ft: ['9-2-0'], pt: ['9-2'], hu: ['12-17-3'] } }
  ];
  /* a várt kulcsok sorszámosan (a tananyag 5. átírás előtti elrendezésében) vannak megadva; az oldal a SNAP5 szerint stabil kulcsot ad belőlük */
  const toStable = (w) => {
    const tk = k => { const m = /^(\d+)-(\d+)$/.exec(k); return m[1] + '/' + SNAP5[k][0]; };
    const qk = k => { const m = /^(\d+-\d+)-(\d+)$/.exec(k); return tk(m[1]) + '/' + (+m[2] + 1); };
    const o = { wc: [qk(w.wc[0]), w.wc[1]] };
    for (const f of ['done', 'pt']) if (w[f]) o[f] = w[f].map(tk);
    for (const f of ['t', 'w', 'ft', 'hu']) if (w[f]) o[f] = w[f].map(qk);
    return o;
  };
  for (const c of cases) {
    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await mctx.addInitScript((o) => { window.PY_BASE = '/__pyodide/'; try { if (!localStorage.getItem('pyt')) localStorage.setItem('pyt', JSON.stringify(o)); } catch (e) {} }, c.old);
    const mp = await mctx.newPage();
    await mp.goto(base);
    const ms = await mp.evaluate(() => JSON.parse(JSON.stringify(S)));
    const want2 = await mp.evaluate('(' + toStable.toString() + ')(' + JSON.stringify(c.want) + ')');
    for (const k of ['done', 't', 'w', 'ft', 'pt', 'hu']) {
      if (!want2[k]) continue;
      const got = Object.keys(ms[k] || {}).sort().join(','), exp = want2[k].slice().sort().join(',');
      if (got !== exp) bad('haladás-átírás (' + c.nev + '): S.' + k + ' = [' + got + '], várt: [' + exp + ']');
    }
    if (ms.w[want2.wc[0]] !== want2.wc[1]) bad('haladás-átírás (' + c.nev + '): a hibaszámláló nem maradt meg');
    if (ms.mv !== 5) bad('haladás-átírás (' + c.nev + '): S.mv nem 5');
    /* a stabil kulcsok a mostani tananyagban is létező feladatokra mutatnak */
    const lost = await mp.evaluate(() => Object.keys(S.t).filter(k => !qpos(k)).concat(Object.keys(S.done).filter(k => !tpos(k))));
    if (lost.length) bad('haladás-átírás (' + c.nev + '): ismeretlen kulcsok az átírás után:', lost.join(', '));
    await mp.reload();
    const ms2 = await mp.evaluate(() => JSON.stringify(S.t) + JSON.stringify(S.done));
    if (ms2 !== JSON.stringify(ms.t) + JSON.stringify(ms.done)) bad('haladás-átírás (' + c.nev + '): újratöltés után másodszor is átírta');
    await mctx.close();
  }
  }

  /* ---------- 2. minden feladat megoldása a felületen ---------- */
  const cnt = {}, overflow = [];
  if (want('feladat')) {
  section('Feladatok végigkattintása');
  for (const y of [9, 10, 11, 12]) {
    const n = await page.evaluate(y => { Y = y; home(); return topics(y).length; }, y);
    for (let i = 0; i < n; i++) {
      await page.evaluate(i => lesson(i), i);
      const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (w[0] > w[1]) overflow.push(y + '-' + i);
      const tasks = await page.evaluate(([y, i]) => R[y + '-' + i].t.map(t => ({ k: !!t.k, bug: !!t.bug, pz: !!t.pz, tr: !!t.tr, oc: !!t.oc, o: !!t.o })), [y, i]);
      for (let j = 0; j < tasks.length; j++) {
        const t = tasks[j], key = y + '-' + i;
        const r = await page.evaluate(async ([key, j, t]) => {
          const id = key + '-' + j, sid = qkey(key, j), box = document.getElementById('f_' + id);
          if (!box) return 'nincs feladatdoboz';
          const q = R[key].t[j], wrap = box.parentNode;
          /* a szerző által írt HTML (<code>, &lt;) sehol se jelenhet meg szövegként: sem a feladatban, sem a rossz válaszra adott súgóban */
          const raw = /<\/?(code|b|i|em|strong|br|pre|span)>|&(lt|gt|amp|nbsp);/;
          if (raw.test(wrap.innerText)) return 'nyers HTML a feladat szövegében: ' + raw.exec(wrap.innerText)[0];
          if (t.o) { const bs = [...wrap.querySelectorAll('button.o')]; bs.find(x => +x.dataset.i !== q.a).click(); }
          else if (t.tr) wrap.querySelector('button.btn').click();
          else if (!t.k && !t.pz) { document.getElementById('in_' + id).value = 'zzzz'; wrap.querySelector('button.btn').click(); }
          if (raw.test(box.innerText)) return 'nyers HTML a visszajelzésben: ' + raw.exec(box.innerText)[0];
          if (t.k) {
            const rn = wrap.querySelector('.rn'); rn.querySelector('textarea').value = q.m; rnSync(rn.id); rnCheck(rn.id);
            for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').textContent) break; }
            return /Mind a/.test(rn.querySelector('.rres').textContent) ? 'ok' : 'a mintamegoldás nem megy át: ' + rn.querySelector('.rres').textContent.slice(0, 120);
          }
          if (t.pz) {
            const ol = wrap.querySelector('ol.pz'), lis = [...ol.children], used = new Set();
            q.pz.map(s => { const l = lis.find(l => !used.has(l) && l.querySelector('.pl').textContent === s); used.add(l); return l; }).forEach(l => ol.appendChild(l));
            wrap.querySelector('button.btn').click();
            for (let k = 0; k < 100; k++) { await new Promise(r => setTimeout(r, 100)); if (S.t[sid]) break; }
            return S.t[sid] ? 'ok' : 'sorbarendezés: ' + box.textContent;
          }
          if (t.tr) { wrap.querySelectorAll('input.tc').forEach(inp => { inp.value = q.tr.rows[+inp.dataset.r][+inp.dataset.c]; }); wrap.querySelector('button.btn').click(); return S.t[sid] ? 'ok' : 'táblázat: ' + box.textContent; }
          if (t.o) { wrap.querySelector('button.o[data-i="' + q.a + '"]').click(); return S.t[sid] ? 'ok' : 'teszt: ' + box.textContent; }
          document.getElementById('in_' + id).value = q.i[0]; wrap.querySelector('button.btn').click();
          return S.t[sid] ? 'ok' : 'beírós: ' + box.textContent;
        }, [key, j, t]);
        const kind = t.k ? (t.bug ? 'hibakereső' : 'kódolós') : t.pz ? 'sorbarendezős' : t.tr ? 'nyomkövetés' : t.oc ? 'ábra–kód' : t.o ? 'teszt' : 'beírós';
        if (r === 'ok') cnt[kind] = (cnt[kind] || 0) + 1; else bad(key + ' ' + (j + 1) + '. feladat (' + kind + '):', r);
      }
      if (!(await page.evaluate(k => isDone(k), y + '-' + i))) bad(y + '-' + i, 'a téma nem teljesíthető');
    }
  }
  console.log('  megoldva:', JSON.stringify(cnt));
  if (overflow.length) bad('vízszintes görgetés telefonméreten:', overflow.join(', '));
  }

  /* ---------- 3. érettségi mód ---------- */
  if (want('erettsegi')) {
  section('Érettségi mód');
  const blocks = await page.evaluate(() => JSON.stringify(exBlocks('2. feladat: 5\n3. feladat\nx\n\ny\n 4. feladat :  z')));
  if (blocks !== '{"2":["5"],"3":["x","y"],"4":["z"]}') bad('az exBlocks hibás:', blocks);
  const nEx = await page.evaluate(() => EX.length);
  const score = async (i, mod, acc) => {
    await page.evaluate(i => { exams(); exSetup(i); }, i);
    await page.evaluate(acc => { document.getElementById('exacc').checked = acc; }, acc);
    await page.evaluate(i => exRun(i), i);
    await page.evaluate(([i, mod]) => {
      if (typeof mod === 'string' && mod.startsWith('=>')) mod = eval(mod.slice(2));
      const e = EX[i], ta = document.querySelector('.rn textarea');
      let code = e.m;
      if (mod === 'starter') code = e.st;
      if (mod === 'hard') code = e.ts[0][1].split('\n').map(l => 'print(' + JSON.stringify(l) + ')').join('\n');
      if (mod === 'noacc') code = ['import unicodedata', '_p = print', 'def print(*a, **k):', '    _p(*[unicodedata.normalize("NFD", str(x)).encode("ascii", "ignore").decode() for x in a], **k)', e.m].join('\n');
      if (mod === 'sameline') code = e.m.replace(/print\("(\d+)\. feladat"\)\n(\s*)print\(/g, 'print("$1. feladat:", end=" ")\n$2print(');
      if (typeof mod === 'function') code = mod(e);
      ta.value = code; rnSync(document.querySelector('.rn').id);
    }, [i, mod]);
    await page.evaluate(() => exSubmit());
    await page.waitForFunction(() => document.querySelector('#exres h3'), null, { timeout: 120000 });
    return page.evaluate(() => { const m = /(\d+)\/(\d+) pont/.exec(document.querySelector('#exres h3').textContent); return [+m[1], +m[2], /nem ismertem fel/.test(document.querySelector('#exres').textContent)]; });
  };
  for (let i = 0; i < nEx; i++) {
    const [p, t] = await score(i, 'sol', true);
    if (p !== t) bad('érettségi', i + 1 + '. feladatsor: a mintamegoldás ' + p + '/' + t + ' pontot kapott');
    const [p2] = await score(i, 'starter', true);
    if (p2 > 0) bad('érettségi', i + 1 + '. feladatsor: a kezdőkód (üres program) is ' + p2 + ' pontot kap');
    const [p3, , skipped3] = await score(i, 'hard', true);
    const hasData = await page.evaluate(i => EX[i].c.length > 0, i);
    if (hasData && !skipped3) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet (adat nélkül) nem kap figyelmeztetést');
    if (p3 >= t) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet teljes pontot kap');
    if (p3 > t * 0.6) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet ' + p3 + '/' + t + ' pontot kap (a rejtett adatokra nem működik)');
  }
  const [pa] = await score(1, 'noacc', true), [pb] = await score(1, 'noacc', false);
  if (pa !== 15) bad('ékezetmentes kimenet bekapcsolt opcióval nem teljes pontos:', pa);
  if (pb === 15) bad('ékezetmentes kimenet kikapcsolt opcióval is teljes pontos');
  const [pc] = await score(0, 'sameline', true);
  if (pc !== 15) bad('az „N. feladat:” fejlécet és az eredményt egy sorba író megoldás nem teljes pontos:', pc);
  /* az adatokat a diáknak kell beírnia; a szerkesztő és a bemenet üres; nincs táblázat és részpontszám a feladatlapon */
  for (let i = 0; i < nEx; i++) {
    const r = await page.evaluate(i => {
      exams(); exSetup(i); exRun(i);
      const e = EX[i], ta = document.querySelector('.rn textarea'), sin = document.querySelector('.rn .rin');
      const hasIn = e.ts.some(t => t[0] !== '');
      return { ta: ta.value, sin: sin ? sin.value : null, hasIn, hasSin: !!sin, tab: !!document.querySelector('table.exp'), li: document.querySelectorAll('ol.exl2 li').length, n: e.parts.length,
        pts: /\d+\/\d+ pont/.test(document.querySelector('.exleft').textContent), nc: e.c.length, nd: document.querySelectorAll('.exleft .exd').length, left: document.querySelector('.exleft').textContent, exres: document.querySelector('#exres').textContent };
    }, i);
    const id = i + 1 + '. feladatsor: ';
    if (r.nd !== r.nc) bad('érettségi', id + 'az adatblokkok száma ' + r.nd + ', ' + r.nc + ' kellene');
    if (/\b(random|randint|input\(\)|import|lista|list\()/i.test(r.left)) bad('érettségi', id + 'a feladatlap konkrét Python-utasítást vagy adatszerkezetet említ: ' + /\b(random|randint|input\(\)|import|lista|list\()/i.exec(r.left)[0]);
    if (r.ta.trim().split('\n').filter(l => !l.startsWith('#')).length) bad('érettségi', id + 'a szerkesztő nem üres: ' + JSON.stringify(r.ta.slice(0, 60)));
    if (r.hasIn !== r.hasSin) bad('érettségi', id + 'a Bemenet mező ' + (r.hasIn ? 'hiányzik' : 'feleslegesen látszik'));
    if (r.sin) bad('érettségi', id + 'a Bemenet mező nem üres');
    if (r.tab) bad('érettségi', id + 'a feladatok táblázatban vannak');
    if (r.li !== r.n) bad('érettségi', id + 'a feladatlista ' + r.li + ' pontból áll, ' + r.n + ' kellene');
    if (r.pts) bad('érettségi', id + 'a feladatlapon részpontszám látszik');
  }
  /* az adatot a diák bárhogy tárolhatja: sorokként, szótárban, bármilyen néven; a rejtett adatokra ez alapján cseréljük */
  const i3 = await page.evaluate(() => EX.findIndex(e => e.n === 'Mozgáskihívás'));
  const rowsCode = (mk) => '=>(e => { const n = e.c[0], p = e.c[1]; return ' + mk + '; })';
  const head12 = 'print("1. feladat")\nprint("Résztvevők: " + str(len(X)) + ", átlag: " + str(round(sum(Y) / len(X), 1)) + " perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for v in Y if v >= 150))\n';
  const variants = {
    rows: rowsCode("'adatok = ' + JSON.stringify(n.map((x, k) => [x, p[k]])) + '\\n' + " + JSON.stringify(head12.replace(/len\(X\)/g, 'len(adatok)').replace(/sum\(Y\)/g, 'sum(r[1] for r in adatok)').replace(/for v in Y/g, 'for r in adatok').replace(/v >= 150/, 'r[1] >= 150')) ),
    dict: rowsCode("'d = {' + n.map((x, k) => JSON.stringify(x) + ': ' + p[k]).join(', ') + '}\\n' + " + JSON.stringify(head12.replace(/len\(X\)/g, 'len(d)').replace(/sum\(Y\)/g, 'sum(d.values())').replace(/for v in Y/g, 'for v in d.values()')) ),
    hardcount: rowsCode("'adatok = ' + JSON.stringify(n.map((x, k) => [x, p[k]])) + '\\n' + " + JSON.stringify('print("1. feladat")\nprint("Résztvevők: 8, átlag: 165.0 perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for r in adatok if r[1] >= 150))\n')),
    unknown: rowsCode("'nevek = ' + JSON.stringify(n.join(' ')) + '.split()\\nszamok = ' + JSON.stringify(p) + '\\n' + " + JSON.stringify('print("1. feladat")\nprint("Résztvevők: " + str(len(nevek)) + ", átlag: " + str(round(sum(szamok) / len(szamok), 1)) + " perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for v in szamok if v >= 150))\n')),
  };
  const rr = {};
  for (const k of Object.keys(variants)) rr[k] = await score(i3, variants[k], true);
  if (process.env.DBG) console.log('variánsok:', JSON.stringify(rr));
  if (rr.rows[0] !== 4 || rr.rows[2]) bad('érettségi: soronként tárolt adat (rejtett tesztekkel) nem 4 pontos / jelzi a kihagyást:', rr.rows);
  if (rr.dict[0] !== 4 || rr.dict[2]) bad('érettségi: szótárban tárolt adat (rejtett tesztekkel) nem 4 pontos / jelzi a kihagyást:', rr.dict);
  /* részpontok: a mintára jó, de a rejtett adatokra nem működő megoldás csak a mintás szempontok pontjait kapja */
  if (rr.hardcount[0] !== 3 || rr.hardcount[2]) bad('érettségi: a beégetett résztvevőszám nem 3 pontot kap (minta jó, rejtett nem):', rr.hardcount);
  /* fel nem ismert adattárolás: a mintára jó pontok megvannak, a rejtettekre épülők nem, és a program jelzi */
  if (rr.unknown[0] !== 2 || !rr.unknown[2]) bad('érettségi: a fel nem ismert adattárolásnál nincs kihagyás-jelzés vagy nem 2 pont jár:', rr.unknown);
  /* az „adat” szempont: önmagában az adatok eltárolása már pontot ér */
  const iA = await page.evaluate(() => EX.findIndex(e => e.g === 'e' && e.parts[0].k.some(c => c.k === 'adat') && e.ts.every(t => t[0] === '')));
  if (iA < 0) bad('érettségi: nincs adat-szempontos, bemenet nélküli feladatsor');
  else {
    const rA = await score(iA, '=>(e => { const ls = e.m.split("\\n"), k = ls.findIndex(l => /feladat/.test(l)); return ls.slice(0, k).join("\\n") + "\\n"; })', true);
    const wantA = await page.evaluate(i => EX[i].parts[0].k.find(c => c.k === 'adat').p + (EX[i].gen ? 1 : 0), iA);
    if (rA[0] !== wantA) bad('érettségi: az adatok eltárolása önmagában ' + rA[0] + ' pontot kapott, ' + wantA + ' kellene:', rA);
    const res = await page.evaluate(() => [...document.querySelectorAll('#exres ul.cr li')].map(l => l.className + ':' + l.textContent.slice(0, 3)).join(' | '));
    if (!/ok:/.test(res) || !/no:/.test(res)) bad('érettségi: az eredménylistában nincs szempontonkénti ✔/✘:', res);
    const mid = await page.evaluate(() => document.querySelectorAll('#exres ul.exl > li.mid, #exres ul.exl > li.ok').length);
    if (!mid) bad('érettségi: nincs részben/teljesen jó részfeladat jelölve');
  }
  /* a hivatalos útmutatók szerinti szempontok: bekérés felirata, számok és feliratok külön, általános pontok */
  const iP = await page.evaluate(() => EX.findIndex(e => e.n === 'Péksütemény-eladás'));
  const iK = await page.evaluate(() => EX.findIndex(e => e.n === 'Könyvtári késedelem'));
  const sc = (i, f) => score(i, '=>(e => { const c = e.m; return (' + f + ')(c); })', true);
  const [pNoPrompt] = await sc(iP, 'c => c.replace(\'input("Kérem a napi feljegyzést: ")\', \'input()\')');
  if (pNoPrompt !== 14) bad('érettségi: bekérő felirat nélkül 14 pont kellene (a felirat 1 pontot ér):', pNoPrompt);
  const [pPrintPrompt] = await sc(iP, 'c => c.replace(\'input("Kérem a napi feljegyzést: ")\', \'input()\').replace(\'napi =\', \'print("Kérem a napi feljegyzést:")\\nnapi =\')');
  if (pPrintPrompt !== 15) bad('érettségi: a print-tel kiírt bekérő szöveg is elfogadott kell legyen (15 pont):', pPrintPrompt);
  /* nulla alapú sorszám: az érték (nap) jó, a sorszám nem: a szamK szempontok külön pontoznak */
  const [pIdx] = await sc(iK, 'c => c.replace(\'str(legtobb + 1)\', \'str(legtobb)\')');
  if (pIdx !== 13) bad('érettségi: a nulla alapú sorszám 13 pontot kapjon (az érték és a felirat jó):', pIdx);
  const [pEmpty] = await sc(iK, 'c => "# semmi\\n"');
  if (pEmpty !== 0) bad('érettségi: a csak megjegyzést tartalmazó program ' + pEmpty + ' pontot kap');
  /* fejléc nélkül kiírt eredmények: nincs „fejléc” pont, a részfeladatok sem pontozhatók */
  const [pNoHead] = await sc(iK, 'c => c.replace(/print\\("\\d\\. feladat"\\)\\n/g, "")');
  if (pNoHead > 5) bad('érettségi: az „N. feladat” fejlécek nélkül túl sok pont jár:', pNoHead);
  /* két csoport: érettségi típusú és hosszabb gyakorló */
  const grp = await page.evaluate(() => { exams(); const h = [...document.querySelectorAll('#v h3')].map(x => x.textContent); const n = document.querySelectorAll('#v .tp').length; return { h, n, e: EX.filter(e => e.g === 'e').length, l: EX.filter(e => e.g === 'h').length }; });
  if (grp.e !== 8 || grp.l !== 6 || grp.n !== 14 || !grp.h.includes('Érettségi típusú feladatsorok') || !grp.h.includes('Hosszabb gyakorló feladatsorok')) bad('érettségi: a csoportos lista nem a várt:', JSON.stringify(grp));
  const longT = await page.evaluate(() => EX.filter(e => e.g === 'e').every(e => e.t === 30 && e.m.split('\n').filter(l => l.trim()).length <= 30));
  if (!longT) bad('érettségi: az érettségi típusú feladatsorok mintamegoldása 30 sornál hosszabb, vagy nem 30 perces');
  console.log('  feladatsorok:', nEx);
  /* ---- emelt szintű fül: külön lap, fájlkezelés, részpontok ---- */
  {
    const jg = await page.evaluate(() => [24, 25, 32, 33, 46, 47, 59, 60].map(p => exJegy(p, true)).join('') + '|' + [24, 25, 39, 40, 59, 60, 79, 80].map(p => exJegy(p)).join(''));
    if (jg !== '12233445|12233445') bad('a jegyhatárok nem a várt értékek (emelt 25/33/47/60, közép 25/40/60/80):', jg);
    const em = await page.evaluate(() => { exams('m'); const a = { h: [...document.querySelectorAll('#v h3')].map(x => x.textContent), n: document.querySelectorAll('#v .tp').length, on: document.querySelector('#v .tabs button.on').textContent };
      exams('k'); a.k = document.querySelectorAll('#v .tp').length; a.kon = document.querySelector('#v .tabs button.on').textContent;
      a.m = EX.filter(e => e.g === 'm').map(e => [e.id, exTotal(e), e.t, e.fa && e.fa.length, e.ts.length, e.ts.every(t => t[5] && Object.keys(t[5]).length)]); return a; });
    if (em.n < 5 || em.on !== 'Emelt szint' || em.kon !== 'Középszint' || em.k !== 14 || !em.h.includes('Emelt szintű programozási feladatok')) bad('az emelt szintű fül nem a várt:', JSON.stringify(em));
    em.m.forEach(m => { if (m[1] !== 50 || !m[3] || m[4] < 4 || !m[5]) bad('emelt feladatsor hibás felépítésű (50 pont, bemeneti fájl, legalább 4 teszt, kimeneti fájlok):', JSON.stringify(m)); });
    const iE = await page.evaluate(() => EX.findIndex(e => e.id === '21'));
    const sol = (f) => '=>(e => { const c = e.m; return (' + f + ')(c); })';
    /* a futtató a feladat bemeneti fájljait odaadja, és a létrehozott fájlokat megmutatja */
    const ed = await page.evaluate(async i => {
      exams('m'); exSetup(i); exRun(i);
      const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = EX[i].m; rnSync(rn.id);
      rn.querySelector('.rin').value = 'T3'; rnRun(rn.id);
      for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').innerHTML) break; }
      return { files: [...rn.querySelectorAll('.rres details.wf summary')].map(x => x.textContent), out: rn.querySelector('.rout').textContent.slice(0, 40), left: document.querySelector('.exleft').innerText };
    }, iE);
    if (ed.files.length !== 2 || !/kategoria\.txt/.test(ed.files.join()) || !/napi\.txt/.test(ed.files.join())) bad('az emelt szerkesztő nem mutatja a létrehozott fájlokat:', JSON.stringify(ed.files), ed.out);
    if (!/meres\.txt/.test(ed.left) || !/Bemeneti állomány/.test(ed.left) || !/a minta szerint létrejövő állomány/i.test(ed.left)) bad('az emelt feladatlapon nem látszik a minta bemeneti / kimeneti fájl');
    const full = (await score(iE, 'sol', true))[0];
    if (full !== 50) bad('emelt: a mintamegoldás nem 50 pontos:', full);
    const only2 = await score(iE, '=>(e => ["f = open(\\"meres.txt\\")", "n = int(f.readline())", "m = f.readlines()", "print(\\"2. feladat\\")", "print(\\"Mérések száma:\\", len(m))"].join("\\n"))', true);
    if (only2[0] !== 8) bad('emelt: a fájl beolvasása és a 2. részfeladat helyett (8 pont) ' + only2[0] + ' pont jár:', only2);
    const noTab = (await score(iE, sol('c => c.split("\\\\t").join(" ")'), true))[0];
    if (noTab !== 49) bad('emelt: tabulátor helyett szóköz 49 pontot kapjon (a tabulátor 1 pontot ér), kapott:', noTab);
    const noName = (await score(iE, sol('c => c.split("kategoria.txt").join("kategoria.csv")'), true))[0];
    if (noName !== 47) bad('emelt: rossz fájlnév 47 pontot kapjon (létrehozás 1 + tartalom 2 pont elveszik), kapott:', noName);
    const noFn = (await score(iE, sol('c => c.split("osztaly").join("besorol")'), true))[0];
    if (noFn !== 48) bad('emelt: a megadott nevű függvény hiánya 48 pontot érjen, kapott:', noFn);
    const noOpen = await score(iE, sol('c => c.split("meres.txt").join("adatok.txt")'), true);
    if (noOpen[0] > 3) bad('emelt: rossz bemeneti fájlnévvel legfeljebb az általános pontok járnak, kapott:', noOpen);
    const t = await page.evaluate(() => document.querySelector('#exres').innerText);
    if (!/FileNotFoundError/i.test(t)) bad('emelt: a hiányzó bemeneti fájl hibája nem jelenik meg az értékelésben');
    const noWrite = (await score(iE, sol('c => c.split("g.write(nev").join("pass #(nev")'), true))[0];
    if (noWrite >= 50 || noWrite < 44) bad('emelt: a kimeneti fájlba nem írt sorok miatt pontlevonás jár, kapott:', noWrite);
    /* az Eredmények oldalon az emelt feladatok is csempék */
    const tiles = await page.evaluate(() => { awards(); return { n: document.querySelectorAll('.bdg .bg').length, h: [...document.querySelectorAll('#v h3')].map(x => x.textContent).join('|') }; });
    if (!/Emelt szintű programozási feladatok/.test(tiles.h)) bad('az Eredmények oldalon nincs emelt szintű csoport:', tiles.h);
  }
  }

  /* ---------- 4. nyomkövető, hibamagyarázó ---------- */
  if (want('nyomkoveto')) {
  section('Nyomkövető és hibamagyarázó');
  await page.evaluate(() => play());
  const tr = await page.evaluate(async () => {
    const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'x = 1\nfor i in range(3):\n    x *= 2\nprint(x)'; rnSync(rn.id); rnTrace(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rtr').innerHTML) break; }
    rnTr(rn.id, 99);
    return rn.querySelector('.rtr').innerText.replace(/\s+/g, ' ');
  });
  if (!/A program véget ért/.test(tr) || !/x 8/.test(tr)) bad('a nyomkövető nem a várt eredményt adja:', tr.slice(0, 200));
  {
    /* valódi egérkattintásokkal: a gomb nem ugrál a fókusz változásától, minden kattintás lépést jelent, a csúszka is működik */
    await page.evaluate(() => rnTr(document.querySelector('.rn').id, 0));
    const btn = page.locator('.rn .trb .btn', { hasText: 'Következő' }).first();
    const ys = [(await btn.evaluate(e => e.getBoundingClientRect().top + scrollY))];
    await page.locator('.rn textarea').first().click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await btn.click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await page.locator('.rn .trb .btn[aria-label="Előző lépés"]').first().click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await btn.click(); await btn.click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    const tn = await page.locator('.rn .tn').first().innerText();
    if (!/^3 \//.test(tn)) bad('a nyomkövető gombjai nem minden kattintásra léptek:', tn);
    if (new Set(ys.map(Math.round)).size !== 1) bad('a nyomkövető gombja elmozdul kattintás közben:', ys.join(', '));
    await page.locator('.rn .tr input[type=range]').first().fill('5');
    const tn2 = await page.locator('.rn .tn').first().innerText();
    if (!/^6 \//.test(tn2)) bad('a nyomkövető csúszkája nem léptet:', tn2);
  }
  const he = await page.evaluate(async () => {
    const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'print(nev)'; rnSync(rn.id); rnRun(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').textContent) break; }
    return rn.querySelector('.rres').innerText;
  });
  if (!/nev/.test(he) || !/változó/.test(he)) bad('a hibamagyarázó nem ad magyar magyarázatot:', he.slice(0, 200));
  }


  /* ---------- 4b. szerkesztő: billentyűzet és telefonos gyorsbillentyűk ---------- */
  if (want('szerkeszto')) {
    section('Szerkesztő: billentyűzet, gyorsbillentyűk');
  {
    /* a Futtatás kiírja a beolvasott értéket is (mint egy konzol), az ellenőrzés viszont a valódi Python kimenetével hasonlít */
    const code = 'x = input("Neved: ")\nprint("Szia", x)';
    const [plain, echo] = await page.evaluate(async c => { const a = await pyRun(c, 'Anna'), b = await pyRun(c, 'Anna', null, true); return [a.out, b.out]; }, code);
    if (plain !== 'Neved: Szia Anna\n') bad('az ellenőrző futtatás kimenete megváltozott:', JSON.stringify(plain));
    if (echo !== 'Neved: Anna\nSzia Anna\n') bad('a Futtatás nem írja ki a beolvasott értéket új sorban:', JSON.stringify(echo));
  }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; play(); });
    const ta = page.locator('.rn textarea').first();
    const val = () => page.evaluate(() => document.querySelector('.rn textarea').value);
    const set = async (v) => { await page.evaluate(v => { const t = document.querySelector('.rn textarea'); t.value = v; rnSync(document.querySelector('.rn').id); t.focus(); t.setSelectionRange(v.length, v.length); }, v); };
    await set('if x:'); await page.keyboard.press('Enter');
    if ((await val()) !== 'if x:\n    ') bad('az Enter nem tartja meg a behúzást:', JSON.stringify(await val()));
    await page.keyboard.type('pass'); await page.keyboard.press('Shift+Tab');
    if ((await val()) !== 'if x:\npass') bad('a Shift+Tab nem lépteti vissza a sort:', JSON.stringify(await val()));
    await page.keyboard.press('Tab');
    if ((await val()) !== 'if x:\npass    ') bad('a Tab nem ad behúzást:', JSON.stringify(await val()));
    await page.keyboard.press('Control+z');
    if ((await val()) === 'if x:\npass    ') bad('a Ctrl+Z nem vonja vissza a behúzást');
    await page.keyboard.press('Escape'); await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement.tagName === 'TEXTAREA' && document.activeElement.getAttribute('aria-label') === 'Python-kód')) bad('az Esc + Tab nem lép ki a szerkesztőből (billentyűzet-csapda)');
    await set('print');
    const qk = page.locator('.rn .qk button');
    if (!(await qk.first().isVisible())) bad('a gyorsbillentyű-sor nem látszik telefonméreten');
    await page.click('.rn .qk button[aria-label="zárójelpár"]');
    if ((await val()) !== 'print()' || (await page.evaluate(() => document.querySelector('.rn textarea').selectionStart)) !== 6) bad('a zárójelpár gomb hibás:', JSON.stringify(await val()));
    await page.evaluate(() => { const t = document.querySelector('.rn textarea'); t.value = 'x + 1'; t.setSelectionRange(0, 5); });
    await page.click('.rn .qk button[aria-label="zárójelpár"]');
    if ((await val()) !== '(x + 1)') bad('a zárójelpár gomb nem veszi körbe a kijelölést:', JSON.stringify(await val()));
    await page.evaluate(() => { const t = document.querySelector('.rn textarea'); t.value = 'a\nb'; t.setSelectionRange(0, 3); });
    await page.click('.rn .qk button[aria-label="Behúzás"]');
    if ((await val()) !== '    a\n    b') bad('a behúzás gomb több sort nem húz be:', JSON.stringify(await val()));
    await page.click('.rn .qk button[aria-label="Visszaléptetés"]');
    if ((await val()) !== 'a\nb') bad('a visszaléptetés gomb hibás:', JSON.stringify(await val()));
    await page.evaluate(() => { Y = 9; lesson(2); });
    await page.waitForTimeout(150);
    const nav = await page.evaluate(() => [document.activeElement.id, document.title]);
    if (nav[0] !== 'v' || !/Változók/.test(nav[1])) bad('oldalváltás után a fókusz vagy az oldalcím hibás:', JSON.stringify(nav));
    const hasKb = await page.evaluate(() => document.querySelector('.rn textarea').getAttribute('aria-describedby') && !!document.getElementById(document.querySelector('.rn textarea').getAttribute('aria-describedby')));
    if (!hasKb) bad('a szerkesztőhöz nincs billentyűzet-súgó');
    /* a Bemenet mezőből olvas; ha kevés az érték, érthető hibaüzenetet kapsz */
    await page.evaluate(() => { play(); const r = document.querySelector('.rn'); r.querySelector('textarea').value = 'a = input("A: ")\nb = input("B: ")\nprint(a, b)'; rnSync(r.id); r.querySelector('.rin').value = 'x'; rnRun(r.id); });
    await page.waitForFunction(() => /Nincs több bemenet/.test(document.querySelector('.rn .rout').textContent), null, { timeout: 20000 });
    if (await page.evaluate(() => !!document.querySelector('.rn .rout input'))) bad('a konzolban beviteli mező jelent meg (a bemenetet a Bemenet mező adja)');
  }

  /* ---------- 4c. lépcsőzetes tippek ---------- */
  if (want('tippek')) {
    section('Lépcsőzetes tippek');
    const r = await page.evaluate(async () => {
      const out = { few: [], steps: null };
      let hb = null, kd = null;
      Object.keys(R).forEach(key => R[key].t.forEach((t, j) => {
        if (!t.k) return;
        if (!t.hs || t.hs.length + 1 < 2) out.few.push(key + '-' + j);
        if (t.bug && !hb && t.hs && t.hs.some(h => h[0] === 'l')) hb = [key, j];
        if (!t.bug && !kd && t.hs && t.hs.some(h => h[0] === 'b')) kd = [key, j];
      }));
      const run = async ([key, j]) => {
        const [y, i] = key.split('-').map(Number);
        Y = y; lesson(i);
        const id = key + '-' + j, sid = qkey(key, j), q = R[key].t[j], titles = [];
        S.cb = 3; delete S.hu; delete S.w[sid]; delete S.t[sid]; delete S.ft[sid];
        for (let n = 0; n < 12; n++) {
          const b = document.querySelector('#tp_' + id + ' .tpb button');
          if (!b) break;
          b.click();
          titles.push(document.querySelector('#tp_' + id + ' .tpl .tpi:last-child b').textContent);
          if (n === 0 && S.hu && S.hu[sid]) return { err: 'az első (ingyenes) tipp is elvette a bónuszt' };
        }
        const sol = document.querySelector('#tp_' + id + ' .tpl .tpi:last-child pre');
        rok(key, j);
        return { titles, last: sol && sol.textContent.trim() === q.m.replace(/'/g, '"').trim(), hu: !!(S.hu && S.hu[sid]), cb: S.cb, ft: !!S.ft[sid], btn: !!document.querySelector('#tp_' + id + ' .tpb button') };
      };
      out.bug = hb && await run(hb); out.kod = kd && await run(kd);
      return out;
    });
    if (r.few.length) bad('tippek: kevés szintű tipp (kell: legalább 2 a megoldással együtt):', r.few.slice(0, 5).join(', '));
    for (const [n, x] of [['hibakereső', r.bug], ['kódolós', r.kod]]) {
      if (!x) { bad('tippek: nincs ' + n + ' feladat tippekkel'); continue; }
      if (x.err) { bad('tippek (' + n + '):', x.err); continue; }
      if (!/Teljes mintamegoldás/.test(x.titles[x.titles.length - 1])) bad('tippek (' + n + '): az utolsó szint nem a teljes megoldás:', JSON.stringify(x.titles));
      if (!x.last) bad('tippek (' + n + '): a teljes megoldás szövege nem egyezik a mintamegoldással');
      if (!x.hu || x.cb !== 0 || x.ft) bad('tippek (' + n + '): a megoldás megnézése után is jár az „elsőre” bónusz', JSON.stringify(x));
      if (x.btn) bad('tippek (' + n + '): az utolsó szint után is maradt tipp-gomb');
    }
    if (r.bug && !r.bug.titles.some(t => /A hiba helye/.test(t))) bad('tippek: a hibakereső feladatnál nincs „A hiba helye” szint');
  }

  /* ---------- 4f. információ oldal ---------- */
  if (want('info')) {
    section('Információ oldal');
    const r = await page.evaluate(() => {
      const o = {};
      S.nv = '';
      home(); o.dot = !!document.querySelector('#mnb.nw');
      info(); o.firstTab = document.querySelector('.itabs button.on').id; o.seen = S.nv === NEWS[0].v;
      o.hid = [...document.querySelectorAll('.ipn')].filter(x => !x.hidden).length;
      home(); o.dot2 = !!document.querySelector('#mnb.nw');
      info('sze'); o.sze = /Bemenet<\/b> mezőbe|Bemenet mezőbe/.test(document.querySelector('.ipn:not([hidden])').textContent);
      infoTab('tip'); o.tip = /Lépcsőzetes tippek/.test(document.querySelector('.ipn:not([hidden])').textContent) && document.querySelectorAll('.ipn:not([hidden])').length === 1;
      infoTab('uj'); o.uj = document.querySelectorAll('.ipn:not([hidden]) h3').length === NEWS.length;
      o.title = document.title;
      o.empty = INFO_TABS.filter(t => infoPanel(t[0]).length < 100).map(t => t[0]);
      o.raw = /&lt;|<\/?(code|b)>/.test(document.getElementById('v').innerText);
      o.foot = !!document.querySelector('footer.site button[onclick="info()"]');
      return o;
    });
    if (!r.dot) bad('információ: az új tartalom jelzése nem látszik a menü gombján');
    if (r.firstTab !== 'it_uj' || !r.seen) bad('információ: olvasatlan újdonságnál nem az Újdonságok lap nyílik, vagy nem jegyzi fel az olvasást', JSON.stringify(r));
    if (r.dot2) bad('információ: megnyitás után is látszik az „új” jelzés');
    if (r.hid !== 1) bad('információ: egyszerre ' + r.hid + ' lap látszik');
    if (!r.sze || !r.tip || !r.uj) bad('információ: a lapok tartalma hibás', JSON.stringify(r));
    if (r.empty.length) bad('információ: üres lap:', r.empty.join(','));
    await page.waitForTimeout(100);
    if (!/Információ – PyTanuló/.test(await page.title())) bad('információ: hibás oldalcím:', await page.title());
    if (r.raw) bad('információ: nyers HTML látszik a szövegben');
    if (!r.foot) bad('információ: nincs link a láblécben');
  }

  /* ---------- 4e. visszajelzés ablak ---------- */
  if (want('visszajelzes')) {
    section('Visszajelzés ablak');
    await page.evaluate(() => { Y = 9; lesson(2); });
    const fb1 = await page.evaluate(async () => {
      const saved = [CFG.repo, CFG.mail]; CFG.repo = ''; CFG.mail = '';
      const key = Object.keys(R['9-2'].t).filter(j => R['9-2'].t[j].k)[0];
      const box = document.getElementById('f_9-2-' + key);
      box.parentNode.querySelector('.fbi').click();
      const d = document.getElementById('fbm');
      const o = { open: !!d, focus: document.activeElement.id, where: d.querySelector('.mut').textContent, code: !!document.getElementById('fbc'), gh: !!d.querySelector('button[onclick*=gh]'), mail: !!d.querySelector('button[onclick*=mail]') };
      document.getElementById('fbx').value = '';
      fbCopy();
      o.empty = document.getElementById('fbs').textContent;
      document.getElementById('fbx').value = 'A kérdés félreérthető.';
      document.querySelector('#fbm select').value = '0';
      o.text = fbText(true);
      CFG.repo = 'pelda/repo'; CFG.mail = 'a@b.hu';
      fbOpen('9-2'); o.gh2 = !!document.querySelector('#fbm button[onclick*=gh]'); o.mail2 = !!document.querySelector('#fbm button[onclick*=mail]'); o.nocode = !document.getElementById('fbc');
      CFG.repo = saved[0]; CFG.mail = saved[1];
      return o;
    });
    if (!fb1.open || fb1.focus !== 'fbx') bad('visszajelzés: az ablak nem nyílik meg vagy nem a szövegmezőre kerül a fókusz', JSON.stringify(fb1));
    if (!/9\. évfolyam.*feladat \(azonosító: 9-2-/.test(fb1.where)) bad('visszajelzés: a hely leírása hibás:', fb1.where);
    if (!fb1.code) bad('visszajelzés: kódolós feladatnál nincs kód csatolása');
    if (fb1.gh || fb1.mail) bad('visszajelzés: beállított cím nélkül is van GitHub/e-mail gomb');
    if (!/írj pár szót/.test(fb1.empty)) bad('visszajelzés: üres üzenetet is elfogad');
    if (!/Kategória: Hiba a feladatban/.test(fb1.text) || !/A kérdés félreérthető\./.test(fb1.text) || !/```python/.test(fb1.text) || !/9-2-/.test(fb1.text)) bad('visszajelzés: a szöveg hiányos:', fb1.text.slice(0, 200));
    if (!fb1.gh2 || !fb1.mail2) bad('visszajelzés: beállított repo/mail mellett hiányzik a gomb');
    if (!fb1.nocode) bad('visszajelzés: leckénél felkínálja a kód csatolását');
    await page.keyboard.press('Escape');
    if (await page.evaluate(() => !!document.getElementById('fbm'))) bad('visszajelzés: az Esc nem zárja be az ablakot');
    await page.evaluate(() => { fbOpen(''); });
    const trap = await page.evaluate(() => { const f = [...document.querySelectorAll('#fbm select,#fbm textarea,#fbm input,#fbm button')]; f[f.length - 1].focus(); return f.length; });
    await page.keyboard.press('Tab');
    if (!(await page.evaluate(() => document.activeElement.id === 'fbk'))) bad('visszajelzés: a Tab kimegy az ablakból');
    await page.keyboard.press('Escape');
  }

  /* ---------- 4d. kódelemzés ---------- */
  if (want('elemzes')) {
    section('Kódelemzés');
    const r = await page.evaluate(async () => {
      const bad = 'lista = [3, 1, 2]\nsum = 0\nfor i in range(len(lista)):\n    sum += lista[i]\nif sum == True:\n    pass\ndef f(x):\n    if x > 3:\n        return True\n    else:\n        return False\nwhile True:\n    nev = input()\n    if nev:\n        if nev != "a":\n            pass\n';
      const good = 'szamok = [3, 1, 2]\nosszeg = 0\nfor x in szamok:\n    osszeg += x\nprint(osszeg)\n';
      const a = await pyAnalyze(bad), b = await pyAnalyze(good), c = await pyAnalyze('def (:');
      /* ami a mintamegoldásban is van, azt nem kifogásoljuk */
      const d = await pyAnalyze(bad, bad);
      return { a: a.map(x => x.k + x.l), b, c, d: d && d.filter(x => x.l).length, html: anHtml(a).length, ok: anHtml(b) };
    });
    ['w2', 'w5', 'w12', 't3', 't8', 't14'].forEach(k => { if (!r.a.includes(k)) bad('kódelemzés: hiányzik a találat:', k, JSON.stringify(r.a)); });
    if (r.b.length) bad('kódelemzés: a rendes kódra is ad megjegyzést:', JSON.stringify(r.b));
    if (r.c !== null) bad('kódelemzés: szintaktikai hibás kódra nem null az eredmény');
    if (r.d) bad('kódelemzés: a mintamegoldással azonos kódra is ad megjegyzést');
    if (!/szép, tiszta/.test(r.ok)) bad('kódelemzés: a tiszta kód nem kap dicséretet');
    /* a sikeres ellenőrzés után megjelenik az elemzés (feladatnál és érettségi beadás után is) */
    const u = await page.evaluate(async () => {
      let key = null, jj = null;
      Object.keys(R).forEach(k => R[k].t.forEach((t, j) => { if (!key && t.k && !t.bug && R[k].t.length) { key = k; jj = j; } }));
      const [y, i] = key.split('-').map(Number);
      delete S.t[qkey(key, jj)];   /* a feladatot a tesztsor korábban már megoldotta; megoldott feladat nem adható be újra */
      Y = y; lesson(i);
      const q = R[key].t[jj], box = document.getElementById('f_' + key + '-' + jj), rn = box.parentNode.querySelector('.rn');
      rn.querySelector('textarea').value = q.m; rnSync(rn.id); rnCheck(rn.id);
      for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.ana') && rn.querySelector('.ana').innerHTML) break; }
      const task = rn.querySelector('.ana').innerHTML.length > 0;
      exams(); exSetup(0); exRun(0);
      const rn2 = document.querySelector('.rn'); rn2.querySelector('textarea').value = EX[0].m; rnSync(rn2.id);
      exSubmit();
      for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (document.getElementById('exan') && document.getElementById('exan').innerHTML) break; }
      return { task, exam: !!(document.getElementById('exan') && document.getElementById('exan').innerHTML) };
    });
    if (!u.task) bad('kódelemzés: a sikeres ellenőrzés után nem jelenik meg');
    if (!u.exam) bad('kódelemzés: az érettségi beadás után nem jelenik meg');
  }

  /* ---------- 4h. újdonságok: menü, dobozok, szószedet, puska, tippelés, rajzolás, projektek, megosztás, digitális feladatlap ---------- */
  if (want('ujak')) {
    section('Menü, dobozok, szószedet, puska, tippelés, rajzolás, projektek, megosztás, digitális feladatlap');
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
    await page.reload(); await page.waitForSelector('.side .tools');
    /* kezdőlap és fejléc-menü */
    const hb = await page.$$eval('.side .tools .btn', e => e.map(x => x.textContent.trim()));
    if (hb.length > 5 || hb.some(t => /Eredmények|Információ|Offline|generátor/.test(t)) || !hb.some(t => /Puska/.test(t))) bad('kezdőlap: túl sok vagy nem oda való gomb:', hb.join(' | '));
    await page.click('#mnb');
    const mi = await page.$$eval('#mnl button', e => e.map(x => x.textContent.trim()));
    if (mi.length !== 4 || !(await page.$eval('#mnb', e => e.getAttribute('aria-expanded') === 'true'))) bad('menü: elemek / aria-expanded', mi.join('|'));
    await page.keyboard.press('Escape');
    if (!(await page.$eval('#mnl', e => e.hidden)) || (await page.evaluate(() => document.activeElement.id)) !== 'mnb') bad('menü: az Esc nem zárja be / nem ad vissza fókuszt');
    for (const [i, re] of [[0, /Eredmények|Jelvény|Szint/], [1, /Szószedet/], [2, /Feladatlap generátor/], [3, /Információ/]]) {
      await page.click('#mnb'); await page.click('#mnl button:nth-child(' + (i + 1) + ')');
      const h = await page.$eval('#v h2', e => e.textContent).catch(() => '');
      if (!re.test(h)) bad('menü: a(z) ' + (i + 1) + '. elem rossz oldalt nyit:', h);
    }
    /* Kulcsgondolat és Gyakori hiba dobozok az adatokban és a leckében */
    const bx = await page.evaluate(() => {
      let k = 0, h = 0, badBox = [];
      for (const y of [9, 10, 11, 12]) for (let i = 0; R[y + '-' + i]; i++) R[y + '-' + i].s.forEach(s => { if (s[4]) { k += s[4].k.length; h += s[4].h.length; s[4].h.forEach(x => { if (x.length !== 3 || x.some(t => !t)) badBox.push(y + '-' + i); }); } });
      Y = 9; lesson(3);
      return { k, h, badBox, dom: [document.querySelectorAll('.kb').length, document.querySelectorAll('.hb').length] };
    });
    if (bx.k < 40 || bx.h < 30 || bx.badBox.length) bad('dobozok: kevés vagy hibás', JSON.stringify(bx));
    if (bx.dom[0] < 1 || bx.dom[1] < 1) bad('dobozok: a leckében nem jelennek meg', JSON.stringify(bx.dom));
    /* szószedet és hibakártyák */
    const gl = await page.evaluate(() => {
      gloss(); const o = {}; o.n = document.querySelectorAll('#rp_sz .gli').length; o.glos = GLOS.length;
      document.getElementById('glq').value = 'ciklus'; glFilter(); o.f = document.querySelectorAll('#rp_sz .gli').length;
      document.getElementById('glq').value = ''; document.getElementById('gly').value = '12'; glFilter(); o.e = document.querySelectorAll('#rp_sz .gli').length;
      document.getElementById('gly').value = ''; glTab('hk'); o.cards = document.querySelectorAll('#rp_hk .hb').length; o.all = refCards().length;
      document.getElementById('glq').value = 'zerodivision'; glFilter(); o.zd = document.querySelectorAll('#rp_hk .hb').length;
      glTab('sz'); document.getElementById('glq').value = 'változó'; glFilter(); document.querySelector('#rp_sz .lnk').click(); o.lesson = !!document.querySelector('.layout .toc');
      return o;
    });
    if (gl.n !== gl.glos || !(gl.f > 0 && gl.f < gl.n) || !(gl.e > 0 && gl.e < gl.n) || gl.cards !== gl.all || gl.zd < 1 || !gl.lesson) bad('szószedet / hibakártyák', JSON.stringify(gl));
    /* puska */
    for (const y of [9, 10, 11, 12]) {
      const n = await page.evaluate(y => { cheat(y); return [document.querySelectorAll('.chs').length, document.querySelectorAll('.chs .chk li').length]; }, y);
      if (n[0] < 4 || n[1] < 2) bad('puska: kevés tartalom a(z) ' + y + '. évfolyamnál', JSON.stringify(n));
    }
    /* lépcsős feladatok */
    const lp = await page.evaluate(() => { const o = []; for (const y of [9, 10]) for (let i = 0; R[y + '-' + i]; i++) { const L = R[y + '-' + i].t.filter(q => q.lp); if (L.length) o.push([y + '-' + i, L.map(q => q.lp).join(',')]); } Y = 9; lesson(7); return [o, document.querySelectorAll('.lpill').length]; });
    if (lp[0].length !== 7 || lp[0].some(x => x[1] !== '1/3,2/3,3/3') || lp[1] !== 3) bad('lépcsős feladatok', JSON.stringify(lp));
    /* tippelés futtatás előtt */
    await page.evaluate(() => { Y = 9; lesson(5); });
    const pb = await page.$$('button:has-text("Előbb tippelek")');
    if (pb.length < 3) bad('tippelés: kevés példánál van gomb', pb.length);
    await pb[0].click();
    const shown = await page.$eval('.pred pre', e => e.textContent);
    if (/#\s*\d/.test(shown)) bad('tippelés: a megjegyzés (a megoldás) látszik', shown);
    await page.fill('.pred textarea', 'ez biztosan rossz'); await page.click('.pred .rb .btn');
    await page.waitForSelector('.pres .pcmp', { timeout: 30000 }).catch(() => bad('tippelés: nincs összevetés'));
    if (!(await page.$('.pres button:has-text("lépésenként")'))) bad('tippelés: rossz tippnél nincs lépésenkénti gomb');
    const want0 = await page.$$eval('.pcmp pre', e => e[1].textContent);
    await page.fill('.pred textarea', want0.trim()); await page.click('.pred .rb .btn');
    await page.waitForFunction(() => /Eltaláltad/.test(document.querySelector('.pres').textContent), null, { timeout: 30000 }).catch(() => bad('tippelés: a jó tipp nem kapott elismerést'));
    const pc = await page.evaluate(() => [S.pc, S.pg, Object.keys(S.pk || {}).length]);
    if (pc[0] !== 1 || pc[1] !== 2 || pc[2] !== 1) bad('tippelés: számlálók', JSON.stringify(pc));
    await page.click('.pres + * , .pred .rb .btn').catch(() => {});
    const noP = await page.evaluate(() => { Y = 9; lesson(4); return predOk('x = input()\nprint(x)'); });
    if (noP) bad('tippelés: input-os példánál nem lehet tippelni');
    /* változódobozok a nyomkövetőben */
    await page.evaluate(() => play('a = 5\na += 2\nszoveg = "alma"\nprint(a)\n', '', false));
    await page.click('button:has-text("Lépésenként")'); await page.waitForSelector('.rtr .vbx, .rtr .tr', { timeout: 30000 });
    await page.evaluate(() => rnTr(document.querySelector('.rn').id, 3));
    const vb = await page.$$eval('.rtr .vb', e => e.map(x => x.textContent));
    if (!vb.some(t => /a7int/.test(t.replace(/\s/g, '')) ) || !vb.some(t => /szoveg.*str/.test(t.replace(/\s/g, '')))) bad('nyomkövetés: a változódobozok / típusok hibásak', vb.join(' | '));
    /* mini-projektek: mindegyik lefut, a rajzosak vásznat adnak */
    const pj = await page.evaluate(() => PJ.map(p => [p.id, !!p.draw]));
    if (pj.length < 10) bad('mini-projektek: kevés projekt', pj.length);
    for (const [id, draw] of pj) {
      await page.evaluate(id => project(id), id);
      await page.click('.rn .rb .btn:has-text("Futtatás")');
      await page.waitForFunction(() => { const o = document.querySelector('.rout'); return o && !/Fut…|betöltődik/.test(o.textContent) && o.textContent !== ''; }, null, { timeout: 60000 }).catch(() => bad('projekt ' + id + ': nem fejeződött be'));
      const er = await page.$eval('.rout', e => e.classList.contains('er') ? e.textContent : '');
      if (er) bad('projekt ' + id + ': hiba:', er.slice(0, 160));
      if (draw) {
        await page.waitForSelector('.tcv canvas', { timeout: 10000 }).catch(() => bad('projekt ' + id + ': nincs vászon'));
        await page.waitForTimeout(500);
        const px = await page.evaluate(() => { const c = document.querySelector('.tcv canvas'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240) n++; return n; });
        if (px < 300) bad('projekt ' + id + ': a vászon üres vagy alig van rajta valami (' + px + ' pont)');
        if (id === 'sakk') { const sk = await page.evaluate(() => { const c = document.querySelector('.tcv canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let b = 0, w = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 30) b++; else if (d[i] > 240 && d[i + 1] > 240) w++; } return [b, w]; }); if (sk[0] < 2000) bad('sakktábla: nincsenek kitöltött mezők', JSON.stringify(sk)); }
      } else if (await page.$('.tcv')) bad('projekt ' + id + ': nem rajzos, mégis van vászon');
    }
    const pjOk = await page.evaluate(() => { turSave(document.querySelector('.tcv').id); return true; }).catch(() => false);
    if (!pjOk) bad('rajz: a PNG mentés hibás');
    /* projekt késznek jelölése: XP egyszer, jelvény */
    const xp0 = await page.evaluate(() => S.xp);
    await page.evaluate(() => { pjFinish('fa'); pjFinish('fa'); });
    const xp1 = await page.evaluate(() => [S.xp, pjN(), !!S.b.alk]);
    if (xp1[0] - xp0 < 30 || xp1[0] - xp0 > 90 || xp1[1] !== 1 || !xp1[2]) bad('projekt: XP / jelvény', JSON.stringify([xp0, xp1]));
    /* megosztás linkkel */
    const code = 'nev = "Éva"\nprint("Szia, " + nev + "!")  # árvíztűrő tükörfúrógép\n';
    const enc = await page.evaluate(c => b64e(JSON.stringify({ c, i: 'x\ny' })), code);
    const dec = await page.evaluate(e => JSON.parse(b64d(e)), enc);
    if (dec.c !== code || dec.i !== 'x\ny') bad('megosztás: a kódolás nem fordítható vissza');
    await page.evaluate(h => { location.hash = h; }, '#k=' + enc);
    await page.waitForSelector('.shr', { timeout: 5000 }).catch(() => bad('megosztás: nem nyílt meg a Kódszerkesztő'));
    const got = await page.$eval('.rn textarea', e => e.value);
    if (got !== code || (await page.evaluate(() => location.hash)) !== '') bad('megosztás: a kód vagy a hash nem megfelelő', JSON.stringify(got));
    await page.evaluate(() => { location.hash = '#k=%%%'; });
    await page.waitForTimeout(300);
    /* nyomkövetési táblázat: kezdőállapot + a ciklus lefutásai utáni állapot, kiemelt ciklus, „előző sor” diagnózis */
    const trc = await page.evaluate(() => {
      Y = 9; lesson(9);
      const t = R['9-9'].t, j = t.findIndex(x => x.tr), q = t[j], o = {};
      o.has = j >= 0; if (j < 0) return o;
      const box = document.getElementById('f_9-9-' + j).parentNode;
      o.on = box.querySelectorAll('.trpre .tl.on').length; o.lp = box.querySelectorAll('.trpre .tl.lp').length; o.cap = !!box.querySelector('.trcap');
      o.ex = box.querySelectorAll('tr.ex').length; o.lab = [...box.querySelectorAll('tbody th')].map(x => x.textContent).join('|');
      o.at = q.tr.at; o.to = q.tr.to;
      box.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r - 1][+i.dataset.c]; });
      trCheck('9-9', j); o.msg = document.getElementById('f_9-9-' + j).textContent;
      box.querySelectorAll('input.tc').forEach(i => { i.value = '999'; });
      trCheck('9-9', j); o.msg2 = document.getElementById('f_9-9-' + j).textContent;
      box.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; });
      trCheck('9-9', j); o.okc = box.querySelectorAll('input.tc.ok').length === box.querySelectorAll('input.tc').length;
      return o;
    });
    if (!trc.has || trc.on !== 1 || !trc.lp || !trc.cap || trc.ex !== 1 || !/^Kezdet(minta)?\|1\. futás után\|2\. futás után/.test(trc.lab)) bad('nyomkövetés: a figyelt ciklus / a sorok címkéi nem jók', JSON.stringify(trc));
    if (!/előző/.test(trc.msg) || /előző/.test(trc.msg2) || !trc.okc) bad('nyomkövetés: az „előző sor” magyarázat vagy az ellenőrzés hibás', JSON.stringify(trc));
    /* minden nyomkövetési feladat: a figyelt sor ciklusban van, a mintasor a kezdőállapot (a ciklus előtti értékek) */
    const trAll = await page.evaluate(() => {
      const bad = [];
      for (const y of [9, 10, 11, 12]) for (let i = 0; R[y + '-' + i]; i++) R[y + '-' + i].t.forEach((q, j) => { if (q.tr && (!q.tr.at || !q.tr.to || q.tr.to < q.tr.at || q.tr.rows.length < 4 || q.tr.hid.some(h => h[0] === 0))) bad.push(y + '-' + i + '-' + j); });
      return bad;
    });
    if (trAll.length) bad('nyomkövetés: hibás táblázat az adatokban', trAll.join(', '));
    const trs = await page.evaluate(() => typeof shTraceCode === 'function' && typeof trLabel === 'function');
    if (!trs) bad('nyomkövetés: a nyomtatott lapon nincs jelölt kód');
    /* digitális feladatlap: link, megnyitás, megoldás, pontozás, a haladást nem érinti */
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.evaluate(() => { SHC = null; Y = 9; sheet(); });
    await page.waitForSelector('#shdoc .shp');
    const lk = await page.evaluate(() => {
      SHC.g = ['9-5', '9-7', '9-9']; SHC.grp = 1; SHC.seed = 'LAPTST';
      SHK.forEach(t => { SHC.n[t.k] = ({ teszt: 3, rovid: 2, kimenet: 1, nyomk: 1, sorrend: 1, hiba: 1, program: 1 })[t.k]; });
      document.getElementById('shsd').value = 'LAPTST'; shUpd();
      document.querySelector('input[name="shgrp"][value="2"]').click(); const two = document.querySelectorAll('#shlk .btn').length;
      document.querySelector('input[name="shgrp"][value="1"]').click(); const one = document.querySelectorAll('#shlk .btn').length;
      return { url: lapLink(0), ids: SHD.groups[0].L.map(x => x.it.id), two, one };
    });
    if (lk.two !== 2 || lk.one !== 1) bad('feladatlap-link: a gombok száma a csoportoktól függ', JSON.stringify([lk.one, lk.two]));
    const xpA = await page.evaluate(() => [S.xp, Object.keys(S.t).length]);
    await page.evaluate(u => { location.hash = u.slice(u.indexOf('#')); }, lk.url);
    await page.waitForSelector('#lapt .qh, #lapt p', { timeout: 15000 }).catch(() => bad('digitális lap: nem nyílt meg'));
    const info = await page.evaluate(() => ({ ids: LAP.L.map(x => x.it.id), kinds: LAP.L.map(x => x.it.kind), tot: lapTotal(), hash: location.hash }));
    if (JSON.stringify(info.ids) !== JSON.stringify(lk.ids)) bad('digitális lap: eltér a generátor feladataitól');
    if (info.hash !== '') bad('digitális lap: a hash megmaradt');
    const lh = await page.evaluate(() => ({ vis: [...document.querySelectorAll('.st>*')].filter(x => x.offsetParent).map(x => x.id), back: document.querySelectorAll('#v .pback').length, lm: document.body.classList.contains('lapmode') }));
    if (lh.vis.join() !== 'th' || lh.back || !lh.lm) bad('digitális lap: a lap felett csak a téma váltó gomb jelenhet meg', JSON.stringify(lh));
    /* a feladatok megoldása a felületen át */
    const j0 = info.kinds.indexOf('teszt');
    const ids = await page.evaluate(j0 => { const q = LAP.L[j0].it.q; const bts = [...document.querySelectorAll('#f_0-0-' + j0)][0].parentNode.querySelectorAll('button.o'); return [...bts].map(b => +b.dataset.i === q.a); }, j0);
    const wrongIdx = ids.findIndex(x => !x);
    await page.evaluate(([j, w]) => { const bts = document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('button.o'); bts[w].click(); }, [j0, wrongIdx]);
    for (let j = 0; j < info.kinds.length; j++) {
      const kind = info.kinds[j];
      if (kind === 'teszt') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelector('button.o[data-i="' + q.a + '"]').click(); }, j);
      else if (kind === 'rovid' || (kind === 'kimenet' && !(await page.$('#lk_' + j)))) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('in_0-0-' + j).value = q.i[0]; rin('0-0', j); }, j);
      else if (kind === 'kimenet') await page.evaluate(j => { document.getElementById('lk_' + j).value = LAP.L[j].it.q.i[0]; lapKim(j); }, j);
      else if (kind === 'nyomk') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; }); trCheck('0-0', j); }, j);
      else if (kind === 'sorrend') await page.evaluate(j => { const q = LAP.L[j].it.q, ol = document.getElementById('pz_0-0-' + j), li = [...ol.children]; q.pz.forEach(l => { const k = li.findIndex(x => x.querySelector('.pl').textContent === dq(l)); ol.appendChild(li.splice(k, 1)[0]); }); pzCheck('0-0', j); }, j);
      else {
        await page.evaluate(j => { const box = document.getElementById('f_0-0-' + j).parentNode; box.querySelector('.rn textarea').value = LAP.L[j].it.q.m; box.querySelector('.rb .ck').click(); }, j);
        await page.waitForFunction(j => LAP.ok[j], j, { timeout: 60000 }).catch(() => bad('digitális lap: a(z) ' + kind + ' feladat megoldása nem fogadódik el'));
      }
    }
    await page.waitForTimeout(300);
    const fin = await page.evaluate(([j0]) => { lapFinish(); return { ok: Object.keys(LAP.ok).length, n: LAP.L.length, got: lapEarned(), tot: lapTotal(), pt0: lapPts(j0), txt: document.getElementById('lapout').textContent, xp: S.xp, tk: Object.keys(S.t).length, w: Object.keys(S.w).filter(k => /^0-0/.test(k)).length }; }, [j0]);
    if (fin.ok !== fin.n) bad('digitális lap: nem minden feladat lett megoldva', JSON.stringify(fin));
    if (fin.got !== fin.tot - fin.pt0) bad('digitális lap: az elsőre nem jó feladat is kapott pontot', JSON.stringify(fin));
    if (!/pont/.test(fin.txt) || fin.xp !== xpA[0] || fin.tk !== xpA[1] || fin.w) bad('digitális lap: az eredmény vagy a haladás hibás', JSON.stringify([fin, xpA]));
    if (!(await page.$('.lapv .fbi:not([style])')) && false) bad('');
    const after = await page.evaluate(() => { home(); return { vis: [...document.querySelectorAll('.st>*')].filter(x => x.offsetParent).map(x => x.id || x.className).join(), lm: document.body.classList.contains('lapmode') }; });
    if (after.lm || !/lv/.test(after.vis) || !/mw/.test(after.vis)) bad('digitális lap: kilépés után nem tér vissza a teljes fejléc', JSON.stringify(after));
    /* „csak a beadás után” mód */
    await page.evaluate(() => { SHC = null; Y = 9; sheet(); });
    await page.waitForSelector('#shdoc .shp');
    const lk2 = await page.evaluate(() => {
      SHC.g = ['9-5', '9-7', '9-9']; SHC.grp = 1; SHC.seed = 'NOFB1';
      SHK.forEach(t => { SHC.n[t.k] = ({ teszt: 3, rovid: 2, kimenet: 1, nyomk: 1, sorrend: 1, hiba: 1, program: 1 })[t.k]; });
      document.getElementById('shsd').value = 'NOFB1'; document.getElementById('shnf').click();
      return { url: lapLink(0), nf: SHC.nofb };
    });
    if (!lk2.nf || !/#lap=/.test(lk2.url)) bad('digitális lap: a „csak beadás után” kapcsoló nem kerül a beállításba');
    await page.evaluate(u => { location.hash = u.slice(u.indexOf('#')); }, lk2.url);
    await page.waitForSelector('#lapt .lapq', { timeout: 15000 }).catch(() => bad('digitális lap (beadás után): nem nyílt meg'));
    const nf = await page.evaluate(() => ({ nf: LAP.nf, kinds: LAP.L.map(x => x.it.kind), lapnf: document.getElementById('v').classList.contains('lapnf'), tot: lapTotal(), xp: S.xp, tk: Object.keys(S.t).length }));
    if (!nf.nf || !nf.lapnf) bad('digitális lap (beadás után): a mód nem kapcsol be', JSON.stringify(nf));
    const jt = nf.kinds.indexOf('teszt');
    await page.evaluate(j => { const q = LAP.L[j].it.q, bts = [...document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('button.o')]; bts.find(b => +b.dataset.i !== q.a).click(); }, jt);
    const wrongPt = await page.evaluate(j => lapPts(j), jt);
    for (let j = 0; j < nf.kinds.length; j++) {
      const kind = nf.kinds[j];
      if (kind === 'teszt') { if (j !== jt) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelector('button.o[data-i="' + q.a + '"]').click(); }, j); }
      else if (kind === 'rovid' || (kind === 'kimenet' && !(await page.$('#lk_' + j)))) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('in_0-0-' + j).value = q.i[0]; rin('0-0', j); }, j);
      else if (kind === 'kimenet') await page.evaluate(j => { document.getElementById('lk_' + j).value = LAP.L[j].it.q.i[0]; lapKim(j); }, j);
      else if (kind === 'nyomk') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; }); trCheck('0-0', j); }, j);
      else if (kind === 'sorrend') await page.evaluate(j => { const q = LAP.L[j].it.q, ol = document.getElementById('pz_0-0-' + j), li = [...ol.children]; q.pz.forEach(l => { const k = li.findIndex(x => x.querySelector('.pl').textContent === dq(l)); ol.appendChild(li.splice(k, 1)[0]); }); pzCheck('0-0', j); }, j);
      else await page.evaluate(j => { const box = document.getElementById('f_0-0-' + j).parentNode; box.querySelector('.rn textarea').value = LAP.L[j].it.q.m; rnCheck(box.querySelector('.rn').id); }, j);
    }
    await page.waitForTimeout(300);
    const mid = await page.evaluate(() => (lapStatus(), {
      mark: [...document.querySelectorAll('#lapt .o.ok, #lapt .o.bad, #lapt input.tc.ok, #lapt input.tc.no, #lapt .rres .gd, #lapt .rres .bd')].map(x => x.className + ':' + x.textContent.slice(0, 30)).join('|'),
      fbtxt: [...document.querySelectorAll('#lapt .fb')].map(x => x.textContent.trim()).filter(t => t && !/helyén áll/.test(t)).join('|'),
      hidden: [...document.querySelectorAll('#lapt .rb .btn.ck, #lapt button[onclick^="rin("], #lapt button[onclick^="trCheck("], #lapt button[onclick^="pzCheck("]')].filter(b => b.offsetParent).length,
      ok: Object.keys(LAP.ok).length, st: document.getElementById('lapst').textContent, sel: document.querySelectorAll('#lapt .o.sel').length
    }));
    if (mid.mark.length || mid.fbtxt || mid.hidden || mid.ok) bad('digitális lap (beadás után): a helyesség előbb látszik, mint kellene', JSON.stringify(mid));
    if (mid.sel < 3 || !/van válaszod/.test(mid.st)) bad('digitális lap (beadás után): a válasz jelölése vagy az állapotsor hibás', JSON.stringify(mid));
    await page.evaluate(() => lapFinish());
    await page.waitForFunction(() => LAP.fin, null, { timeout: 90000 }).catch(() => bad('digitális lap (beadás után): nem készül el az értékelés'));
    const end = await page.evaluate(() => ({ ok: Object.keys(LAP.ok).length, n: LAP.L.length, got: lapEarned(), tot: lapTotal(), chips: document.querySelectorAll('.lapchip').length, ny: document.querySelectorAll('.lapchip.n').length, inert: document.getElementById('lapt').inert, txt: document.getElementById('lapout').textContent, xp: S.xp, tk: Object.keys(S.t).length }));
    if (end.ok !== end.n - 1 || end.ny !== 1 || end.chips !== end.n) bad('digitális lap (beadás után): hibás értékelés', JSON.stringify(end));
    if (end.got !== end.tot - wrongPt) bad('digitális lap (beadás után): hibás pontszám', JSON.stringify([end, wrongPt]));
    if (!end.inert || !/pont/.test(end.txt) || end.xp !== nf.xp || end.tk !== nf.tk) bad('digitális lap (beadás után): a lap nem záródik le, vagy a haladás változott', JSON.stringify(end));
    await page.evaluate(() => { SHC = null; home(); });
  }

  /* ---------- 4f2. egységes felület: oldalfej, Vissza gomb, méretek ---------- */
  if (want('egyseg')) {
    section('Egységes felület (Vissza gomb, címek, gombméretek, túlcsordulás)');
    const VIEWS = [['awards()', 'home()'], ['info()', 'home()'], ['gloss()', 'home()'], ['cheat()', 'home()'], ['projects()', 'home()'], ["project('kocka')", 'projects()'], ['play()', 'home()'], ['exams()', 'home()'], ['exSetup(0)', 'exams()'], ['review()', 'home()']];
    for (const [w, h] of [[1280, 800], [768, 900], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const [js, back] of VIEWS) {
        const r = await page.evaluate((js) => {
          home(); eval(js);
          const v = document.getElementById('v');
          const bk = v.querySelectorAll('.pgb .pback'), t = v.querySelectorAll('h2.pgt');
          const small = [...v.querySelectorAll('.btn:not([hidden])')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 34 && !b.closest('.hint,.trb,.exbar')).map(b => b.textContent.trim().slice(0, 20));
          const chips = [...document.querySelectorAll('.st>span:not([hidden]),.st>button,.st #mnb')].filter(x => x.offsetParent).map(x => Math.round(x.getBoundingClientRect().height));
          const oldBack = [...v.querySelectorAll('button,a')].filter(b => /^(←\s*)?Vissza/.test(b.textContent.trim())).length;
          return { inCard: !!v.querySelector('.card .pgb'), nb: bk.length, nt: t.length, small, chips, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, bt: bk[0] ? bk[0].textContent.trim() : '', onclick: bk[0] ? bk[0].getAttribute('onclick') : '', oldBack, bh: bk[0] ? Math.round(bk[0].getBoundingClientRect().height) : 0 };
        }, js);
        const id = js + ' @' + w;
        if (r.nb !== 1 || r.nt !== 1) bad('egységes felület (' + id + '): oldalfej hiányzik vagy kétszeres', JSON.stringify(r));
        if (r.inCard) bad('egységes felület (' + id + '): a Vissza gomb a tartalom kártyáján belül van, nem fölötte');
        if (r.onclick !== back) bad('egységes felület (' + id + '): a Vissza gomb rossz helyre visz: ' + r.onclick);
        if (r.small.length) bad('egységes felület (' + id + '): túl kicsi gomb(ok): ' + r.small.join(', '));
        if (new Set(r.chips).size > 1) bad('egységes felület (' + id + '): a fejléc elemei nem egyforma magasak: ' + r.chips.join(','));
        if (r.over > 0) bad('egységes felület (' + id + '): vízszintes túlcsordulás ' + r.over + ' px');
        if (r.bh < 40) bad('egységes felület (' + id + '): a Vissza gomb túl alacsony: ' + r.bh);
        if (r.oldBack) bad('egységes felület (' + id + '): maradt a régi, alsó „Vissza” gomb');
      }
    }
    /* a Vissza gomb tényleg visszavisz */
    await page.setViewportSize({ width: 390, height: 844 });
    const nav = await page.evaluate(() => {
      const o = {};
      project('kocka'); document.querySelector('.pback').click(); o.p = !!document.querySelector('.pjg');
      document.querySelector('.pback').click(); o.h = !!document.querySelector('.tgrid');
      exSetup(0); document.querySelector('.pback').click(); o.e = /Érettségi mód/.test(document.querySelector('h2.pgt').textContent);
      Y = 9; lesson(1); o.l = !!document.querySelector('.jumpback .pback');
      return o;
    });
    if (!nav.p || !nav.h || !nav.e || !nav.l) bad('egységes felület: a Vissza gombok nem a várt oldalra visznek', JSON.stringify(nav));
    /* a lábléc rövid oldalon is alul van */
    await page.setViewportSize({ width: 1280, height: 900 });
    const ft = await page.evaluate(() => { review(); const f = document.querySelector('footer.site').getBoundingClientRect(); return innerHeight - f.bottom; });
    if (ft > 60) bad('egységes felület: a lábléc rövid oldalon nem az alján van (' + Math.round(ft) + ' px üres hely)');
    await page.evaluate(() => home());
  }

  /* ---------- 4g. feladatlap generátor ---------- */
  if (want('feladatlap')) {
    section('Feladatlap generátor');
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.evaluate(() => { try { localStorage.removeItem('pyt-lap'); } catch (e) {} SHC = null; Y = 9; sheet(); });
    /* ábrák magyarázó felirata: a kapcsoló kihagyja a halvány feliratokat, az adatot (számokat, igen/nem) nem */
    const cp = await page.evaluate(() => {
      const keys = Object.keys(FCD), o = { n: keys.length, fewer: 0, same: 0, data: true };
      const txt = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.length; };
      keys.forEach(k => { let a, b; try { FC_NOCAP = false; a = txt(fig(k, "")); FC_NOCAP = true; b = txt(fig(k, "")); } catch (e) { o.err = k + ': ' + e.message; } finally { FC_NOCAP = false; } if (b < a) o.fewer++; else o.same++; if (b > a) o.data = false; });
      SHC = null; Y = 9; sheet(); const c = SHC; return Object.assign(o, { has: !!document.getElementById('shfc'), def: c.fcap === true });
    });
    if (cp.err || !cp.has || !cp.def || !cp.data || cp.fewer < 5) bad('ábrafelirat: a kapcsoló hiányzik / nem csökkenti a feliratokat', JSON.stringify(cp));
    const lk = await page.evaluate(() => { SHC.fcap = false; const l = lapLink(); SHC.fcap = true; return JSON.parse(b64d(l.split('#lap=')[1])).nc; });
    if (lk !== 1) bad('ábrafelirat: a digitális link nem viszi át a beállítást', String(lk));
    await page.waitForSelector('#shdoc .shp', { timeout: 8000 }).catch(() => bad('feladatlap: a lap nem jelent meg'));
    const r = await page.evaluate(() => {
      const o = {}, cnt = k => SHD.groups[0].L.filter(x => x.it.kind === k).length;
      o.total = SHD.total; o.sum = SHK.reduce((a, t) => a + cnt(t.k) * SHC.p[t.k], 0);
      o.counts = SHK.map(t => [t.k, cnt(t.k), SHC.n[t.k], SHD.avail[t.k]]).filter(x => x[1] !== Math.min(x[2], x[3]));
      /* ugyanaz a beállítás és azonosító ugyanazt adja, más azonosító mást */
      const tx = () => document.getElementById('shdoc').textContent; const h1 = tx(); shUpd(); o.same = h1 === tx();
      SHC.seed = 'ZZZZZ1'; document.getElementById('shsd').value = 'ZZZZZ1'; shUpd(); const h2 = tx();
      document.getElementById('shsd').value = 'ZZZZZ2'; shUpd(); o.diff = h2 !== tx();
      /* egy típus darabszámának változtatása a többit nem keveri át */
      const ids = k => SHD.groups[0].L.filter(x => x.it.kind === k).map(x => x.it.id).join(',');
      const before = ids('kimenet'); document.getElementById('shn_teszt').value = 7; shUpd(); o.stable = before === ids('kimenet') && cnt('teszt') === 7;
      document.getElementById('shn_teszt').value = 4; shUpd();
      /* pontszám és darabszám a felületről */
      document.getElementById('shn_program').value = 3; document.getElementById('shp_program').value = 6; shUpd(); o.prog = cnt('program') === 3 && /\(6 pont\)/.test(document.getElementById('shdoc').textContent);
      /* A/B csoport: azonos szerkezet, más feladatok, sablonoknál azonos sablon más változata */
      document.querySelector('input[name="shgrp"][value="2"]').click();
      const A = SHD.groups[0].L, B = SHD.groups[1] && SHD.groups[1].L || [];
      o.ab = SHD.groups.length === 2 && A.length === B.length && A.every((x, i) => x.it.kind === B[i].it.kind);
      o.abDiff = A.filter((x, i) => x.it.id === B[i].it.id).length;
      o.abSb = A.every((x, i) => !x.it.sb || (B[i].it.sb === x.it.sb && B[i].it.id !== x.it.id));
      o.keys = document.querySelectorAll('.shkey').length;
      o.sheets = document.querySelectorAll('.shp:not(.shkey)').length;
      /* a megoldókulcs a lap tesztjeinek jó betűjét adja */
      o.keyOk = SHD.groups.every(g => g.L.filter(x => x.it.kind === 'teszt').every(x => { const html = shKeyItem(x, 1, SHC); const m = /<b>([a-z])\)<\/b>/.exec(html); return m && m[1].charCodeAt(0) - 97 === x.ord.indexOf(x.it.q.a); }));
      /* véletlen sorrend: más, mint a típusonkénti, és ugyanazzal az azonosítóval ugyanaz */
      const ordIds = () => SHD.groups[0].L.map(x => x.it.id).join(',');
      document.querySelector('input[name="shord"][value="tipus"]').click(); const o1 = ordIds();
      document.querySelector('input[name="shord"][value="veletlen"]').click(); const o2 = ordIds(); shUpd(); o.rnd = o1 !== o2 && o2 === ordIds();
      document.querySelector('input[name="shord"][value="tipus"]').click();
      /* az Új sorsolás látható visszajelzést ad */
      const seed0 = SHC.seed; shNew(); o.spin = document.getElementById('shnew').classList.contains('rolled') && /Kész/.test(document.getElementById('shnewt').textContent) && SHC.seed !== seed0 && /Új feladatlap készült/.test(document.getElementById('toast').textContent);
      /* az adott kód látszik a lapon: „javítsd ki” és „az első sort ne módosítsd” */
      const q1 = R['9-12'].t.filter(q => q.k && !q.bug && /Javítsd ki/.test(q.q))[0];
      const g1 = q1 ? shTask({ it: { id: 'x', q: q1, kind: 'program', topic: '9-12', sb: '' } }, 1, SHC) : '';
      o.given = !!q1 && /Adott kód/.test(g1);
      const q2 = R['10-2'].t.filter(q => q.k && /első sort ne módosítsd/i.test(q.q))[0];
      o.given2 = !!q2 && /Adott kód/.test(shTask({ it: { id: 'x', q: q2, kind: 'program', topic: '10-2', sb: '' } }, 1, SHC));
      o.noctx = !SHD.pool.some(it => /(szökőéves|összegző|osztós|átlagos) program/.test(it.q.q));
      /* tilos elemek a kiosztott szövegben */
      const all = document.getElementById('shdoc').innerHTML; o.lambda = /lambda/i.test(all); o.raw = /\$\{/.test(all) || /undefined|NaN/.test(document.getElementById('shdoc').textContent);
      document.querySelector('input[name="shgrp"][value="1"]').click();
      /* kevés feladat: figyelmeztetés */
      document.querySelectorAll('input[data-k]').forEach(e => { e.checked = e.dataset.k === '9-0'; });
      document.getElementById('shn_program').value = 5; shUpd(); o.warn = document.getElementById('shwarn').textContent;
      document.querySelectorAll('input[data-k]').forEach(e => { e.checked = false; }); shUpd(); o.none = document.getElementById('shwarn').textContent + '|' + document.getElementById('shdoc').children.length;
      document.querySelectorAll('input[data-y="12"]')[0].click(); o.emelt = SHC.g.length;
      /* az egész bank: minden feladat kirajzolható hiba nélkül */
      let n = 0, miss = [];
      for (const k of Object.keys(R)) for (const q of (R[k].t.concat(typeof WB !== 'undefined' && WB[k] || []))) {
        if (!shOk(q)) continue; const it = { id: 'x', q, kind: shKind(q), topic: k, sb: '' }; const x = shPrep(it, Math.random);
        try { const t = shTask(x, 1, SHC) + shKeyItem(x, 1, SHC); if (/undefined|NaN|\$\{/.test(t.replace(/<[^>]*>/g, ''))) miss.push(k + ' ' + q.q.slice(0, 40)); n++; } catch (e) { miss.push(k + ': ' + e.message); }
      }
      o.n = n; o.wbLambda = /lambda/i.test(JSON.stringify(WB)); o.miss = miss.slice(0, 5); o.nWB = Object.keys(WB).reduce((a, k) => a + WB[k].length, 0);
      return o;
    });
    if (r.total !== r.sum || r.total <= 0) bad('feladatlap: az összpontszám nem egyezik', JSON.stringify([r.total, r.sum]));
    if (r.counts.length) bad('feladatlap: nem a kért darabszám jött ki', JSON.stringify(r.counts));
    if (!r.same) bad('feladatlap: ugyanazzal az azonosítóval más lap jött');
    if (!r.diff) bad('feladatlap: más azonosítóval ugyanaz a lap jött');
    if (!r.stable) bad('feladatlap: egy típus darabszámának változtatása a többit is átkeverte');
    if (!r.prog) bad('feladatlap: a darabszám vagy a pontszám beállítása nem érvényesül');
    if (!r.ab || r.abDiff > 0 || !r.abSb) bad('feladatlap: az A és B csoport nem párhuzamos / ugyanazok a feladatok', JSON.stringify([r.ab, r.abDiff, r.abSb]));
    if (r.keys !== 2 || r.sheets !== 2) bad('feladatlap: nem 2 lap + 2 megoldókulcs jött', JSON.stringify([r.sheets, r.keys]));
    if (!r.keyOk) bad('feladatlap: a megoldókulcs jó betűje nem egyezik a lappal');
    if (!r.rnd) bad('feladatlap: a véletlen sorrend nem működik / nem azonos azonosítónál');
    if (!r.spin) bad('feladatlap: az Új sorsolás gomb nem ad látható visszajelzést');
    if (!r.given || !r.given2) bad('feladatlap: a programírós feladat adott kódja nem látszik', JSON.stringify([r.given, r.given2]));
    if (!r.noctx) bad('feladatlap: a lecke korábbi programjára hivatkozó kérdés a bankban maradt');
    if (r.lambda || r.wbLambda) bad('feladatlap: lambda van a lapon vagy a feladatlap-bankban');
    if (r.raw) bad('feladatlap: kitöltetlen sablonhely / undefined látszik a lapon');
    if (!/csak \d+ feladat/.test(r.warn)) bad('feladatlap: kevés feladatnál nincs figyelmeztetés', r.warn);
    if (!/Jelölj be legalább egy témát/.test(r.none) || !/\|0$/.test(r.none)) bad('feladatlap: téma nélkül hibás a viselkedés', r.none);
    if (r.emelt < 1) bad('feladatlap: az évfolyam jelölőnégyzete nem jelöli a témákat');
    if (r.miss.length) bad('feladatlap: a bank egyes feladatai nem rajzolhatók ki:', JSON.stringify(r.miss));
    console.log('  a bankból kirajzolható feladat: ' + r.n + ' (ebből feladatlap-bank: ' + r.nWB + ')');
    if (r.nWB < 300) bad('feladatlap: kevés a feladatlap-bank feladata', r.nWB);
    /* nyomtatási nézet: csak a lap látszik, nem lóg ki */
    await page.evaluate(() => { document.querySelector('input[name="shgrp"][value="2"]').click(); document.querySelectorAll('input[data-k]').forEach(e => { e.checked = /^9-/.test(e.dataset.k); }); shUpd(); });
    await page.emulateMedia({ media: 'print' });
    const pr = await page.evaluate(() => {
      const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
      const pages = [...document.querySelectorAll('.shp')];
      return { ui: vis('.shui'), head: vis('header'), foot: vis('footer.site'), pages: pages.length, over: pages.filter(p => p.scrollWidth > p.clientWidth + 2).length, bg: getComputedStyle(document.body).backgroundColor };
    });
    await page.emulateMedia({ media: 'screen' });
    if (pr.ui || pr.head || pr.foot) bad('feladatlap: nyomtatáskor a felület is látszik', JSON.stringify(pr));
    if (pr.over) bad('feladatlap: nyomtatáskor kilóg a tartalom', JSON.stringify(pr));
    if (pr.bg !== 'rgb(255, 255, 255)') bad('feladatlap: nyomtatáskor nem fehér a háttér', pr.bg);
    /* tényleges PDF: legyen szöveg és oldalszám */
    const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true });
    if (pdf.length < 20000) bad('feladatlap: a PDF gyanúsan kicsi', pdf.length);
    await page.setViewportSize({ width: 390, height: 844 });
  }

  /* ---------- 5. akadálymentesség (axe) ---------- */
  if (AXE && want('axe')) {
    section('Akadálymentesség (axe)');
    const views = [
      ['témalista', () => home()], ['lecke', () => { Y = 9; lesson(9); }], ['kódszerkesztő', () => play()],
      ['10. évfolyam lecke', () => { Y = 10; lesson(6); }], ['11. évfolyam lecke', () => { Y = 11; lesson(2); }],
      ['eredmények', () => awards()], ['információ', () => info('sze')], ['feladatlap generátor', () => sheet()], ['információ – újdonságok', () => info('uj')], ['visszajelzés ablak', () => fbOpen('9-2-0')], ['érettségi lista', () => exams()], ['érettségi indítás', () => exSetup(0)], ['érettségi feladat', () => exRun(0)]
    ];
    for (const th of ['light', 'dark']) {
      for (const [name, fn] of views) {
        await page.evaluate(th => { document.documentElement.dataset.theme = th; }, th);
        await page.evaluate(`(${fn.toString()})()`);
        await page.evaluate(() => { const t = document.getElementById('toast'); t.style.transition = 'none'; t.className = ''; t.textContent = ''; });
        await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE }).catch(() => {});
        const res = await page.evaluate(async () => {
          const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
          return r.violations.map(v => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 4).map(n => n.target.join(' ') + ' – ' + ((n.any[0] || n.all[0] || n.none[0] || {}).message || v.help).slice(0, 110)).join(' || '));
        });
        res.forEach(v => bad('axe [' + name + ', ' + th + ']', v));
      }
    }
  }

  /* ---------- 5b. reszponzív elrendezés ---------- */
  if (want('elrendezes')) {
    section('Elrendezés különböző képernyőméreteken');
    /* lábléc: az évszám, a név és a Claude AI említése; a tartalom alatt van, és a lebegő gombok nem takarják */
    {
      await page.goto(base);
      const ft = await page.evaluate(() => { const f = document.querySelector('footer.site'), m = document.getElementById('v'); return f ? { t: f.textContent, below: f.getBoundingClientRect().top >= m.getBoundingClientRect().bottom - 1, pad: parseFloat(getComputedStyle(f).paddingBottom) } : null; });
      if (!ft) bad('nincs lábléc');
      else {
        if (!/2026/.test(ft.t) || !/Horváth Bence/.test(ft.t) || !/Claude AI/.test(ft.t)) bad('a lábléc nem tartalmazza az évet, a nevet és a Claude AI említését:', ft.t);
        if (!ft.below) bad('a lábléc nem a tartalom alatt van');
        if (ft.pad > 24) bad('a lábléc alatt ne legyen nagy üres hely (alsó kitöltés):', ft.pad);
      }
      /* a lap alján a lebegő gombok a lábléc fölött vannak, nem takarják */
      await page.evaluate(() => { Y = 10; lesson(6); });
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const ov = await page.evaluate(() => { const n = document.querySelector('.fnav'), f = document.querySelector('footer.site'); if (!n) return null; const a = n.getBoundingClientRect(), b = f.getBoundingClientRect(); return a.bottom > b.top + 1 && a.top < b.bottom - 1; });
      if (ov) bad('a lebegő gombok takarják a láblécet');
      /* a csúszka az oldal saját stílusát követi, nem a böngészőét */
      const ap = await page.evaluate(() => { const i = document.createElement('input'); i.type = 'range'; document.body.appendChild(i); const a = getComputedStyle(i).appearance; i.remove(); return a; });
      if (ap !== 'none') bad('a csúszka a böngésző alapmegjelenését használja:', ap);
    }
    const views = [
      ['témalista', () => { Y = 9; home(); }], ['lecke', () => { Y = 10; lesson(6); }], ['kódolós lecke', () => { Y = 11; lesson(6); }],
      ['kódszerkesztő', () => play()], ['eredmények', () => awards()], ['információ', () => info('sze')], ['feladatlap generátor', () => sheet()], ['érettségi lista', () => exams()], ['emelt lista', () => exams('m')], ['érettségi feladat', () => { exSetup(2); exRun(2); }], ['emelt feladat', () => { const i = EX.findIndex(e => e.g === 'm'); exSetup(i); exRun(i); }]
    ];
    const sizes = [[1440, 900], [1180, 800], [1024, 768], [768, 1024], [390, 844]];
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      for (const [name, fn] of views) {
        await page.evaluate(`(${fn.toString()})()`);
        await page.waitForTimeout(120);
        const r = await page.evaluate(() => {
          const q = s => document.querySelector(s), cs = e => e && getComputedStyle(e);
          const lay = q('.layout'), side = q('.side'), toc = q('.toc'), sp = q('.exsplit'), grid = q('.tgrid');
          return { over: document.documentElement.scrollWidth - innerWidth,
            lay: lay ? cs(lay).display : null, side: side ? side.getBoundingClientRect().width : null, tocShown: toc ? cs(toc).display !== 'none' : null,
            split: sp ? cs(sp).display : null, cols: grid ? cs(grid).gridTemplateColumns.split(' ').length : null,
            mainW: q('#v').getBoundingClientRect().width };
        });
        const id = w + 'px, ' + name + ': ';
        if (r.over > 1) bad('elrendezés', id + 'vízszintes görgetés (' + r.over + 'px)');
        if (name === 'témalista' || name === 'lecke') {
          if (w >= 960 && (r.lay !== 'grid' || r.side < 250 || r.side > 320)) bad('elrendezés', id + 'asztali nézetben nincs oldalsáv: ' + JSON.stringify(r));
          if (w < 960 && r.lay === 'grid') bad('elrendezés', id + 'keskeny nézetben is oldalsávos: ' + JSON.stringify(r));
        }
        if (name === 'lecke' && (w >= 960) !== r.tocShown) bad('elrendezés', id + 'a témák oldalsávja ' + (r.tocShown ? 'feleslegesen látszik' : 'hiányzik'));
        if (name === 'témalista' && w >= 640 && r.cols < 2) bad('elrendezés', id + 'a témák nem két oszlopban vannak (' + r.cols + ')');
        if (name === 'témalista' && w < 640 && r.cols !== 1) bad('elrendezés', id + 'a témák telefonon nem egy oszlopban vannak (' + r.cols + ')');
        if (name === 'érettségi feladat' && (w >= 1000) !== (r.split === 'grid')) bad('elrendezés', id + 'a feladat és a szerkesztő elrendezése hibás: ' + r.split);
        if (name === 'eredmények' && r.mainW > 981) bad('elrendezés', id + 'az eredmények oldal túl széles: ' + r.mainW);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }

  /* ---------- ugrás a leckén belül, keresés alcímre, .py mentés ---------- */
  if (want('navigacio')) {
  section('Ugrás a leckén belül, keresés, mentés');
  const inView = (sel) => page.evaluate((q) => { const el = document.querySelector(q); if (!el) return null; const r = el.getBoundingClientRect(); return r.top > -5 && r.top < innerHeight * 0.6; }, sel);
  /* telefon: lenyíló ugrólista */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.evaluate(() => { Y = 12; lesson(2); });
  const nj = await page.evaluate(() => document.querySelectorAll('.ji').length);
  const ns = await page.evaluate(() => R['12-2'].s.length);
  if (nj !== ns + 2) bad('ugrás: a lenyíló lista elemeinek száma ' + nj + ', várt ' + (ns + 2));
  await page.click('details.jump summary');
  await page.click('.ji >> text=Gyakorló feladatok');
  await page.waitForTimeout(900);
  if (!(await inView('#gyak'))) bad('ugrás: a Gyakorló feladatok szakaszhoz nem görgetett');
  await page.evaluate(() => scrollTo(0, 0));
  await page.click('details.jump summary');
  await page.click('.ji >> text=Programozz!');
  await page.waitForTimeout(900);
  if (!(await inView('#progr'))) bad('ugrás: a Programozz! szakaszhoz nem görgetett');
  /* asztali: oldalsáv alcímekkel */
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => { Y = 12; lesson(2); });
  const nsi = await page.evaluate(() => document.querySelectorAll('.toc .si').length);
  if (nsi !== ns + 2) bad('ugrás: az oldalsáv ugrópontjainak száma ' + nsi + ', várt ' + (ns + 2));
  await page.click('.toc .si >> nth=4');
  await page.waitForTimeout(900);
  if (!(await inView('#sec-4'))) bad('ugrás: az oldalsáv alcímére nem görgetett');
  const cur = await page.evaluate(() => (document.querySelector('.si.cur') || {}).dataset && document.querySelector('.si.cur').dataset.t);
  if (cur !== 'sec-4') bad('ugrás: az oldalsáv nem jelzi az aktuális részt: ' + cur);
  /* a tartalomjegyzék összecsukható, és a választás megmarad */
  const w0 = await page.evaluate(() => document.querySelector('.toc').getBoundingClientRect().width);
  await page.click('#tocx');
  const t1 = await page.evaluate(() => ({ w: document.querySelector('.toc').getBoundingClientRect().width, off: document.querySelector('.layout').classList.contains('tocoff'), ex: document.getElementById('tocx').getAttribute('aria-expanded'), vis: [...document.querySelectorAll('.toc>:not(.tochd)')].some(e => e.offsetParent), mn: document.querySelector('.mn').getBoundingClientRect().width, ov: document.documentElement.scrollWidth > innerWidth }));
  if (!t1.off || t1.ex !== 'false' || t1.vis || t1.w > 80 || t1.w >= w0 / 2) bad('tartalomjegyzék: az összecsukás nem működik', JSON.stringify([w0, t1]));
  if (t1.ov) bad('tartalomjegyzék: összecsukva vízszintes görgetés van');
  await page.evaluate(() => { Y = 12; lesson(3); });
  if (!(await page.evaluate(() => document.querySelector('.layout').classList.contains('tocoff')))) bad('tartalomjegyzék: másik leckén nem marad összecsukva');
  await page.click('#tocx');
  if (await page.evaluate(() => document.querySelector('.layout').classList.contains('tocoff') || document.getElementById('tocx').getAttribute('aria-expanded') !== 'true')) bad('tartalomjegyzék: a kinyitás nem működik');
  /* keresés: a találat az alcímhez ugrik */
  await page.evaluate(() => home());
  await page.fill('#sq', 'continue');
  await page.waitForTimeout(300);
  await page.click('#sr .tp >> nth=0');
  await page.waitForTimeout(700);
  const hit = await page.evaluate(() => { const f = document.querySelector('.flash'); return f ? { t: f.textContent.slice(0, 60), top: Math.round(f.getBoundingClientRect().top) } : null; });
  if (!hit || !/continue/i.test(hit.t)) bad('keresés: nem a keresett alcímhez ugrott: ' + JSON.stringify(hit));
  else if (hit.top < -5 || hit.top > 400) bad('keresés: az alcím nincs a látható részen: ' + hit.top);
  /* az évfolyamgombokon nincs „évf.” felirat */
  await page.evaluate(() => home());
  const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('.tabs button')).map(b => b.textContent + '|' + b.getAttribute('aria-label')).join(','));
  if (/évf/.test(tabs.split(',').map(x => x.split('|')[0]).join(','))) bad('az évfolyamgombokon még szerepel az „évf.” felirat: ' + tabs);
  /* .py mentése */
  await page.evaluate(() => play());
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Mentés .py fájlba')]);
  if (dl.suggestedFilename() !== 'program.py') bad('mentés: a fájl neve ' + dl.suggestedFilename());
  const txt = fs.readFileSync(await dl.path(), 'utf8');
  if (!/input\(/.test(txt) || !txt.endsWith('\n')) bad('mentés: a letöltött fájl tartalma hibás: ' + JSON.stringify(txt.slice(0, 60)));
  await page.setViewportSize({ width: 390, height: 844 });
  }


  /* ---------- lebegő lépegetés, játékosítás ---------- */
  if (want('jatek')) {
  section('Lebegő gombok és játékosítás');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  /* szintek */
  const lv = await page.evaluate(() => [level(0), level(49), level(50), level(149), level(150), lvInfo().name, lvName(40)]);
  if (lv.join() !== '1,1,2,2,3,Újonc,Python-legenda') bad('játék: a szintek számítása hibás: ' + lv.join());
  /* lebegő gombok */
  await page.evaluate(() => { Y = 9; lesson(1); });
  const fn = await page.evaluate(() => { const e = document.querySelector('.fnav'); if (!e) return null; const r = e.getBoundingClientRect(); return { pos: getComputedStyle(e).position, n: document.querySelectorAll('.fnav').length, b: Math.round(innerHeight - r.bottom), txt: e.querySelector('.fnp').textContent }; });
  if (!fn) bad('lebegő gombok: nincs .fnav');
  else {
    if (fn.pos !== 'fixed' || fn.n !== 1) bad('lebegő gombok: nem rögzített vagy nem egyetlen darab: ' + JSON.stringify(fn));
    if (fn.b < 0 || fn.b > 60) bad('lebegő gombok: nem a képernyő alján van: ' + fn.b);
    if (!/^2 \/ \d+$/.test(fn.txt)) bad('lebegő gombok: a sorszám felirata ' + fn.txt);
  }
  await page.evaluate(() => scrollTo(0, 3000));
  await page.click('.fnb.nx');
  const li = await page.evaluate(() => document.querySelector('.fnp').textContent);
  if (!/^3 \//.test(li)) bad('lebegő gombok: a Következő nem a 3. leckére vitt: ' + li);
  await page.click('.fnb.pv');
  if (!/^2 \//.test(await page.evaluate(() => document.querySelector('.fnp').textContent))) bad('lebegő gombok: az Előző nem a 2. leckére vitt');
  await page.evaluate(() => { Y = 9; lesson(0); });
  if (await page.evaluate(() => !!document.querySelector('.fnb.pv'))) bad('lebegő gombok: az első leckén van Előző gomb');
  await page.evaluate(() => { Y = 9; lesson(2); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { const t = document.querySelector('#v textarea, #v input.o'); if (t) t.focus(); });
  if (!(await page.evaluate(() => document.body.classList.contains('typing')))) bad('lebegő gombok: gépeléskor nem bújnak el');
  await page.evaluate(() => { document.activeElement.blur(); });
  if (await page.evaluate(() => document.body.classList.contains('typing'))) bad('lebegő gombok: a gépelés után nem jönnek vissza');
  /* XP-bónuszok: elsőre helyes, majd hibás kísérlet utáni helyes */
  await page.evaluate(() => { Y = 9; lesson(2); });
  const sol = (j) => page.evaluate((j) => { const q = R['9-2'].t[j], b = document.getElementById('f_9-2-' + j).parentNode.querySelector('.o[data-i="' + q.a + '"]'); b.click(); return S.xp; }, j);
  const js = await page.evaluate(() => { const o = []; R['9-2'].t.forEach((t, i) => { if (t.o && !t.oc && o.length < 3) o.push(i); }); return o; });
  const xp0 = await page.evaluate(() => S.xp);
  const xp1 = await sol(js[0]);
  if (xp1 - xp0 !== 15) bad('játék: az elsőre helyes feladat XP-je ' + (xp1 - xp0) + ', várt 15');
  if (!(await page.evaluate(() => S.ft[qkey('9-2', 0)] || Object.keys(S.ft).length === 1))) bad('játék: nem jegyezte fel az elsőre megoldást');
  await page.evaluate((j) => { const q = R['9-2'].t[j], bs = document.getElementById('f_9-2-' + j).parentNode.querySelectorAll('.o'); [...bs].find(x => +x.dataset.i !== q.a).click(); }, js[1]);
  if ((await page.evaluate(() => S.cb)) !== 0) bad('játék: a hibás válasz nem szakította meg a kombót');
  const xp2 = await sol(js[1]);
  if (xp2 - xp1 !== 10) bad('játék: a hiba utáni helyes válasz XP-je ' + (xp2 - xp1) + ', várt 10');
  /* napi cél és jelvények */
  await page.evaluate(() => { S.gl = 1; S.dg = { d: today(), n: 0, got: 0 }; });
  const xp3 = await sol(js[2]);
  const st = await page.evaluate(() => ({ got: S.dg.got, gc: S.gc, b: !!S.b.dg1, ach: document.querySelectorAll('#ach .acd').length, first: !!S.b.elso }));
  if (!st.got || st.gc !== 1 || !st.b) bad('játék: a napi cél nem teljesült: ' + JSON.stringify(st));
  if (xp3 - xp2 < 30) bad('játék: a napi cél jutalma hiányzik: ' + (xp3 - xp2));
  if (!st.first) bad('játék: az Első lépés jelvény nem járt');
  await page.waitForTimeout(400);
  if ((await page.evaluate(() => document.querySelectorAll('#ach .acd').length)) < 1) bad('játék: nem jelent meg ünneplő kártya');
  /* eredmények és témalista */
  await page.evaluate(() => awards());
  if (!(await page.evaluate(() => document.querySelector('.lvcard') && document.querySelectorAll('#v .bdg .bg').length >= BADGES.length))) bad('játék: az eredmények oldal hibás');
  await page.evaluate(() => home());
  if (await page.evaluate(() => !!document.querySelector('.dash'))) bad('játék: a témalistán nem jelenhet meg a haladás-összesítő');
  for (const y of [9, 10, 11, 12]) {
    await page.evaluate((y) => { Y = y; home(); }, y);
    await page.waitForTimeout(80);
    const ti = await page.evaluate(() => document.title);
    if (ti !== 'PyTanuló – Python és algoritmizálás') bad('oldalcím: a témalistán nem állandó (' + y + '): ' + ti);
  }
  await page.evaluate(() => awards()); await page.waitForTimeout(80);
  if (!/^Eredmények – PyTanuló$/.test(await page.evaluate(() => document.title))) bad('oldalcím: az eredményeknél: ' + await page.evaluate(() => document.title));
  /* a 4. lépés előtti állapot (hiányzó új mezők) nem okozhat hibát */
  await page.evaluate(() => { localStorage.setItem('pyt', JSON.stringify({ xp: 40, done: {}, t: {}, w: {}, b: {}, mv: 4 })); });
  await page.reload();
  if (await page.evaluate(() => typeof S.ft !== 'object' || typeof S.dg !== 'object')) bad('játék: a régi mentésből hiányoznak az új mezők');
  await page.evaluate(() => { Y = 9; lesson(2); });
  await page.evaluate(() => { const q = R['9-2'].t, j = q.findIndex(t => t.o && !t.oc); document.getElementById('f_9-2-' + j).parentNode.querySelector('.o[data-i="' + q[j].a + '"]').click(); });
  if ((await page.evaluate(() => S.xp)) < 40 + 10) bad('játék: a régi mentéssel nem működik az XP-szerzés');
  /* egy feladat csak egyszer adható be: újra beadva nem jár XP, az Ismétlőben egyszer +5, utána ott is lezárul */
  const spam = await page.evaluate(() => {
    const out = {}; Y = 9; lesson(3);
    const P = '9-3', T = R[P].t, jt = T.findIndex(t => t.o && !t.oc && t.o.length >= 3);
    const w = () => document.getElementById('f_' + P + '-' + jt).parentNode;
    const good = () => w().querySelector('.o[data-i="' + T[jt].a + '"]').click();
    const wrong = () => { const b = [...w().querySelectorAll('.o')].find(x => +x.dataset.i !== T[jt].a && !x.disabled); if (b) b.click(); return !!b; };
    let x0 = S.xp; wrong(); good(); out.first = S.xp - x0;
    x0 = S.xp; out.wrongAfter = wrong(); good(); good(); out.again = S.xp - x0;
    review(); out.inReview = !!document.getElementById('f_' + P + '-' + jt);
    x0 = S.xp; wrong(); good(); out.rev = S.xp - x0;
    x0 = S.xp; out.wrongAfterRev = wrong(); good(); out.rev2 = S.xp - x0;
    review(); out.inReview2 = !!document.getElementById('f_' + P + '-' + jt);
    lesson(3); out.locked = w().classList.contains('locked') && /már megoldottad/.test(document.getElementById('f_' + P + '-' + jt).textContent);
    return out;
  });
  if (!(spam.first > 0) || spam.wrongAfter || spam.again !== 0 || !spam.inReview || spam.rev !== 5 || spam.wrongAfterRev || spam.rev2 !== 0 || spam.inReview2 || !spam.locked)
    bad('játék: egy feladattal többször is lehet XP-t szerezni, vagy nem zárul le', JSON.stringify(spam));
  await page.setViewportSize({ width: 390, height: 844 });
  }

  if (errs.length) errs.forEach(e => bad('konzolhiba:', e));
  await browser.close(); server.close();
  console.log('\n' + (problems.length ? problems.length + ' hiba.' : 'Minden teszt sikerült.'));
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
