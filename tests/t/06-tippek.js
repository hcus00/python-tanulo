/* A PyTanuló böngészős tesztje: Lépcsőzetes tippek.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=tippek). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4c. lépcsőzetes tippek ---------- */
    section('Lépcsőzetes tippek');
    const r = await page.evaluate(async () => {
      const out = { few: [], steps: null };
      let hb = null, kd = null;
      Object.keys(TOPICS).forEach(key => TOPICS[key].t.forEach((t, j) => {
        if (!t.k) return;
        if (!t.hs || t.hs.length + 1 < 2) out.few.push(key + '-' + j);
        if (t.bug && !hb && t.hs && t.hs.some(h => h[0] === 'l')) hb = [key, j];
        if (!t.bug && !kd && t.hs && t.hs.some(h => h[0] === 'b')) kd = [key, j];
      }));
      const run = async ([key, j]) => {
        const [y, i] = key.split('-').map(Number);
        curGrade = y; lesson(i);
        const id = key + '-' + j, sid = qkey(key, j), q = TOPICS[key].t[j], titles = [];
        State.cb = 3; delete State.hu; delete State.w[sid]; delete State.t[sid]; delete State.ft[sid];
        for (let n = 0; n < 12; n++) {
          const b = document.querySelector('#tp_' + id + ' .tpb button');
          if (!b) break;
          b.click();
          titles.push(document.querySelector('#tp_' + id + ' .tpl .tpi:last-child b').textContent);
          if (n === 0 && State.hu && State.hu[sid]) return { err: 'az első (ingyenes) tipp is elvette a bónuszt' };
        }
        const sol = document.querySelector('#tp_' + id + ' .tpl .tpi:last-child pre');
        onCorrect(key, j);
        return { titles, last: sol && sol.textContent.trim() === q.m.replace(/'/g, '"').trim(), hu: !!(State.hu && State.hu[sid]), cb: State.cb, ft: !!State.ft[sid], btn: !!document.querySelector('#tp_' + id + ' .tpb button') };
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
};
