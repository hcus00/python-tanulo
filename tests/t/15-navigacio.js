/* A PyTanuló böngészős tesztje: Ugrás a leckén belül, keresés, mentés.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=navigacio). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- ugrás a leckén belül, keresés alcímre, .py mentés ---------- */
  section('Ugrás a leckén belül, keresés, mentés');
  const inView = (sel) => page.evaluate((q) => { const el = document.querySelector(q); if (!el) return null; const r = el.getBoundingClientRect(); return r.top > -5 && r.top < innerHeight * 0.6; }, sel);
  /* telefon: lenyíló ugrólista */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.evaluate(() => { curGrade = 12; lesson(2); });
  const nj = await page.evaluate(() => document.querySelectorAll('.ji').length);
  const ns = await page.evaluate(() => TOPICS['12-2'].s.length);
  const fo = await page.evaluate(() => TOPICS['12-2'].t.some(q => q.fo) ? 1 : 0);
  if (nj !== ns + 2 + fo) bad('ugrás: a lenyíló lista elemeinek száma ' + nj + ', várt ' + (ns + 2 + fo));
  await page.click('details.jump summary');
  await page.click('.ji >> text=Gyakorló feladatok');
  await page.waitForTimeout(900);
  if (!(await inView('#gyak'))) bad('ugrás: a Gyakorló feladatok szakaszhoz nem görgetett');
  await page.evaluate(() => scrollTo(0, 0));
  await page.click('details.jump summary');
  await page.click('.ji >> text=Programozz!');
  await page.waitForTimeout(900);
  if (!(await inView('#progr'))) bad('ugrás: a Programozz! szakaszhoz nem görgetett');
  /* asztali: oldalsáv alcímekkel */
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => { curGrade = 12; lesson(2); });
  const nsi = await page.evaluate(() => document.querySelectorAll('.toc .si').length);
  const fo2 = await page.evaluate(() => TOPICS['12-2'].t.some(q => q.fo) ? 1 : 0);
  if (nsi !== ns + 2 + fo2) bad('ugrás: az oldalsáv ugrópontjainak száma ' + nsi + ', várt ' + (ns + 2 + fo2));
  await page.click('.toc .si >> nth=4');
  await page.waitForTimeout(900);
  if (!(await inView('#sec-4'))) bad('ugrás: az oldalsáv alcímére nem görgetett');
  const cur = await page.evaluate(() => (document.querySelector('.si.cur') || {}).dataset && document.querySelector('.si.cur').dataset.t);
  if (cur !== 'sec-4') bad('ugrás: az oldalsáv nem jelzi az aktuális részt: ' + cur);
  /* a tartalomjegyzék összecsukható, és a választás megmarad */
  const w0 = await page.evaluate(() => document.querySelector('.toc').getBoundingClientRect().width);
  await page.click('#tocx');
  const t1 = await page.evaluate(() => ({ w: document.querySelector('.toc').getBoundingClientRect().width, off: document.querySelector('.layout').classList.contains('tocoff'), ex: document.getElementById('tocx').getAttribute('aria-expanded'), vis: [...document.querySelectorAll('.toc>:not(.tochd)')].some(e => e.offsetParent), mn: document.querySelector('.mn').getBoundingClientRect().width, ov: document.documentElement.scrollWidth > innerWidth }));
  if (!t1.off || t1.ex !== 'false' || t1.vis || t1.w > 80 || t1.w >= w0 / 2) bad('tartalomjegyzék: az összecsukás nem működik', JSON.stringify([w0, t1]));
  if (t1.ov) bad('tartalomjegyzék: összecsukva vízszintes görgetés van');
  await page.evaluate(() => { curGrade = 12; lesson(3); });
  if (!(await page.evaluate(() => document.querySelector('.layout').classList.contains('tocoff')))) bad('tartalomjegyzék: másik leckén nem marad összecsukva');
  await page.click('#tocx');
  if (await page.evaluate(() => document.querySelector('.layout').classList.contains('tocoff') || document.getElementById('tocx').getAttribute('aria-expanded') !== 'true')) bad('tartalomjegyzék: a kinyitás nem működik');
  /* keresés: a találat az alcímhez ugrik */
  await page.evaluate(() => home());
  await page.fill('#sq', 'continue');
  await page.waitForTimeout(300);
  await page.click('#sr .tp >> nth=0');
  await page.waitForTimeout(700);
  const hit = await page.evaluate(() => { const f = document.querySelector('.flash'); return f ? { t: f.textContent.slice(0, 60), top: Math.round(f.getBoundingClientRect().top) } : null; });
  if (!hit || !/continue/i.test(hit.t)) bad('keresés: nem a keresett alcímhez ugrott: ' + JSON.stringify(hit));
  else if (hit.top < -5 || hit.top > 400) bad('keresés: az alcím nincs a látható részen: ' + hit.top);
  /* az évfolyamgombokon nincs „évf.” felirat */
  await page.evaluate(() => home());
  const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('.tabs button')).map(b => b.textContent + '|' + b.getAttribute('aria-label')).join(','));
  if (/évf/.test(tabs.split(',').map(x => x.split('|')[0]).join(','))) bad('az évfolyamgombokon még szerepel az „évf.” felirat: ' + tabs);
  /* .py mentése */
  await page.evaluate(() => play());
  const [textHtml] = await Promise.all([page.waitForEvent('download'), page.click('text=Mentés .py fájlba')]);
  if (textHtml.suggestedFilename() !== 'program.py') bad('mentés: a fájl neve ' + textHtml.suggestedFilename());
  const txt = fs.readFileSync(await textHtml.path(), 'utf8');
  if (!/input\(/.test(txt) || !txt.endsWith('\n')) bad('mentés: a letöltött fájl tartalma hibás: ' + JSON.stringify(txt.slice(0, 60)));
  await page.setViewportSize({ width: 390, height: 844 });
};
