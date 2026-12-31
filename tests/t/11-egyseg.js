/* A PyTanuló böngészős tesztje: Egységes felület (Vissza gomb, címek, gombméretek).
 * A tests/run.js futtatja (résztesztként: npm test -- --only=egyseg). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4f2. egységes felület: oldalfej, Vissza gomb, méretek ---------- */
    section('Egységes felület (Vissza gomb, címek, gombméretek, túlcsordulás)');
    const VIEWS = [['awards()', 'home()'], ['info()', 'home()'], ['gloss()', 'refs()'], ['cheat()', 'refs()'], ['refs()', 'home()'], ['projects()', 'home()'], ["project('kocka')", 'projects()'], ['play()', 'home()'], ['exams()', 'home()'], ['exSetup(0)', 'exams()'], ['review()', 'home()']];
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
      curGrade = 9; lesson(1); o.l = !!document.querySelector('.fnav .fnb.hm[onclick="home()"]') && !document.querySelector('.mn .pback');
      return o;
    });
    if (!nav.p || !nav.h || !nav.e || !nav.l) bad('egységes felület: a Vissza gombok nem a várt oldalra visznek', JSON.stringify(nav));
    /* a fejléc és a Vissza gomb között telefonon is van hely; a Visszajelzés és a Nyomtatás gomb a cím mellett van */
    const hd = await page.evaluate(() => {
      /* telefonon a Vissza gomb lent lebeg (mint a leckék lapozója), a kártya és a fejléc között van hely */
      info(); const pb = document.querySelector('#v .pgb'), pbr = pb.getBoundingClientRect();
      const floating = getComputedStyle(pb).position === 'fixed' && pbr.bottom > innerHeight - 90 && pbr.bottom <= innerHeight;
      const gap = document.querySelector('#v .card').getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom;
      curGrade = 9; lesson(2); const fb = document.querySelector('#v .card .pgh h2.lt + .hact');
      const fbRow = fb && Math.abs(fb.getBoundingClientRect().top - document.querySelector('#v .card .pgh h2').getBoundingClientRect().top) < 20;
      cheat(); const pr = document.querySelector('#v .card .pgh .hact');
      return { floating, gap: Math.round(gap), fb: !!fb, fbRow, fbOld: !!document.querySelector('.fbp'), pr: !!pr && /print/i.test(pr.getAttribute('onclick')) };
    });
    if (!hd.floating || hd.gap < 12 || !hd.fb || !hd.fbRow || hd.fbOld || !hd.pr) bad('egységes felület: fejléc-távolság / cím melletti gombok hibásak', JSON.stringify(hd));
    /* az emojik helyén színes SVG ikonok vannak; színes gombon az ikon a gomb szövegszínét kapja */
    const ic = await page.evaluate(async () => {
      cheat(); await new Promise(r => setTimeout(r, 50));
      const t = document.querySelector('#v h2.pgt svg.ic.emo'), b = document.querySelector('#v .chkl svg.ic.emo'), bulb = b && getComputedStyle(b).color;
      home(); await new Promise(r => setTimeout(r, 50));
      const go = document.querySelector('#v .btn:not(.gh) svg.ic'), gb = go && go.closest('.btn');
      return { title: !!t, bulb, text: getComputedStyle(document.body).color,
        emoLeft: /[\u{1F300}-\u{1FAFF}]/u.test(document.getElementById('v').textContent), go: go ? getComputedStyle(go).color === getComputedStyle(gb).color : null };
    });
    if (!ic.title || !ic.bulb || ic.bulb === ic.text || ic.emoLeft || ic.go === false) bad('egységes felület: az ikonok nem színesek / maradt emoji', JSON.stringify(ic));
    /* a Vissza gomb minden aloldalon, minden szélességen teljesen a képernyőn van (a széles oldalakon is, pl. Feladatlap generátor) */
    const outs = [];
    for (const w of [390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      outs.push(...await page.evaluate(async (w) => {
        const o = [];
        for (const [n, f] of [['generátor', () => sheet()], ['információ', () => info()], ['szerkesztő', () => play()], ['érettségi', () => exSetup(0)], ['projekt', () => project('kocka')], ['eredmények', () => awards()]]) {
          f(); await new Promise(r => setTimeout(r, 150));
          const b = document.querySelector('#v .pgb .pback'), r = b && b.getBoundingClientRect();
          if (!r || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) o.push(w + ' ' + n + ': ' + (r ? [r.left, r.right, r.top, r.bottom].map(Math.round).join(',') : 'nincs'));
        }
        return o;
      }, w));
    }
    if (outs.length) bad('egységes felület: a Vissza gomb kilóg a képernyőről', outs.join(' | '));
    /* fejléc: a szintsáv elég hosszú, semmi nem lóg ki; a téma gomb a témának megfelelő ikont mutatja */
    for (const w of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 800 });
      const h = await page.evaluate(async () => { State.xp = 1370; updateHeader(); home(); await new Promise(r => setTimeout(r, 600));
        const vis = c => { const e = document.querySelector('#th .' + c); return e && getComputedStyle(e).opacity === '1'; };
        const r0 = { sw: document.documentElement.scrollWidth, bar: document.querySelector('#lv .lvbar').getBoundingClientRect().width, light: [vis('ths'), vis('thm')] };
        toggleTheme(); return new Promise(res => setTimeout(() => { r0.dark = [vis('ths'), vis('thm')]; r0.lbl = document.getElementById('th').getAttribute('aria-label'); toggleTheme(); setTimeout(() => res(r0), 600); }, 600)); });
      if (h.sw > w) bad('fejléc: vízszintesen kilóg', w + ' px: ' + h.sw);
      if (h.bar < 100) bad('fejléc: túl rövid a szintsáv', w + ' px: ' + Math.round(h.bar));
      const dk = await page.evaluate(() => document.documentElement.dataset.theme);
      if (!(h.light[0] !== h.light[1] && h.dark[0] !== h.dark[1] && h.light[0] !== h.dark[0])) bad('fejléc: a téma gomb ikonja nem követi a témát', JSON.stringify(h) + ' ' + dk);
      if (!/Váltás (világos|sötét) témára/.test(h.lbl)) bad('fejléc: a téma gomb felirata', h.lbl);
    }
    /* a lábléc rövid oldalon is alul van */
    await page.setViewportSize({ width: 1280, height: 900 });
    const ft = await page.evaluate(() => { review(); const f = document.querySelector('footer.site').getBoundingClientRect(); return innerHeight - f.bottom; });
    if (ft > 60) bad('egységes felület: a lábléc rövid oldalon nem az alján van (' + Math.round(ft) + ' px üres hely)');
    await page.evaluate(() => home());
};
