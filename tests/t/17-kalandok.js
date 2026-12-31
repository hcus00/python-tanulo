/* A PyTanuló böngészős tesztje: hangok, robot-labirintus, napi rejtvény, kivetítős kvíz, tanulási térkép, teknőc-fejezet.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=kalandok). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  section('Robot, napi rejtvény, kvíz, térkép');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base);
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();

  /* Shift+Tab / a ⇤ gomb: a sor elejéről csak a szóközöket veszi el, a kurzor a sorban marad (nem ugrik az előző sor végére) */
  const ut = await page.evaluate(() => {
    play(); const e = document.querySelector('.rn textarea'), id = e.closest('.rn').id, R = [];
    [['if x:\n    y = 1', 15], ['if x:\n    ', 10], ['a\nb', 3], ['a\n  b', 5], ['\n    x', 3]].forEach(([t, p]) => {
      e.value = t; e.focus(); e.setSelectionRange(p, p); rnQuick(id, 1); R.push(JSON.stringify([e.value, e.selectionStart]));
    });
    return R.join('|');
  });
  if (ut !== '["if x:\\ny = 1",11]|["if x:\\n",6]|["a\\nb",3]|["a\\nb",3]|["\\nx",1]') bad('visszaléptetés: hibás eredmény: ' + ut);
  /* hangok: alapból kikapcsolva, a menüből kapcsolható, a beállítás megmarad */
  const snd = await page.evaluate(() => { const a = SND.on; sndToggle(); const b = SND.on, c = localStorage.getItem('pyt-snd'); sndToggle(); sfx('ok'); return [a, b, c, SND.on]; });
  if (JSON.stringify(snd) !== '[false,true,"1",false]') bad('hangok: a kapcsoló hibás: ' + JSON.stringify(snd));

  /* robot: a pályák egymás után nyílnak, minden pálya mintamegoldása minden változaton célba ér */
  const lock = await page.evaluate(() => { robots(); return [...document.querySelectorAll('.rbc')].map(b => b.disabled ? 0 : 1).join(''); });
  if (lock !== '1000000000') bad('robot: kezdetben csak az első pálya legyen nyitva: ' + lock);
  const ids = await page.evaluate(() => ROBOT_LEVELS.map(l => l.id));
  for (const id of ids) {
    const r = await page.evaluate(async id => {
      RB.speed = 1; robotLevel(id);
      const lv = rbLevelById(id), rn = document.querySelector('.rn');
      if (!rn) return 'a pálya nem nyílt meg';
      rn.querySelector('textarea').value = lv.m; rnRun(rn.id);
      for (let k = 0; k < 600; k++) { await new Promise(r => setTimeout(r, 100)); if (/gd|bd/.test(document.getElementById('rbres').className)) break; }
      const res = document.getElementById('rbres');
      return /gd/.test(res.className) && rbStars(id) === 3 ? 'ok' : res.textContent + ' (csillag: ' + rbStars(id) + ')';
    }, id);
    if (r !== 'ok') bad('robot ' + id + ': a mintamegoldás nem ér célba:', r);
  }
  const rbx = await page.evaluate(() => [rbTotal(), ['rb1', 'rbx', 'rb3'].filter(k => !State.b[k]).join(',')]);
  if (rbx[0] !== ids.length * 3 || rbx[1]) bad('robot: csillagok / jelvények hibásak: ' + JSON.stringify(rbx));
  /* hibás program: falnak ütközik, nem jár csillag; a kezdőkód sem old meg semmit */
  const wr = await page.evaluate(async () => {
    State.rb = { r1: 3 }; robotLevel('r2'); const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'elore(10)'; rnRun(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (/bd|gd/.test(document.getElementById('rbres').className)) break; }
    return [document.getElementById('rbres').className, document.getElementById('rbres').textContent, rbStars('r2')];
  });
  if (!/bd/.test(wr[0]) || !/falnak/.test(wr[1]) || wr[2]) bad('robot: a falnak ütközés nem hibás eredmény: ' + JSON.stringify(wr));
  /* kevésbé tömör, de helyes megoldás: kevesebb csillag */
  const st = await page.evaluate(async () => {
    State.rb = {}; robotLevel('r1'); const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = 'elore()\nelore()\nbalra()\njobbra()\nelore()\nelore()'; rnRun(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (/bd|gd/.test(document.getElementById('rbres').className)) break; }
    return [document.getElementById('rbres').className, rbStars('r1')];
  });
  if (!/gd/.test(st[0]) || st[1] !== 1) bad('robot: a hosszú megoldás csillagszáma hibás: ' + JSON.stringify(st));

  /* napi rejtvény: dátumtól függ, de naponta állandó; megoldás után zárolt, sorozat számolódik */
  const dz = await page.evaluate(() => {
    const a = dzPick(9, '2026-01-01'), b = dzPick(9, '2026-01-01'), c = [1, 2, 3, 4, 5, 6, 7, 8].map(n => dzPick(9, '2026-01-0' + n).join()).filter((x, i, A) => A.indexOf(x) === i).length;
    const ok = dzPool(9).every(p => !TOPICS[p[0]].t[p[1]].k);
    return { same: a.join() === b.join(), vary: c, ok };
  });
  if (!dz.same || dz.vary < 4 || !dz.ok) bad('napi rejtvény: a sorsolás hibás: ' + JSON.stringify(dz));
  const dz2 = await page.evaluate(() => {
    State.dz = { d: yday(), n: 3, st: 3, best: 3, wd: '', y: 9 };
    const xp0 = State.xp; daily(9);
    const q = TOPICS[DZQ].t[0], wrap = document.getElementById('f_' + elemId(DZQ, 0)).parentNode;
    if (q.o) wrap.querySelector('button.o[data-i="' + q.a + '"]').click();
    else if (q.pz || q.tr) return 'váratlan feladattípus';
    else { document.getElementById('in_' + elemId(DZQ, 0)).value = q.i[0]; wrap.querySelector('button.btn').click(); }
    const r = [State.dz.st, State.dz.n, State.xp - xp0, dzSolvedToday()];
    daily(10);
    r.push(document.querySelectorAll('.dzg').length, /Ma már megoldottad/.test(document.getElementById('dznext').textContent));
    return JSON.stringify(r);
  });
  if (dz2 !== '[4,4,30,true,0,true]') bad('napi rejtvény: megoldás / sorozat / XP hibás: ' + dz2);
  /* a lecke-feladatok közé nem kerül be: a virtuális téma nem számít bele a haladásba */
  const dz3 = await page.evaluate(() => Object.keys(State.t).filter(k => /^0-1/.test(k) || k.indexOf('napi') >= 0).length);
  if (dz3) bad('napi rejtvény: bekerült a feladat-megoldások közé');

  /* kvíz: beállítás, indítás, megoldás, billentyűk */
  const qz = await page.evaluate(() => {
    localStorage.removeItem('pyt-qz'); quiz(); document.getElementById('qzn').value = '5'; qzStart();
    const o = { n: QZ.L.length, view: !!document.getElementById('qzv'), types: QZ.L.every(x => !x.q.k && (x.q.o || x.q.i)) };
    dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); o.rev = QZ.rev && !!document.querySelector('.qzop.ok, #qzans:not([hidden])');
    dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); o.i = QZ.i;
    dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); o.back = QZ.i;
    for (let k = 0; k < 12; k++) qzNext();
    o.end = !!document.querySelector('.qzend');
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); o.esc = !!document.getElementById('qzn');
    qzAll(false); qzStart(); o.err = !!document.getElementById('qzerr').textContent;
    return JSON.stringify(o);
  });
  if (qz !== '{"n":5,"view":true,"types":true,"rev":true,"i":1,"back":0,"end":true,"esc":true,"err":true}') bad('kvíz: hibás működés: ' + qz);

  /* térkép: nézetváltás megmarad, kész témák jelölve, következő téma kiemelve */
  const mp = await page.evaluate(() => {
    curGrade = 9; State.done = {}; State.t = {};
    State.done[tkey('9-0')] = 1;
    setHomeView('map');
    const n = document.querySelectorAll('.mnode').length, d = document.querySelectorAll('.mnode.d').length, cur = document.querySelector('.mnode.cur');
    const r = { n: n === topics(9).length, d, cur: cur && cur.querySelector('b').textContent, keep: localStorage.getItem('pyt-view') };
    cur.click(); r.les = !!document.querySelector('.lessonnav, .side');
    home(); r.again = !!document.querySelector('.map');
    setHomeView('list'); r.list = !document.querySelector('.map') && !!document.querySelector('.tgrid');
    return JSON.stringify(r);
  });
  if (mp !== '{"n":true,"d":1,"cur":"2","keep":"map","les":true,"again":true,"list":true}') bad('térkép: hibás működés: ' + mp);
  for (const w of [390, 1280]) {
    await page.setViewportSize({ width: w, height: 900 });
    const ov = await page.evaluate(() => { setHomeView('map'); return [document.documentElement.scrollWidth, innerWidth]; });
    if (ov[0] > ov[1]) bad('térkép: vízszintes görgetés ' + w + ' px szélesen');
    const ro = await page.evaluate(() => { State.rb = { r1: 3, r2: 3, r3: 3, r4: 3, r5: 3, r6: 3, r7: 3, r8: 3, r9: 3 }; robotLevel('r10'); return [document.documentElement.scrollWidth, innerWidth]; });
    if (ro[0] > ro[1]) bad('robot: vízszintes görgetés ' + w + ' px szélesen');
  }
  await page.evaluate(() => setHomeView('list'));
  /* fejléc: a napi rejtvény (pöttyel, amíg a mai nincs kész) és a hang gomb mindig a fejlécben; telefonon a logó és a szintjelző egy sorban,
     a lista/térkép váltó egyetlen gomb a kereső mellett */
  for (const w of [390, 1280]) {
    await page.setViewportSize({ width: w, height: 900 });
    const hd = await page.evaluate(() => {
      State.dz = { d: '', n: 0, st: 0, best: 0, wd: '', y: 9 }; updateHeader(); home();
      const vis = e => !!(e && e.offsetParent), hz = document.getElementById('hdz'), top = id => Math.round(document.querySelector(id).getBoundingClientRect().top);
      const lg = document.getElementById('logo').getBoundingClientRect(), lv = document.getElementById('lv').getBoundingClientRect();
      return JSON.stringify({ hdr: vis(hz) && vis(document.getElementById('snd')), dot: hz.classList.contains('nw'), side: !!document.querySelector('.side .dzb, .side .pk'),
        row: Math.abs((lg.top + lg.bottom) / 2 - (lv.top + lv.bottom) / 2) < 6, vtg: vis(document.querySelector('.vtg')), vsw: vis(document.querySelector('.vsw')) });
    });
    const want = '{"hdr":true,"dot":true,"side":false,"row":true,"vtg":' + (w < 560) + ',"vsw":' + (w >= 560) + '}';
    if (hd !== want) bad('fejléc (' + w + ' px): a gombok helye hibás: ' + hd);
  }
  /* hang gomb: az állapotot mutatja, kapcsol */
  const sb = await page.evaluate(() => { const b = document.getElementById('snd'), a = b.getAttribute('aria-pressed'); b.click(); const c = b.getAttribute('aria-pressed'); b.click(); return a + c + b.getAttribute('aria-pressed'); });
  if (sb !== 'falsetruefalse') bad('hang gomb: hibás állapot: ' + sb);
  /* a lista/térkép gomb vált */
  await page.setViewportSize({ width: 390, height: 900 });
  const vt = await page.evaluate(() => { setHomeView('list'); document.querySelector('.vtg').click(); const a = !!document.querySelector('.map'); document.querySelector('.vtg').click(); return a + ',' + !document.querySelector('.map'); });
  if (vt !== 'true,true') bad('lista/térkép gomb: nem vált: ' + vt);
  /* Segédletek: három bejárat, a Vissza gomb oda vezet vissza */
  const rf = await page.evaluate(() => { refs(); const n = document.querySelectorAll('.rfi').length; document.querySelectorAll('.rfi')[2].click(); const pk = /Puska/.test(document.querySelector('#v h2').textContent);
    const back = document.querySelector('.pgb button, .pgb .pback'); back.click(); return n + ',' + pk + ',' + /Segédletek/.test(document.querySelector('#v h2').textContent); });
  if (rf !== '3,true,true') bad('Segédletek: hibás: ' + rf);
  await page.setViewportSize({ width: 1280, height: 900 });

  /* teknőc-fejezet: külön fül, rajzfeladatnál a rossz rajz nem fogadható el */
  const tk = await page.evaluate(async () => {
    const o = { tab: GRADES.indexOf(13) >= 0, n: topics(13).length };
    curGrade = 13; lesson(1);
    o.tdr = document.querySelectorAll('.tdr canvas').length > 0;
    const j = TOPICS['13-1'].t.findIndex(q => q.dr), rn = document.getElementById('f_13-1-' + j).parentNode.querySelector('.rn');
    rn.querySelector('textarea').value = 'import turtle\nt = turtle.Turtle()\nt.forward(50)'; rnSync(rn.id); rnCheck(rn.id);
    for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').textContent) break; }
    o.bad = !/megegyezik/.test(rn.querySelector('.rres').textContent) && !!rn.querySelector('.tcmp') && !State.t[qkey('13-1', j)];
    return JSON.stringify(o);
  });
  if (tk !== '{"tab":true,"n":9,"tdr":true,"bad":true}') bad('teknőc: hibás működés: ' + tk);

  /* kabala és XP-bolt: a vásárlás nem csökkenti a szintet, a felület színe vált, a sorozatmentő megvédi a sorozatot */
  const sh = await page.evaluate(() => {
    const keep = JSON.stringify(State), o = {};
    State.xp = 900; State.so = {}; State.fz = 0; delete State.mo; save();
    const L0 = level(State.xp);
    shop(); o.items = document.querySelectorAll('.sit').length === SHOP.length;
    shopBuy('hat:sapka'); o.coins = coins(); o.wear = shopSt().e.hat === 'sapka' && level(State.xp) === L0 && State.xp === 900;
    shopBuy('hat:korona'); o.poor = !shopOwned('hat:korona') && coins() === 780;
    shopBuy('acc:lila'); o.acc = document.documentElement.dataset.acc === 'lila';
    shopWear('acc:lila', 0); o.accOff = !document.documentElement.dataset.acc;
    /* sorozatmentő: egy kihagyott nap után a sorozat megmarad, a mentő elfogy */
    shopBuy('use:fz'); const d = new Date(); d.setDate(d.getDate() - 2); State.sd = today(d); State.st = 5;
    o.alive = streak() === 5; touch(); o.fz = State.st === 6 && State.fz === 0 && State.sd === today();
    State.sd = today(d); State.st = 5; o.dead = streak() === 0;
    /* kabala: a kezdőlapon köszön, az Eredményeknél beállítható, kikapcsolható */
    home(); o.home = !!document.querySelector('.mhome svg.msc');
    awards(); o.card = !!document.querySelector('#msc svg.msc') && !!document.querySelector('#msc button[onclick="shop()"]');
    mscToggle(false); home(); o.off = !document.querySelector('.mhome');
    o.stages = [1, 3, 6, 10].map(L => mscStage(L)).join('');
    const k = JSON.parse(keep); Object.keys(State).forEach(x => delete State[x]); Object.assign(State, k); save(); accApply();
    return JSON.stringify(o);
  });
  if (sh !== '{"items":true,"coins":780,"wear":true,"poor":true,"acc":true,"accOff":true,"alive":true,"fz":true,"dead":true,"home":true,"card":true,"off":true,"stages":"0123"}')
    bad('kabala / XP-bolt: hibás működés: ' + sh);
  /* puska nyomtatás: kézzel összerakott oldalak, minden blokk pontosan egyszer */
  const ch = await page.evaluate(() => { cheat(12); cheatLayout(); const n = document.querySelectorAll('.cheat .chg .chs').length, m = document.querySelectorAll('#chp .chs').length, p = document.querySelectorAll('#chp .chpp').length; return n + ',' + (m === n) + ',' + (p >= 2); });
  if (!/^\d+,true,true$/.test(ch)) bad('puska nyomtatás: hibás oldalak: ' + ch);
};
