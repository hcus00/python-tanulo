/* A PyTanuló böngészős tesztje: Szerkesztő: billentyűzet, gyorsbillentyűk, bemenet.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=szerkeszto). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4b. szerkesztő: billentyűzet és telefonos gyorsbillentyűk ---------- */
    section('Szerkesztő: billentyűzet, gyorsbillentyűk');
  {
    /* a Futtatás kiírja a beolvasott értéket is (mint egy konzol), az ellenőrzés viszont a valódi Python kimenetével hasonlít */
    const code = 'x = input("Neved: ")\nprint("Szia", x)';
    const [plain, echo] = await page.evaluate(async c => { const a = await pyRun(c, 'Anna'), b = await pyRun(c, 'Anna', null, true); return [a.out, b.out]; }, code);
    if (plain !== 'Neved: Szia Anna\n') bad('az ellenőrző futtatás kimenete megváltozott:', JSON.stringify(plain));
    if (echo !== 'Neved: Anna\nSzia Anna\n') bad('a Futtatás nem írja ki a beolvasott értéket új sorban:', JSON.stringify(echo));
  }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; play(); });
    const ta = page.locator('.rn textarea').first();
    const val = () => page.evaluate(() => document.querySelector('.rn textarea').value);
    const set = async (v) => { await page.evaluate(v => { const t = document.querySelector('.rn textarea'); t.value = v; rnSync(document.querySelector('.rn').id); t.focus(); t.setSelectionRange(v.length, v.length); }, v); };
    await set('if x:'); await page.keyboard.press('Enter');
    if ((await val()) !== 'if x:\n    ') bad('az Enter nem tartja meg a behúzást:', JSON.stringify(await val()));
    await page.keyboard.type('pass'); await page.keyboard.press('Shift+Tab');
    if ((await val()) !== 'if x:\npass') bad('a Shift+Tab nem lépteti vissza a sort:', JSON.stringify(await val()));
    await page.keyboard.press('Tab');
    if ((await val()) !== 'if x:\npass    ') bad('a Tab nem ad behúzást:', JSON.stringify(await val()));
    await page.keyboard.press('Control+z');
    if ((await val()) === 'if x:\npass    ') bad('a Ctrl+Z nem vonja vissza a behúzást');
    await page.keyboard.press('Escape'); await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement.tagName === 'TEXTAREA' && document.activeElement.getAttribute('aria-label') === 'Python-kód')) bad('az Esc + Tab nem lép ki a szerkesztőből (billentyűzet-csapda)');
    await set('print');
    const qk = page.locator('.rn .qk button');
    if (!(await qk.first().isVisible())) bad('a gyorsbillentyű-sor nem látszik telefonméreten');
    await page.click('.rn .qk button[aria-label="zárójelpár"]');
    if ((await val()) !== 'print()' || (await page.evaluate(() => document.querySelector('.rn textarea').selectionStart)) !== 6) bad('a zárójelpár gomb hibás:', JSON.stringify(await val()));
    await page.evaluate(() => { const t = document.querySelector('.rn textarea'); t.value = 'x + 1'; t.setSelectionRange(0, 5); });
    await page.click('.rn .qk button[aria-label="zárójelpár"]');
    if ((await val()) !== '(x + 1)') bad('a zárójelpár gomb nem veszi körbe a kijelölést:', JSON.stringify(await val()));
    await page.evaluate(() => { const t = document.querySelector('.rn textarea'); t.value = 'a\nb'; t.setSelectionRange(0, 3); });
    await page.click('.rn .qk button[aria-label="Behúzás"]');
    if ((await val()) !== '    a\n    b') bad('a behúzás gomb több sort nem húz be:', JSON.stringify(await val()));
    await page.click('.rn .qk button[aria-label="Visszaléptetés"]');
    if ((await val()) !== 'a\nb') bad('a visszaléptetés gomb hibás:', JSON.stringify(await val()));
    await page.evaluate(() => { curGrade = 9; lesson(2); });
    await page.waitForTimeout(150);
    const nav = await page.evaluate(() => [document.activeElement.id, document.title]);
    if (nav[0] !== 'v' || !/Változók/.test(nav[1])) bad('oldalváltás után a fókusz vagy az oldalcím hibás:', JSON.stringify(nav));
    const hasKb = await page.evaluate(() => document.querySelector('.rn textarea').getAttribute('aria-describedby') && !!document.getElementById(document.querySelector('.rn textarea').getAttribute('aria-describedby')));
    if (!hasKb) bad('a szerkesztőhöz nincs billentyűzet-súgó');
    /* a Bemenet mezőből olvas; ha kevés az érték, érthető hibaüzenetet kapsz */
    await page.evaluate(() => { play(); const r = document.querySelector('.rn'); r.querySelector('textarea').value = 'a = input("A: ")\nb = input("B: ")\nprint(a, b)'; rnSync(r.id); r.querySelector('.rin').value = 'x'; rnRun(r.id); });
    await page.waitForFunction(() => /Nincs több bemenet/.test(document.querySelector('.rn .rout').textContent), null, { timeout: 20000 });
    if (await page.evaluate(() => !!document.querySelector('.rn .rout input'))) bad('a konzolban beviteli mező jelent meg (a bemenetet a Bemenet mező adja)');
};
