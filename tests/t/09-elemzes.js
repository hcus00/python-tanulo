/* A PyTanuló böngészős tesztje: Kódelemzés.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=elemzes). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4d. kódelemzés ---------- */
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
      Object.keys(TOPICS).forEach(k => TOPICS[k].t.forEach((t, j) => { if (!key && t.k && !t.bug && TOPICS[k].t.length) { key = k; jj = j; } }));
      const [y, i] = key.split('-').map(Number);
      delete State.t[qkey(key, jj)];   /* a feladatot a tesztsor korábban már megoldotta; megoldott feladat nem adható be újra */
      curGrade = y; lesson(i);
      const q = TOPICS[key].t[jj], box = document.getElementById('f_' + key + '-' + jj), rn = box.parentNode.querySelector('.rn');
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
};
