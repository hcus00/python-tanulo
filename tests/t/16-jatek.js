/* A PyTanuló böngészős tesztje: Lebegő gombok és játékosítás.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=jatek). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- lebegő lépegetés, játékosítás ---------- */
  section('Lebegő gombok és játékosítás');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  /* szintek */
  const lv = await page.evaluate(() => [level(0), level(49), level(50), level(149), level(150), lvInfo().name, lvName(40)]);
  if (lv.join() !== '1,1,2,2,3,Újonc,Python-legenda') bad('játék: a szintek számítása hibás: ' + lv.join());
  /* lebegő gombok */
  await page.evaluate(() => { curGrade = 9; lesson(1); });
  const fn = await page.evaluate(() => { const e = document.querySelector('.fnav'); if (!e) return null; const r = e.getBoundingClientRect(); return { pos: getComputedStyle(e).position, n: document.querySelectorAll('.fnav').length, b: Math.round(innerHeight - r.bottom), txt: e.querySelector('.fnp').textContent }; });
  if (!fn) bad('lebegő gombok: nincs .fnav');
  else {
    if (fn.pos !== 'fixed' || fn.n !== 1) bad('lebegő gombok: nem rögzített vagy nem egyetlen darab: ' + JSON.stringify(fn));
    if (fn.b < 0 || fn.b > 60) bad('lebegő gombok: nem a képernyő alján van: ' + fn.b);
    if (!/^2 \/ \d+$/.test(fn.txt)) bad('lebegő gombok: a sorszám felirata ' + fn.txt);
  }
  await page.evaluate(() => scrollTo(0, 3000));
  await page.click('.fnb.nx');
  const li = await page.evaluate(() => document.querySelector('.fnp').textContent);
  if (!/^3 \//.test(li)) bad('lebegő gombok: a Következő nem a 3. leckére vitt: ' + li);
  await page.click('.fnb.pv');
  if (!/^2 \//.test(await page.evaluate(() => document.querySelector('.fnp').textContent))) bad('lebegő gombok: az Előző nem a 2. leckére vitt');
  await page.evaluate(() => { curGrade = 9; lesson(0); });
  if (await page.evaluate(() => !!document.querySelector('.fnb.pv'))) bad('lebegő gombok: az első leckén van Előző gomb');
  await page.evaluate(() => { curGrade = 9; lesson(2); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { const t = document.querySelector('#v textarea, #v input.o'); if (t) t.focus(); });
  if (!(await page.evaluate(() => document.body.classList.contains('typing')))) bad('lebegő gombok: gépeléskor nem bújnak el');
  await page.evaluate(() => { document.activeElement.blur(); });
  if (await page.evaluate(() => document.body.classList.contains('typing'))) bad('lebegő gombok: a gépelés után nem jönnek vissza');
  /* XP-bónuszok: elsőre helyes, majd hibás kísérlet utáni helyes */
  await page.evaluate(() => { curGrade = 9; lesson(2); });
  const sol = (j) => page.evaluate((j) => { const q = TOPICS['9-2'].t[j], b = document.getElementById('f_9-2-' + j).parentNode.querySelector('.o[data-i="' + q.a + '"]'); b.click(); return State.xp; }, j);
  const js = await page.evaluate(() => { const o = []; TOPICS['9-2'].t.forEach((t, i) => { if (t.o && !t.oc && o.length < 3) o.push(i); }); return o; });
  const xp0 = await page.evaluate(() => State.xp);
  const xp1 = await sol(js[0]);
  if (xp1 - xp0 !== 15) bad('játék: az elsőre helyes feladat XP-je ' + (xp1 - xp0) + ', várt 15');
  if (!(await page.evaluate(() => State.ft[qkey('9-2', 0)] || Object.keys(State.ft).length === 1))) bad('játék: nem jegyezte fel az elsőre megoldást');
  await page.evaluate((j) => { const q = TOPICS['9-2'].t[j], bs = document.getElementById('f_9-2-' + j).parentNode.querySelectorAll('.o'); [...bs].find(x => +x.dataset.i !== q.a).click(); }, js[1]);
  if ((await page.evaluate(() => State.cb)) !== 0) bad('játék: a hibás válasz nem szakította meg a kombót');
  const xp2 = await sol(js[1]);
  if (xp2 - xp1 !== 10) bad('játék: a hiba utáni helyes válasz XP-je ' + (xp2 - xp1) + ', várt 10');
  /* napi cél és jelvények */
  await page.evaluate(() => { State.gl = 1; State.dg = { d: today(), n: 0, got: 0 }; });
  const xp3 = await sol(js[2]);
  const st = await page.evaluate(() => ({ got: State.dg.got, gc: State.gc, b: !!State.b.dg1, ach: document.querySelectorAll('#ach .acd').length, first: !!State.b.elso }));
  if (!st.got || st.gc !== 1 || !st.b) bad('játék: a napi cél nem teljesült: ' + JSON.stringify(st));
  if (xp3 - xp2 < 30) bad('játék: a napi cél jutalma hiányzik: ' + (xp3 - xp2));
  if (!st.first) bad('játék: az Első lépés jelvény nem járt');
  await page.waitForTimeout(400);
  if ((await page.evaluate(() => document.querySelectorAll('#ach .acd').length)) < 1) bad('játék: nem jelent meg ünneplő kártya');
  /* eredmények és témalista */
  await page.evaluate(() => awards());
  if (!(await page.evaluate(() => document.querySelector('.lvcard') && document.querySelectorAll('#v .bdg .bg').length >= BADGES.length))) bad('játék: az eredmények oldal hibás');
  await page.evaluate(() => home());
  if (await page.evaluate(() => !!document.querySelector('.dash'))) bad('játék: a témalistán nem jelenhet meg a haladás-összesítő');
  for (const y of [9, 10, 11, 12]) {
    await page.evaluate((y) => { curGrade = y; home(); }, y);
    await page.waitForTimeout(80);
    const ti = await page.evaluate(() => document.title);
    if (ti !== 'PyTanuló – Python és algoritmizálás') bad('oldalcím: a témalistán nem állandó (' + y + '): ' + ti);
  }
  await page.evaluate(() => awards()); await page.waitForTimeout(80);
  if (!/^Eredmények – PyTanuló$/.test(await page.evaluate(() => document.title))) bad('oldalcím: az eredményeknél: ' + await page.evaluate(() => document.title));
  /* a 4. lépés előtti állapot (hiányzó új mezők) nem okozhat hibát */
  await page.evaluate(() => { localStorage.setItem('pyt', JSON.stringify({ xp: 40, done: {}, t: {}, w: {}, b: {}, mv: 4 })); });
  await page.reload();
  if (await page.evaluate(() => typeof State.ft !== 'object' || typeof State.dg !== 'object')) bad('játék: a régi mentésből hiányoznak az új mezők');
  await page.evaluate(() => { curGrade = 9; lesson(2); });
  await page.evaluate(() => { const q = TOPICS['9-2'].t, j = q.findIndex(t => t.o && !t.oc); document.getElementById('f_9-2-' + j).parentNode.querySelector('.o[data-i="' + q[j].a + '"]').click(); });
  if ((await page.evaluate(() => State.xp)) < 40 + 10) bad('játék: a régi mentéssel nem működik az XP-szerzés');
  /* egy feladat csak egyszer adható be: újra beadva nem jár XP, az Ismétlőben egyszer +5, utána ott is lezárul */
  const spam = await page.evaluate(() => {
    const out = {}; curGrade = 9; lesson(3);
    const P = '9-3', T = TOPICS[P].t, jt = T.findIndex(t => t.o && !t.oc && t.o.length >= 3);
    const w = () => document.getElementById('f_' + P + '-' + jt).parentNode;
    const good = () => w().querySelector('.o[data-i="' + T[jt].a + '"]').click();
    const wrong = () => { const b = [...w().querySelectorAll('.o')].find(x => +x.dataset.i !== T[jt].a && !x.disabled); if (b) b.click(); return !!b; };
    let x0 = State.xp; wrong(); good(); out.first = State.xp - x0;
    x0 = State.xp; out.wrongAfter = wrong(); good(); good(); out.again = State.xp - x0;
    review(); out.inReview = !!document.getElementById('f_' + P + '-' + jt);
    x0 = State.xp; wrong(); good(); out.rev = State.xp - x0;
    x0 = State.xp; out.wrongAfterRev = wrong(); good(); out.rev2 = State.xp - x0;
    review(); out.inReview2 = !!document.getElementById('f_' + P + '-' + jt);
    lesson(3); out.locked = w().classList.contains('locked') && /már megoldottad/.test(document.getElementById('f_' + P + '-' + jt).textContent);
    return out;
  });
  if (!(spam.first > 0) || spam.wrongAfter || spam.again !== 0 || !spam.inReview || spam.rev !== 5 || spam.wrongAfterRev || spam.rev2 !== 0 || spam.inReview2 || !spam.locked)
    bad('játék: egy feladattal többször is lehet XP-t szerezni, vagy nem zárul le', JSON.stringify(spam));
  await page.setViewportSize({ width: 390, height: 844 });
};
