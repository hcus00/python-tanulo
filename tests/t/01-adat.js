/* A PyTanuló böngészős tesztje: Az adatok szerkezete és a mentett haladás átírása.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=adat). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  {
  /* ---------- 1. az adatok szerkezete ---------- */
  section('Az adatok szerkezete');
  const data = await page.evaluate(() => {
    const out = [], keys = Object.keys(FLOWCHARTS);
    for (const y of [9, 10, 11, 12]) {
      for (let i = 0; TOPICS[y + '-' + i]; i++) {
        const e = TOPICS[y + '-' + i], w = y + '-' + i;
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
    return { problems: out, topics: Object.keys(TOPICS).length, exams: EX.length };
  });
  data.problems.forEach(p => bad(p));
  console.log('  témák:', data.topics, ', érettségi feladatsorok:', data.exams);
  }

  {
  /* ---------- 1b. a régi mentett haladás átírása az új fejezetsorrendre ---------- */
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
    const ms = await mp.evaluate(() => JSON.parse(JSON.stringify(State)));
    const want2 = await mp.evaluate('(' + toStable.toString() + ')(' + JSON.stringify(c.want) + ')');
    for (const k of ['done', 't', 'w', 'ft', 'pt', 'hu']) {
      if (!want2[k]) continue;
      const got = Object.keys(ms[k] || {}).sort().join(','), exp = want2[k].slice().sort().join(',');
      if (got !== exp) bad('haladás-átírás (' + c.nev + '): State.' + k + ' = [' + got + '], várt: [' + exp + ']');
    }
    if (ms.w[want2.wc[0]] !== want2.wc[1]) bad('haladás-átírás (' + c.nev + '): a hibaszámláló nem maradt meg');
    if (ms.mv !== 5) bad('haladás-átírás (' + c.nev + '): State.mv nem 5');
    /* a stabil kulcsok a mostani tananyagban is létező feladatokra mutatnak */
    const lost = await mp.evaluate(() => Object.keys(State.t).filter(k => !qpos(k)).concat(Object.keys(State.done).filter(k => !tpos(k))));
    if (lost.length) bad('haladás-átírás (' + c.nev + '): ismeretlen kulcsok az átírás után:', lost.join(', '));
    await mp.reload();
    const ms2 = await mp.evaluate(() => JSON.stringify(State.t) + JSON.stringify(State.done));
    if (ms2 !== JSON.stringify(ms.t) + JSON.stringify(ms.done)) bad('haladás-átírás (' + c.nev + '): újratöltés után másodszor is átírta');
    await mctx.close();
  }
  }
};
