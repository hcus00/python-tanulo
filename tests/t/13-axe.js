/* A PyTanuló böngészős tesztje: Akadálymentesség (axe).
 * A tests/run.js futtatja (résztesztként: npm test -- --only=axe). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  if (!AXE) return;
  /* ---------- 5. akadálymentesség (axe) ---------- */
    section('Akadálymentesség (axe)');
    const views = [
      ['témalista', () => home()], ['lecke', () => { curGrade = 9; lesson(9); }], ['kódszerkesztő', () => play()],
      ['10. évfolyam lecke', () => { curGrade = 10; lesson(6); }], ['11. évfolyam lecke', () => { curGrade = 11; lesson(2); }],
      ['eredmények', () => awards()], ['XP-bolt', () => { State.xp = Math.max(State.xp, 300); shop(); }], ['XP-bolt, lila felület', () => { shopSt().e.acc = 'lila'; accApply(); shop(); }], ['puska', () => { shopSt().e.acc = ''; accApply(); cheat(9); }], ['információ', () => info('sze')], ['feladatlap generátor', () => sheet()], ['információ – újdonságok', () => info('uj')], ['visszajelzés ablak', () => fbOpen('9-2-0')], ['érettségi lista', () => exams()], ['érettségi indítás', () => exSetup(0)], ['érettségi feladat', () => exRun(0)],
      ['térkép', () => { curGrade = 9; State.done[tkey('9-0')] = 1; setHomeView('map'); }], ['robot-pályák', () => robots()], ['robot-pálya', () => robotLevel('r1')],
      ['napi rejtvény', () => daily(9)], ['kvíz beállítás', () => quiz()], ['kvíz kérdés', () => { quiz(); qzStart(); }], ['kvíz megoldás', () => { quiz(); qzStart(); qzReveal(); }],
      ['teknőc lecke', () => { curGrade = 13; lesson(1); }], ['főfeladat', () => { localStorage.removeItem('pyt-view'); curGrade = 9; lesson(9); }]
    ];
    for (const th of ['light', 'dark']) {
      for (const [name, fn] of views) {
        await page.evaluate(th => { document.documentElement.dataset.theme = th; }, th);
        await page.evaluate(`(${fn.toString()})()`);
        /* az átmeneti értesítések (toast, ünneplő kártyák) be- és kiúszás közben félig átlátszók, ezért mérés előtt eltüntetjük őket:
           a kontrasztjuk teljesen látható állapotban rendben van, az elhalványuló szöveget viszont az axe hibának mérné */
        await page.evaluate(() => {
          const t = document.getElementById('toast'); t.style.transition = 'none'; t.className = ''; t.textContent = '';
          celQueue.length = 0; const a = document.getElementById('ach'); if (a) a.innerHTML = '';
        });
        await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE }).catch(() => {});
        const res = await page.evaluate(async () => {
          const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
          return r.violations.map(v => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 4).map(n => n.target.join(' ') + ' – ' + ((n.any[0] || n.all[0] || n.none[0] || {}).message || v.help).slice(0, 110)).join(' || '));
        });
        res.forEach(v => bad('axe [' + name + ', ' + th + ']', v));
      }
    }
    /* az ünneplő kártya teljesen látható állapotban (a beúszás után) */
    for (const th of ['light', 'dark']) {
      await page.evaluate(th => { document.documentElement.dataset.theme = th; home(); celebrate({ i: '🏆', t: 'Új jelvény: próba', s: 'Ellenőrző kártya', big: true }); }, th);
      await page.waitForTimeout(900);
      const res = await page.evaluate(async () => {
        const r = await axe.run('#ach', { runOnly: { type: 'tag', values: ['wcag2aa'] } });
        return r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 2).map(n => ((n.any[0] || n.all[0] || n.none[0] || {}).message || v.help).slice(0, 110)).join(' || '));
      });
      res.forEach(v => bad('axe [ünneplő kártya, ' + th + ']', v));
      await page.evaluate(() => { celQueue.length = 0; document.getElementById('ach').innerHTML = ''; });
    }
};
