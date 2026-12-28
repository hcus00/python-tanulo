/* A PyTanuló böngészős tesztje: Minden feladat megoldása a felületen át.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=feladat). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 2. minden feladat megoldása a felületen ---------- */
  const solved = {}, overflow = [];
  section('Feladatok végigkattintása');
  for (const y of [9, 10, 11, 12, 13]) {
    const n = await page.evaluate(y => { curGrade = y; home(); return topics(y).length; }, y);
    for (let i = 0; i < n; i++) {
      await page.evaluate(i => lesson(i), i);
      const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (w[0] > w[1]) overflow.push(y + '-' + i);
      const tasks = await page.evaluate(([y, i]) => TOPICS[y + '-' + i].t.map(t => ({ fo: !!t.fo, dr: !!t.dr, k: !!t.k, bug: !!t.bug, pz: !!t.pz, tr: !!t.tr, oc: !!t.oc, o: !!t.o })), [y, i]);
      for (let j = 0; j < tasks.length; j++) {
        const t = tasks[j], key = y + '-' + i;
        const r = await page.evaluate(async ([key, j, t]) => {
          const id = key + '-' + j, sid = qkey(key, j), box = document.getElementById('f_' + id);
          if (!box) return 'nincs feladatdoboz';
          const q = TOPICS[key].t[j], wrap = box.parentNode;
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
            return (q.dr ? /megegyezik a mintával/ : /Mind a/).test(rn.querySelector('.rres').textContent) ? 'ok' : 'a mintamegoldás nem megy át: ' + rn.querySelector('.rres').textContent.slice(0, 120);
          }
          if (t.pz) {
            const ol = wrap.querySelector('ol.pz'), lis = [...ol.children], used = new Set();
            q.pz.map(s => { const l = lis.find(l => !used.has(l) && l.querySelector('.pl').textContent === s); used.add(l); return l; }).forEach(l => ol.appendChild(l));
            wrap.querySelector('button.btn').click();
            for (let k = 0; k < 100; k++) { await new Promise(r => setTimeout(r, 100)); if (State.t[sid]) break; }
            return State.t[sid] ? 'ok' : 'sorbarendezés: ' + box.textContent;
          }
          if (t.tr) { wrap.querySelectorAll('input.tc').forEach(inp => { inp.value = q.tr.rows[+inp.dataset.r][+inp.dataset.c]; }); wrap.querySelector('button.btn').click(); return State.t[sid] ? 'ok' : 'táblázat: ' + box.textContent; }
          if (t.o) { wrap.querySelector('button.o[data-i="' + q.a + '"]').click(); return State.t[sid] ? 'ok' : 'teszt: ' + box.textContent; }
          document.getElementById('in_' + id).value = q.i[0]; wrap.querySelector('button.btn').click();
          return State.t[sid] ? 'ok' : 'beírós: ' + box.textContent;
        }, [key, j, t]);
        const kind = t.fo ? 'főfeladat' : t.dr ? 'rajz' : t.k ? (t.bug ? 'hibakereső' : 'kódolós') : t.pz ? 'sorbarendezős' : t.tr ? 'nyomkövetés' : t.oc ? 'ábra–kód' : t.o ? 'teszt' : 'beírós';
        if (r === 'ok') solved[kind] = (solved[kind] || 0) + 1; else bad(key + ' ' + (j + 1) + '. feladat (' + kind + '):', r);
      }
      if (!(await page.evaluate(k => isDone(k), y + '-' + i))) bad(y + '-' + i, 'a téma nem teljesíthető');
    }
  }
  console.log('  megoldva:', JSON.stringify(solved));
  if (overflow.length) bad('vízszintes görgetés telefonméreten:', overflow.join(', '));
};
