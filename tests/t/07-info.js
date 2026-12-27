/* A PyTanuló böngészős tesztje: Információ oldal.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=info). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4f. információ oldal ---------- */
    section('Információ oldal');
    const r = await page.evaluate(() => {
      const o = {};
      State.nv = '';
      home(); o.dot = !!document.querySelector('#mnb.nw');
      info(); o.firstTab = document.querySelector('.itabs button.on').id; o.seen = State.nv === NEWS[0].v;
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
};
