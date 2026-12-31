/* A PyTanuló böngészős tesztje: Feladatlap generátor.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=feladatlap). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4g. feladatlap generátor ---------- */
    section('Feladatlap generátor');
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.evaluate(() => { try { localStorage.removeItem('pyt-lap'); } catch (e) {} sheetCfg = null; curGrade = 9; sheet(); });
    /* ábrák magyarázó felirata: a kapcsoló kihagyja a halvány feliratokat, az adatot (számokat, igen/nem) nem */
    const cp = await page.evaluate(async () => {
      const keys = Object.keys(FLOWCHARTS), o = { n: keys.length, fewer: 0, same: 0, data: true };
      const txt = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.length; };
      keys.forEach(k => { let a, b; try { FC_NOCAP = false; a = txt(flowFig(k, "")); FC_NOCAP = true; b = txt(flowFig(k, "")); } catch (e) { o.err = k + ': ' + e.message; } finally { FC_NOCAP = false; } if (b < a) o.fewer++; else o.same++; if (b > a) o.data = false; });
      sheetCfg = null; curGrade = 9; sheet();
      /* a feladatbank (js/data/lapbank.js) első megnyitáskor töltődik be: megvárjuk */
      for (let k = 0; k < 100 && !document.getElementById('shfc'); k++) await new Promise(r => setTimeout(r, 100));
      const c = sheetCfg; return Object.assign(o, { has: !!document.getElementById('shfc'), def: c.fcap === true });
    });
    if (cp.err || !cp.has || !cp.def || !cp.data || cp.fewer < 5) bad('ábrafelirat: a kapcsoló hiányzik / nem csökkenti a feliratokat', JSON.stringify(cp));
    const lk = await page.evaluate(() => { sheetCfg.fcap = false; const l = lapLink(); sheetCfg.fcap = true; return JSON.parse(b64d(l.split('#lap=')[1])).nc; });
    if (lk !== 1) bad('ábrafelirat: a digitális link nem viszi át a beállítást', String(lk));
    await page.waitForSelector('#shdoc .shp', { timeout: 8000 }).catch(() => bad('feladatlap: a lap nem jelent meg'));
    const r = await page.evaluate(() => {
      const o = {}, countSolved = k => sheetDoc.groups[0].L.filter(x => x.it.kind === k).length;
      o.total = sheetDoc.total; o.sum = SHEET_TYPES.reduce((a, t) => a + countSolved(t.k) * sheetCfg.p[t.k], 0);
      o.counts = SHEET_TYPES.map(t => [t.k, countSolved(t.k), sheetCfg.n[t.k], sheetDoc.avail[t.k]]).filter(x => x[1] !== Math.min(x[2], x[3]));
      /* ugyanaz a beállítás és azonosító ugyanazt adja, más azonosító mást */
      const tx = () => document.getElementById('shdoc').textContent; const h1 = tx(); shUpd(); o.same = h1 === tx();
      sheetCfg.seed = 'ZZZZZ1'; document.getElementById('shsd').value = 'ZZZZZ1'; shUpd(); const h2 = tx();
      document.getElementById('shsd').value = 'ZZZZZ2'; shUpd(); o.diff = h2 !== tx();
      /* egy típus darabszámának változtatása a többit nem keveri át */
      const ids = k => sheetDoc.groups[0].L.filter(x => x.it.kind === k).map(x => x.it.id).join(',');
      const before = ids('kimenet'); document.getElementById('shn_teszt').value = 7; shUpd(); o.stable = before === ids('kimenet') && countSolved('teszt') === 7;
      document.getElementById('shn_teszt').value = 4; shUpd();
      /* pontszám és darabszám a felületről */
      document.getElementById('shn_program').value = 3; document.getElementById('shp_program').value = 6; shUpd(); o.prog = countSolved('program') === 3 && /\(6 pont\)/.test(document.getElementById('shdoc').textContent);
      /* A/B csoport: azonos szerkezet, más feladatok, sablonoknál azonos sablon más változata */
      document.querySelector('input[name="shgrp"][value="2"]').click();
      const A = sheetDoc.groups[0].L, B = sheetDoc.groups[1] && sheetDoc.groups[1].L || [];
      o.ab = sheetDoc.groups.length === 2 && A.length === B.length && A.every((x, i) => x.it.kind === B[i].it.kind);
      o.abDiff = A.filter((x, i) => x.it.id === B[i].it.id).length;
      o.abSb = A.every((x, i) => !x.it.sb || (B[i].it.sb === x.it.sb && B[i].it.id !== x.it.id));
      o.keys = document.querySelectorAll('.shkey').length;
      o.sheets = document.querySelectorAll('.shp:not(.shkey)').length;
      /* a megoldókulcs a lap tesztjeinek jó betűjét adja */
      o.keyOk = sheetDoc.groups.every(g => g.L.filter(x => x.it.kind === 'teszt').every(x => { const html = shKeyItem(x, 1, sheetCfg); const m = /<b>([a-z])\)<\/b>/.exec(html); return m && m[1].charCodeAt(0) - 97 === x.ord.indexOf(x.it.q.a); }));
      /* véletlen sorrend: más, mint a típusonkénti, és ugyanazzal az azonosítóval ugyanaz */
      const ordIds = () => sheetDoc.groups[0].L.map(x => x.it.id).join(',');
      document.querySelector('input[name="shord"][value="tipus"]').click(); const o1 = ordIds();
      document.querySelector('input[name="shord"][value="veletlen"]').click(); const o2 = ordIds(); shUpd(); o.rnd = o1 !== o2 && o2 === ordIds();
      document.querySelector('input[name="shord"][value="tipus"]').click();
      /* az Új sorsolás látható visszajelzést ad */
      const seed0 = sheetCfg.seed; shNew(); o.spin = document.getElementById('shnew').classList.contains('rolled') && /Kész/.test(document.getElementById('shnewt').textContent) && sheetCfg.seed !== seed0 && /Új feladatlap készült/.test(document.getElementById('toast').textContent);
      /* az adott kód látszik a lapon: „javítsd ki” és „az első sort ne módosítsd” */
      const q1 = TOPICS['9-12'].t.filter(q => q.k && !q.bug && /Javítsd ki/.test(q.q))[0];
      const g1 = q1 ? shTask({ it: { id: 'x', q: q1, kind: 'program', topic: '9-12', sb: '' } }, 1, sheetCfg) : '';
      o.given = !!q1 && /Adott kód/.test(g1);
      const q2 = TOPICS['10-2'].t.filter(q => q.k && /első sort ne módosítsd/i.test(q.q))[0];
      o.given2 = !!q2 && /Adott kód/.test(shTask({ it: { id: 'x', q: q2, kind: 'program', topic: '10-2', sb: '' } }, 1, sheetCfg));
      o.noctx = !sheetDoc.pool.some(it => /(szökőéves|összegző|osztós|átlagos) program/.test(it.q.q));
      /* tilos elemek a kiosztott szövegben */
      const all = document.getElementById('shdoc').innerHTML; o.lambda = /lambda/i.test(all); o.raw = /\$\{/.test(all) || /undefined|NaN/.test(document.getElementById('shdoc').textContent);
      document.querySelector('input[name="shgrp"][value="1"]').click();
      /* kevés feladat: figyelmeztetés */
      document.querySelectorAll('input[data-k]').forEach(e => { e.checked = e.dataset.k === '9-0'; });
      document.getElementById('shn_program').value = 5; shUpd(); o.warn = document.getElementById('shwarn').textContent;
      document.querySelectorAll('input[data-k]').forEach(e => { e.checked = false; }); shUpd(); o.none = document.getElementById('shwarn').textContent + '|' + document.getElementById('shdoc').children.length;
      document.querySelectorAll('input[data-y="12"]')[0].click(); o.emelt = sheetCfg.g.length;
      /* az egész bank: minden feladat kirajzolható hiba nélkül */
      let n = 0, miss = [];
      for (const k of Object.keys(TOPICS)) for (const q of (TOPICS[k].t.concat(typeof WB !== 'undefined' && WB[k] || []))) {
        if (!shOk(q)) continue; const it = { id: 'x', q, kind: shKind(q), topic: k, sb: '' }; const x = shPrep(it, Math.random);
        try { const t = shTask(x, 1, sheetCfg) + shKeyItem(x, 1, sheetCfg); if (/undefined|NaN|\$\{/.test(t.replace(/<[^>]*>/g, ''))) miss.push(k + ' ' + q.q.slice(0, 40)); n++; } catch (e) { miss.push(k + ': ' + e.message); }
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
    /* egy feladat cseréje: csak az a feladat változik, a B csoport párja is; a digitális link viszi a cserét; folyamatábrás feladat: legalább egy / ne legyen */
    const rr = await page.evaluate(() => {
      sheetCfg = null; curGrade = 9; sheet();
      document.querySelectorAll('input[data-k]').forEach(e => { e.checked = /^9-/.test(e.dataset.k); });
      document.getElementById('shsd').value = 'CSERE1'; document.querySelector('input[name="shgrp"][value="2"]').click(); shUpd();
      const ids = g => sheetDoc.groups[g].L.map(x => x.it.id);
      const a0 = ids(0), b0 = ids(1), btn = document.querySelectorAll('#shdoc .shrr');
      const o = { btns: btn.length === a0.length };
      btn[1].click();
      const a1 = ids(0), b1 = ids(1);
      o.one = a1.filter((x, i) => x !== a0[i]).length === 1 && a1[1] !== a0[1];
      o.bOne = b1.filter((x, i) => x !== b0[i]).length <= 1;
      const lk = JSON.parse(b64d(lapLink(0).split('#lap=')[1])); o.link = JSON.stringify(lk.rr) === JSON.stringify(sheetCfg.rr) && Object.keys(lk.rr).length === 1;
      document.getElementById('shsd').value = 'CSERE2'; shUpd(); o.reset = Object.keys(sheetCfg.rr).length === 0;
      const fc = () => sheetDoc.groups[0].L.filter(x => shIsFc(x.it.q)).length;
      document.querySelector('input[name="shfcm"][value="none"]').click(); o.none = fc() === 0;
      let mins = 0;
      for (const sd of ['F1', 'F2', 'F3', 'F4', 'F5']) { document.getElementById('shsd').value = sd; document.querySelector('input[name="shfcm"][value="min"]').click(); shUpd(); if (fc() >= 1) mins++; }
      o.min = mins === 5;
      document.querySelector('input[name="shfcm"][value="any"]').click();
      return JSON.stringify(o);
    });
    if (rr !== '{"btns":true,"one":true,"bOne":true,"link":true,"reset":true,"none":true,"min":true}') bad('feladatlap: feladatcsere / folyamatábra-beállítás hibás: ' + rr);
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
};
