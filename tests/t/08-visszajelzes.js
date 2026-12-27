/* A PyTanuló böngészős tesztje: Visszajelzés ablak.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=visszajelzes). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4e. visszajelzés ablak ---------- */
    section('Visszajelzés ablak');
    await page.evaluate(() => { curGrade = 9; lesson(2); });
    const fb1 = await page.evaluate(async () => {
      const saved = [CFG.repo, CFG.mail]; CFG.repo = ''; CFG.mail = '';
      const key = Object.keys(TOPICS['9-2'].t).filter(j => TOPICS['9-2'].t[j].k)[0];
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
      CFG.mail = 'x:cm8pZUdm'; o.dec = fbMail();   /* a tools/mail_enc.py kimenete az a@b.hu címre */
      CFG.repo = saved[0]; CFG.mail = saved[1];
      return o;
    });
    if (!fb1.open || fb1.focus !== 'fbx') bad('visszajelzés: az ablak nem nyílik meg vagy nem a szövegmezőre kerül a fókusz', JSON.stringify(fb1));
    if (!/9\. évfolyam.*feladat \(azonosító: 9-2-/.test(fb1.where)) bad('visszajelzés: a hely leírása hibás:', fb1.where);
    if (!fb1.code) bad('visszajelzés: kódolós feladatnál nincs kód csatolása');
    if (fb1.dec !== 'a@b.hu') bad('visszajelzés: a kódolt e-mail-cím visszafejtése hibás:', fb1.dec);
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
};
