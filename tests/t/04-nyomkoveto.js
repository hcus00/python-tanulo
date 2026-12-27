/* A PyTanuló böngészős tesztje: Nyomkövető és hibamagyarázó.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=nyomkoveto). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4. nyomkövető, hibamagyarázó ---------- */
  section('Nyomkövető és hibamagyarázó');
  await page.evaluate(() => play());
  const tr = await page.evaluate(async () => {
    const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'x = 1\nfor i in range(3):\n    x *= 2\nprint(x)'; rnSync(rn.id); rnTrace(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rtr').innerHTML) break; }
    rnTr(rn.id, 99);
    return rn.querySelector('.rtr').innerText.replace(/\s+/g, ' ');
  });
  if (!/A program véget ért/.test(tr) || !/x 8/.test(tr)) bad('a nyomkövető nem a várt eredményt adja:', tr.slice(0, 200));
  {
    /* valódi egérkattintásokkal: a gomb nem ugrál a fókusz változásától, minden kattintás lépést jelent, a csúszka is működik */
    await page.evaluate(() => rnTr(document.querySelector('.rn').id, 0));
    const btn = page.locator('.rn .trb .btn', { hasText: 'Következő' }).first();
    const ys = [(await btn.evaluate(e => e.getBoundingClientRect().top + scrollY))];
    await page.locator('.rn textarea').first().click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await btn.click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await page.locator('.rn .trb .btn[aria-label="Előző lépés"]').first().click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    await btn.click(); await btn.click(); ys.push((await btn.evaluate(e => e.getBoundingClientRect().top + scrollY)));
    const tn = await page.locator('.rn .tn').first().innerText();
    if (!/^3 \//.test(tn)) bad('a nyomkövető gombjai nem minden kattintásra léptek:', tn);
    if (new Set(ys.map(Math.round)).size !== 1) bad('a nyomkövető gombja elmozdul kattintás közben:', ys.join(', '));
    await page.locator('.rn .tr input[type=range]').first().fill('5');
    const tn2 = await page.locator('.rn .tn').first().innerText();
    if (!/^6 \//.test(tn2)) bad('a nyomkövető csúszkája nem léptet:', tn2);
  }
  const he = await page.evaluate(async () => {
    const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'print(nev)'; rnSync(rn.id); rnRun(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').textContent) break; }
    return rn.querySelector('.rres').innerText;
  });
  if (!/nev/.test(he) || !/változó/.test(he)) bad('a hibamagyarázó nem ad magyar magyarázatot:', he.slice(0, 200));
};
