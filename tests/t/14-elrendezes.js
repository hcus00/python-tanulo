/* A PyTanuló böngészős tesztje: Elrendezés különböző képernyőméreteken.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=elrendezes). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 5b. reszponzív elrendezés ---------- */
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
      await page.evaluate(() => { curGrade = 10; lesson(6); });
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const ov = await page.evaluate(() => { const n = document.querySelector('.fnav'), f = document.querySelector('footer.site'); if (!n) return null; const a = n.getBoundingClientRect(), b = f.getBoundingClientRect(); return a.bottom > b.top + 1 && a.top < b.bottom - 1; });
      if (ov) bad('a lebegő gombok takarják a láblécet');
      /* a csúszka az oldal saját stílusát követi, nem a böngészőét */
      const ap = await page.evaluate(() => { const i = document.createElement('input'); i.type = 'range'; document.body.appendChild(i); const a = getComputedStyle(i).appearance; i.remove(); return a; });
      if (ap !== 'none') bad('a csúszka a böngésző alapmegjelenését használja:', ap);
    }
    const views = [
      ['témalista', () => { curGrade = 9; home(); }], ['lecke', () => { curGrade = 10; lesson(6); }], ['kódolós lecke', () => { curGrade = 11; lesson(6); }],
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
            mainW: (q('#v>.card') || q('#v')).getBoundingClientRect().width, backFloat: q('#v.sub>.pgb') ? getComputedStyle(q('#v>.pgb')).position === 'fixed' && q('#v>.pgb').getBoundingClientRect().bottom > innerHeight - 90 : null };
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
        if (name === 'eredmények' && !r.backFloat) bad('elrendezés', id + 'a Vissza gomb nem lent lebeg');
        if (name === 'lecke' && r.tocShown && !(await page.evaluate(() => { const b = document.querySelector('.fnav .fnb.hm'); return b && b.offsetParent && !document.querySelector('.toc .back'); }))) bad('elrendezés', id + 'az Összes téma gomb nem a lebegő lapozón van');
        if (name === 'eredmények' && r.mainW > 981) bad('elrendezés', id + 'az eredmények oldal túl széles: ' + r.mainW);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
};
