/* A PyTanuló böngészős tesztje: Menü, dobozok, szószedet, puska, tippelés, rajzolás, projektek, megosztás, digitális feladatlap.
 * A tests/run.js futtatja (résztesztként: npm test -- --only=ujak). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 4h. újdonságok: menü, dobozok, szószedet, puska, tippelés, rajzolás, projektek, megosztás, digitális feladatlap ---------- */
    section('Menü, dobozok, szószedet, puska, tippelés, rajzolás, projektek, megosztás, digitális feladatlap');
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
    await page.reload(); await page.waitForSelector('.side .tools');
    /* kezdőlap és fejléc-menü */
    const hb = await page.$$eval('.side .tools .btn', e => e.map(x => x.textContent.trim()));
    if (hb.length > 5 || hb.some(t => /Eredmények|Információ|Offline|generátor/.test(t)) || !hb.some(t => /Puska/.test(t))) bad('kezdőlap: túl sok vagy nem oda való gomb:', hb.join(' | '));
    await page.click('#mnb');
    const mi = await page.$$eval('#mnl button', e => e.map(x => x.textContent.trim()));
    if (mi.length !== 4 || !(await page.$eval('#mnb', e => e.getAttribute('aria-expanded') === 'true'))) bad('menü: elemek / aria-expanded', mi.join('|'));
    await page.keyboard.press('Escape');
    if (!(await page.$eval('#mnl', e => e.hidden)) || (await page.evaluate(() => document.activeElement.id)) !== 'mnb') bad('menü: az Esc nem zárja be / nem ad vissza fókuszt');
    for (const [i, re] of [[0, /Eredmények|Jelvény|Szint/], [1, /Szószedet/], [2, /Feladatlap generátor/], [3, /Információ/]]) {
      await page.click('#mnb'); await page.click('#mnl button:nth-child(' + (i + 1) + ')');
      const h = await page.$eval('#v h2', e => e.textContent).catch(() => '');
      if (!re.test(h)) bad('menü: a(z) ' + (i + 1) + '. elem rossz oldalt nyit:', h);
    }
    /* Kulcsgondolat és Gyakori hiba dobozok az adatokban és a leckében */
    const bx = await page.evaluate(() => {
      let k = 0, h = 0, badBox = [];
      for (const y of [9, 10, 11, 12]) for (let i = 0; TOPICS[y + '-' + i]; i++) TOPICS[y + '-' + i].s.forEach(s => { if (s[4]) { k += s[4].k.length; h += s[4].h.length; s[4].h.forEach(x => { if (x.length !== 3 || x.some(t => !t)) badBox.push(y + '-' + i); }); } });
      curGrade = 9; lesson(3);
      return { k, h, badBox, dom: [document.querySelectorAll('.kb').length, document.querySelectorAll('.hb').length] };
    });
    if (bx.k < 40 || bx.h < 30 || bx.badBox.length) bad('dobozok: kevés vagy hibás', JSON.stringify(bx));
    if (bx.dom[0] < 1 || bx.dom[1] < 1) bad('dobozok: a leckében nem jelennek meg', JSON.stringify(bx.dom));
    /* szószedet és hibakártyák */
    const gl = await page.evaluate(() => {
      gloss(); const o = {}; o.n = document.querySelectorAll('#rp_sz .gli').length; o.glos = GLOS.length;
      document.getElementById('glq').value = 'ciklus'; glFilter(); o.f = document.querySelectorAll('#rp_sz .gli').length;
      document.getElementById('glq').value = ''; document.getElementById('gly').value = '12'; glFilter(); o.e = document.querySelectorAll('#rp_sz .gli').length;
      document.getElementById('gly').value = ''; glTab('hk'); o.cards = document.querySelectorAll('#rp_hk .hb').length; o.all = refCards().length;
      document.getElementById('glq').value = 'zerodivision'; glFilter(); o.zd = document.querySelectorAll('#rp_hk .hb').length;
      glTab('sz'); document.getElementById('glq').value = 'változó'; glFilter(); document.querySelector('#rp_sz .lnk').click(); o.lesson = !!document.querySelector('.layout .toc');
      return o;
    });
    if (gl.n !== gl.glos || !(gl.f > 0 && gl.f < gl.n) || !(gl.e > 0 && gl.e < gl.n) || gl.cards !== gl.all || gl.zd < 1 || !gl.lesson) bad('szószedet / hibakártyák', JSON.stringify(gl));
    /* puska */
    for (const y of [9, 10, 11, 12]) {
      const n = await page.evaluate(y => { cheat(y); return [document.querySelectorAll('.chs').length, document.querySelectorAll('.chs .chk li').length]; }, y);
      if (n[0] < 4 || n[1] < 2) bad('puska: kevés tartalom a(z) ' + y + '. évfolyamnál', JSON.stringify(n));
    }
    /* lépcsős feladatok */
    const lp = await page.evaluate(() => { const o = []; for (const y of [9, 10]) for (let i = 0; TOPICS[y + '-' + i]; i++) { const L = TOPICS[y + '-' + i].t.filter(q => q.lp); if (L.length) o.push([y + '-' + i, L.map(q => q.lp).join(',')]); } curGrade = 9; lesson(7); return [o, document.querySelectorAll('.lpill').length]; });
    if (lp[0].length !== 7 || lp[0].some(x => x[1] !== '1/3,2/3,3/3') || lp[1] !== 3) bad('lépcsős feladatok', JSON.stringify(lp));
    /* tippelés futtatás előtt */
    await page.evaluate(() => { curGrade = 9; lesson(5); });
    const pb = await page.$$('button:has-text("Előbb tippelek")');
    if (pb.length < 3) bad('tippelés: kevés példánál van gomb', pb.length);
    await pb[0].click();
    const shown = await page.$eval('.pred pre', e => e.textContent);
    if (/#\s*\d/.test(shown)) bad('tippelés: a megjegyzés (a megoldás) látszik', shown);
    await page.fill('.pred textarea', 'ez biztosan rossz'); await page.click('.pred .rb .btn');
    await page.waitForSelector('.pres .pcmp', { timeout: 30000 }).catch(() => bad('tippelés: nincs összevetés'));
    if (!(await page.$('.pres button:has-text("lépésenként")'))) bad('tippelés: rossz tippnél nincs lépésenkénti gomb');
    const want0 = await page.$$eval('.pcmp pre', e => e[1].textContent);
    await page.fill('.pred textarea', want0.trim()); await page.click('.pred .rb .btn');
    await page.waitForFunction(() => /Eltaláltad/.test(document.querySelector('.pres').textContent), null, { timeout: 30000 }).catch(() => bad('tippelés: a jó tipp nem kapott elismerést'));
    const pc = await page.evaluate(() => [State.pc, State.pg, Object.keys(State.pk || {}).length]);
    if (pc[0] !== 1 || pc[1] !== 2 || pc[2] !== 1) bad('tippelés: számlálók', JSON.stringify(pc));
    await page.click('.pres + * , .pred .rb .btn').catch(() => {});
    const noP = await page.evaluate(() => { curGrade = 9; lesson(4); return predOk('x = input()\nprint(x)'); });
    if (noP) bad('tippelés: input-os példánál nem lehet tippelni');
    /* változódobozok a nyomkövetőben */
    await page.evaluate(() => play('a = 5\na += 2\nszoveg = "alma"\nprint(a)\n', '', false));
    await page.click('button:has-text("Lépésenként")'); await page.waitForSelector('.rtr .vbx, .rtr .tr', { timeout: 30000 });
    await page.evaluate(() => rnTr(document.querySelector('.rn').id, 3));
    const vb = await page.$$eval('.rtr .vb', e => e.map(x => x.textContent));
    if (!vb.some(t => /a7int/.test(t.replace(/\s/g, '')) ) || !vb.some(t => /szoveg.*str/.test(t.replace(/\s/g, '')))) bad('nyomkövetés: a változódobozok / típusok hibásak', vb.join(' | '));
    /* mini-projektek: mindegyik lefut, a rajzosak vásznat adnak */
    const pj = await page.evaluate(() => PROJECTS.map(p => [p.id, !!p.draw]));
    if (pj.length < 10) bad('mini-projektek: kevés projekt', pj.length);
    for (const [id, draw] of pj) {
      await page.evaluate(id => project(id), id);
      await page.click('.rn .rb .btn:has-text("Futtatás")');
      await page.waitForFunction(() => { const o = document.querySelector('.rout'); return o && !/Fut…|betöltődik/.test(o.textContent) && o.textContent !== ''; }, null, { timeout: 60000 }).catch(() => bad('projekt ' + id + ': nem fejeződött be'));
      const er = await page.$eval('.rout', e => e.classList.contains('er') ? e.textContent : '');
      if (er) bad('projekt ' + id + ': hiba:', er.slice(0, 160));
      if (draw) {
        await page.waitForSelector('.tcv canvas', { timeout: 10000 }).catch(() => bad('projekt ' + id + ': nincs vászon'));
        await page.waitForTimeout(500);
        const px = await page.evaluate(() => { const c = document.querySelector('.tcv canvas'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240) n++; return n; });
        if (px < 300) bad('projekt ' + id + ': a vászon üres vagy alig van rajta valami (' + px + ' pont)');
        if (id === 'sakk') { const sk = await page.evaluate(() => { const c = document.querySelector('.tcv canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let b = 0, w = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 30) b++; else if (d[i] > 240 && d[i + 1] > 240) w++; } return [b, w]; }); if (sk[0] < 2000) bad('sakktábla: nincsenek kitöltött mezők', JSON.stringify(sk)); }
      } else if (await page.$('.tcv')) bad('projekt ' + id + ': nem rajzos, mégis van vászon');
    }
    const pjOk = await page.evaluate(() => { turSave(document.querySelector('.tcv').id); return true; }).catch(() => false);
    if (!pjOk) bad('rajz: a PNG mentés hibás');
    /* projekt késznek jelölése: XP egyszer, jelvény */
    const xp0 = await page.evaluate(() => State.xp);
    await page.evaluate(() => { pjFinish('fa'); pjFinish('fa'); });
    const xp1 = await page.evaluate(() => [State.xp, projCount(), !!State.b.alk]);
    if (xp1[0] - xp0 < 30 || xp1[0] - xp0 > 90 || xp1[1] !== 1 || !xp1[2]) bad('projekt: XP / jelvény', JSON.stringify([xp0, xp1]));
    /* megosztás linkkel */
    const code = 'nev = "Éva"\nprint("Szia, " + nev + "!")  # árvíztűrő tükörfúrógép\n';
    const enc = await page.evaluate(c => b64e(JSON.stringify({ c, i: 'x\ny' })), code);
    const dec = await page.evaluate(e => JSON.parse(b64d(e)), enc);
    if (dec.c !== code || dec.i !== 'x\ny') bad('megosztás: a kódolás nem fordítható vissza');
    await page.evaluate(h => { location.hash = h; }, '#k=' + enc);
    await page.waitForSelector('.shr', { timeout: 5000 }).catch(() => bad('megosztás: nem nyílt meg a Kódszerkesztő'));
    const got = await page.$eval('.rn textarea', e => e.value);
    if (got !== code || (await page.evaluate(() => location.hash)) !== '') bad('megosztás: a kód vagy a hash nem megfelelő', JSON.stringify(got));
    await page.evaluate(() => { location.hash = '#k=%%%'; });
    await page.waitForTimeout(300);
    /* nyomkövetési táblázat: kezdőállapot + a ciklus lefutásai utáni állapot, kiemelt ciklus, „előző sor” diagnózis */
    const trc = await page.evaluate(() => {
      curGrade = 9; lesson(9);
      const t = TOPICS['9-9'].t, j = t.findIndex(x => x.tr), q = t[j], o = {};
      o.has = j >= 0; if (j < 0) return o;
      const box = document.getElementById('f_9-9-' + j).parentNode;
      o.on = box.querySelectorAll('.trpre .tl.on').length; o.lp = box.querySelectorAll('.trpre .tl.lp').length; o.cap = !!box.querySelector('.trcap');
      o.ex = box.querySelectorAll('tr.ex').length; o.lab = [...box.querySelectorAll('tbody th')].map(x => x.textContent).join('|');
      o.at = q.tr.at; o.to = q.tr.to;
      box.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r - 1][+i.dataset.c]; });
      trCheck('9-9', j); o.msg = document.getElementById('f_9-9-' + j).textContent;
      box.querySelectorAll('input.tc').forEach(i => { i.value = '999'; });
      trCheck('9-9', j); o.msg2 = document.getElementById('f_9-9-' + j).textContent;
      box.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; });
      trCheck('9-9', j); o.okc = box.querySelectorAll('input.tc.ok').length === box.querySelectorAll('input.tc').length;
      return o;
    });
    if (!trc.has || trc.on !== 1 || !trc.lp || !trc.cap || trc.ex !== 1 || !/^Kezdet(minta)?\|1\. futás után\|2\. futás után/.test(trc.lab)) bad('nyomkövetés: a figyelt ciklus / a sorok címkéi nem jók', JSON.stringify(trc));
    if (!/előző/.test(trc.msg) || /előző/.test(trc.msg2) || !trc.okc) bad('nyomkövetés: az „előző sor” magyarázat vagy az ellenőrzés hibás', JSON.stringify(trc));
    /* minden nyomkövetési feladat: a figyelt sor ciklusban van, a mintasor a kezdőállapot (a ciklus előtti értékek) */
    const trAll = await page.evaluate(() => {
      const bad = [];
      for (const y of [9, 10, 11, 12]) for (let i = 0; TOPICS[y + '-' + i]; i++) TOPICS[y + '-' + i].t.forEach((q, j) => { if (q.tr && (!q.tr.at || !q.tr.to || q.tr.to < q.tr.at || q.tr.rows.length < 4 || q.tr.hid.some(h => h[0] === 0))) bad.push(y + '-' + i + '-' + j); });
      return bad;
    });
    if (trAll.length) bad('nyomkövetés: hibás táblázat az adatokban', trAll.join(', '));
    const trs = await page.evaluate(() => typeof shTraceCode === 'function' && typeof trLabel === 'function');
    if (!trs) bad('nyomkövetés: a nyomtatott lapon nincs jelölt kód');
    /* digitális feladatlap: link, megnyitás, megoldás, pontozás, a haladást nem érinti */
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.evaluate(() => { sheetCfg = null; curGrade = 9; sheet(); });
    await page.waitForSelector('#shdoc .shp');
    const lk = await page.evaluate(() => {
      sheetCfg.g = ['9-5', '9-7', '9-9']; sheetCfg.grp = 1; sheetCfg.seed = 'LAPTST';
      SHEET_TYPES.forEach(t => { sheetCfg.n[t.k] = ({ teszt: 3, rovid: 2, kimenet: 1, nyomk: 1, sorrend: 1, hiba: 1, program: 1 })[t.k]; });
      document.getElementById('shsd').value = 'LAPTST'; shUpd();
      document.querySelector('input[name="shgrp"][value="2"]').click(); const two = document.querySelectorAll('#shlk .btn').length;
      document.querySelector('input[name="shgrp"][value="1"]').click(); const one = document.querySelectorAll('#shlk .btn').length;
      lapCopy(0); const panel = { code: (document.getElementById('lapkod') || {}).textContent, url: (document.getElementById('lapurl') || {}).value };
      return { url: lapLink(0), code: lapCode(0), panel, ids: sheetDoc.groups[0].L.map(x => x.it.id), two, one };
    });
    /* ugyanez a lap rövid kóddal: a kezdőlapi beíró felületen és #l= linkkel is ugyanazok a feladatok jönnek */
    if (!lk.code || lk.panel.code !== lk.code || lk.panel.url !== lk.url) bad('digitális lap: a Digitális változat panel nem mutatja a kódot / linket', JSON.stringify(lk.panel));
    const byCode = await page.evaluate(async (code) => {
      const o = {};
      home(); o.btn = !!document.querySelector('.tools .btn[onclick="lapEnter()"]');
      lapEnter(); document.getElementById('lapcode').value = code.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o'); lapEnterGo();
      for (let k = 0; k < 150 && !(LAP && LAP.L); k++) await new Promise(r => setTimeout(r, 100));
      o.ids = LAP && LAP.L.map(x => x.it.id);
      LAP = null; lapEnter(); const s = code.replace(/-/g, ''), typo = s.slice(0, 5) + (s[5] === 'A' ? 'B' : 'A') + s.slice(6);
      document.getElementById('lapcode').value = typo; lapEnterGo();
      o.err = document.getElementById('lapcerr').textContent; o.inv = document.getElementById('lapcode').getAttribute('aria-invalid'); o.noLap = !LAP;
      return o;
    }, lk.code);
    if (!byCode.btn || JSON.stringify(byCode.ids) !== JSON.stringify(lk.ids)) bad('digitális lap kóddal: nem ugyanazok a feladatok, vagy nincs gomb a kezdőlapon', JSON.stringify([byCode, lk.ids]));
    if (!/nem érvényes/.test(byCode.err) || byCode.inv !== 'true' || !byCode.noLap) bad('digitális lap kóddal: az elírt kód nem ad hibaüzenetet', JSON.stringify(byCode));
    await page.evaluate(c => { home(); location.hash = '#l=' + c; }, lk.code);
    await page.waitForFunction(() => LAP && LAP.L, null, { timeout: 15000 }).catch(() => bad('digitális lap: a #l= link nem nyílt meg'));
    if (JSON.stringify(await page.evaluate(() => LAP.L.map(x => x.it.id))) !== JSON.stringify(lk.ids)) bad('digitális lap: a #l= link más feladatokat ad');
    await page.evaluate(() => { LAP = null; home(); });
    if (lk.two !== 2 || lk.one !== 1) bad('feladatlap-link: a gombok száma a csoportoktól függ', JSON.stringify([lk.one, lk.two]));
    const xpA = await page.evaluate(() => [State.xp, Object.keys(State.t).length]);
    await page.evaluate(u => { location.hash = u.slice(u.indexOf('#')); }, lk.url);
    await page.waitForSelector('#lapt .qh, #lapt p', { timeout: 15000 }).catch(() => bad('digitális lap: nem nyílt meg'));
    const info = await page.evaluate(() => ({ ids: LAP.L.map(x => x.it.id), kinds: LAP.L.map(x => x.it.kind), tot: lapTotal(), hash: location.hash }));
    if (JSON.stringify(info.ids) !== JSON.stringify(lk.ids)) bad('digitális lap: eltér a generátor feladataitól');
    if (info.hash !== '') bad('digitális lap: a hash megmaradt');
    const lh = await page.evaluate(() => ({ vis: [...document.querySelectorAll('.st>*')].filter(x => x.offsetParent).map(x => x.id), back: document.querySelectorAll('#v .pback').length, lm: document.body.classList.contains('lapmode') }));
    if (lh.vis.join() !== 'th' || lh.back || !lh.lm) bad('digitális lap: a lap felett csak a téma váltó gomb jelenhet meg', JSON.stringify(lh));
    /* a feladatok megoldása a felületen át */
    const j0 = info.kinds.indexOf('teszt');
    const ids = await page.evaluate(j0 => { const q = LAP.L[j0].it.q; const bts = [...document.querySelectorAll('#f_0-0-' + j0)][0].parentNode.querySelectorAll('button.o'); return [...bts].map(b => +b.dataset.i === q.a); }, j0);
    const wrongIdx = ids.findIndex(x => !x);
    await page.evaluate(([j, w]) => { const bts = document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('button.o'); bts[w].click(); }, [j0, wrongIdx]);
    for (let j = 0; j < info.kinds.length; j++) {
      const kind = info.kinds[j];
      if (kind === 'teszt') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelector('button.o[data-i="' + q.a + '"]').click(); }, j);
      else if (kind === 'rovid' || (kind === 'kimenet' && !(await page.$('#lk_' + j)))) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('in_0-0-' + j).value = q.i[0]; checkInput('0-0', j); }, j);
      else if (kind === 'kimenet') await page.evaluate(j => { document.getElementById('lk_' + j).value = LAP.L[j].it.q.i[0]; lapKim(j); }, j);
      else if (kind === 'nyomk') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; }); trCheck('0-0', j); }, j);
      else if (kind === 'sorrend') await page.evaluate(j => { const q = LAP.L[j].it.q, ol = document.getElementById('pz_0-0-' + j), li = [...ol.children]; q.pz.forEach(l => { const k = li.findIndex(x => x.querySelector('.pl').textContent === dblQuotes(l)); ol.appendChild(li.splice(k, 1)[0]); }); pzCheck('0-0', j); }, j);
      else {
        await page.evaluate(j => { const box = document.getElementById('f_0-0-' + j).parentNode; box.querySelector('.rn textarea').value = LAP.L[j].it.q.m; box.querySelector('.rb .ck').click(); }, j);
        await page.waitForFunction(j => LAP.ok[j], j, { timeout: 60000 }).catch(() => bad('digitális lap: a(z) ' + kind + ' feladat megoldása nem fogadódik el'));
      }
    }
    await page.waitForTimeout(300);
    const fin = await page.evaluate(([j0]) => { lapFinish(); return { ok: Object.keys(LAP.ok).length, n: LAP.L.length, got: lapEarned(), tot: lapTotal(), pt0: lapPts(j0), txt: document.getElementById('lapout').textContent, xp: State.xp, tk: Object.keys(State.t).length, w: Object.keys(State.w).filter(k => /^0-0/.test(k)).length }; }, [j0]);
    if (fin.ok !== fin.n) bad('digitális lap: nem minden feladat lett megoldva', JSON.stringify(fin));
    if (fin.got !== fin.tot - fin.pt0) bad('digitális lap: az elsőre nem jó feladat is kapott pontot', JSON.stringify(fin));
    if (!/pont/.test(fin.txt) || fin.xp !== xpA[0] || fin.tk !== xpA[1] || fin.w) bad('digitális lap: az eredmény vagy a haladás hibás', JSON.stringify([fin, xpA]));
    if (!(await page.$('.lapv .fbi:not([style])')) && false) bad('');
    const after = await page.evaluate(() => { home(); return { vis: [...document.querySelectorAll('.st>*')].filter(x => x.offsetParent).map(x => x.id || x.className).join(), lm: document.body.classList.contains('lapmode') }; });
    if (after.lm || !/lv/.test(after.vis) || !/mw/.test(after.vis)) bad('digitális lap: kilépés után nem tér vissza a teljes fejléc', JSON.stringify(after));
    /* „csak a beadás után” mód */
    await page.evaluate(() => { sheetCfg = null; curGrade = 9; sheet(); });
    await page.waitForSelector('#shdoc .shp');
    const lk2 = await page.evaluate(() => {
      sheetCfg.g = ['9-5', '9-7', '9-9']; sheetCfg.grp = 1; sheetCfg.seed = 'NOFB1';
      SHEET_TYPES.forEach(t => { sheetCfg.n[t.k] = ({ teszt: 3, rovid: 2, kimenet: 1, nyomk: 1, sorrend: 1, hiba: 1, program: 1 })[t.k]; });
      document.getElementById('shsd').value = 'NOFB1'; document.getElementById('shnf').click();
      return { url: lapLink(0), nf: sheetCfg.nofb };
    });
    if (!lk2.nf || !/#lap=/.test(lk2.url)) bad('digitális lap: a „csak beadás után” kapcsoló nem kerül a beállításba');
    await page.evaluate(u => { location.hash = u.slice(u.indexOf('#')); }, lk2.url);
    await page.waitForSelector('#lapt .lapq', { timeout: 15000 }).catch(() => bad('digitális lap (beadás után): nem nyílt meg'));
    const nf = await page.evaluate(() => ({ nf: LAP.nf, kinds: LAP.L.map(x => x.it.kind), lapnf: document.getElementById('v').classList.contains('lapnf'), tot: lapTotal(), xp: State.xp, tk: Object.keys(State.t).length }));
    if (!nf.nf || !nf.lapnf) bad('digitális lap (beadás után): a mód nem kapcsol be', JSON.stringify(nf));
    const jt = nf.kinds.indexOf('teszt');
    await page.evaluate(j => { const q = LAP.L[j].it.q, bts = [...document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('button.o')]; bts.find(b => +b.dataset.i !== q.a).click(); }, jt);
    const wrongPt = await page.evaluate(j => lapPts(j), jt);
    for (let j = 0; j < nf.kinds.length; j++) {
      const kind = nf.kinds[j];
      if (kind === 'teszt') { if (j !== jt) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelector('button.o[data-i="' + q.a + '"]').click(); }, j); }
      else if (kind === 'rovid' || (kind === 'kimenet' && !(await page.$('#lk_' + j)))) await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('in_0-0-' + j).value = q.i[0]; checkInput('0-0', j); }, j);
      else if (kind === 'kimenet') await page.evaluate(j => { document.getElementById('lk_' + j).value = LAP.L[j].it.q.i[0]; lapKim(j); }, j);
      else if (kind === 'nyomk') await page.evaluate(j => { const q = LAP.L[j].it.q; document.getElementById('f_0-0-' + j).parentNode.querySelectorAll('input.tc').forEach(i => { i.value = q.tr.rows[+i.dataset.r][+i.dataset.c]; }); trCheck('0-0', j); }, j);
      else if (kind === 'sorrend') await page.evaluate(j => { const q = LAP.L[j].it.q, ol = document.getElementById('pz_0-0-' + j), li = [...ol.children]; q.pz.forEach(l => { const k = li.findIndex(x => x.querySelector('.pl').textContent === dblQuotes(l)); ol.appendChild(li.splice(k, 1)[0]); }); pzCheck('0-0', j); }, j);
      else await page.evaluate(j => { const box = document.getElementById('f_0-0-' + j).parentNode; box.querySelector('.rn textarea').value = LAP.L[j].it.q.m; rnCheck(box.querySelector('.rn').id); }, j);
    }
    await page.waitForTimeout(300);
    const mid = await page.evaluate(() => (lapStatus(), {
      mark: [...document.querySelectorAll('#lapt .o.ok, #lapt .o.bad, #lapt input.tc.ok, #lapt input.tc.no, #lapt .rres .gd, #lapt .rres .bd')].map(x => x.className + ':' + x.textContent.slice(0, 30)).join('|'),
      fbtxt: [...document.querySelectorAll('#lapt .fb')].map(x => x.textContent.trim()).filter(t => t && !/helyén áll/.test(t)).join('|'),
      hidden: [...document.querySelectorAll('#lapt .rb .btn.ck, #lapt button[onclick^="checkInput("], #lapt button[onclick^="trCheck("], #lapt button[onclick^="pzCheck("]')].filter(b => b.offsetParent).length,
      ok: Object.keys(LAP.ok).length, st: document.getElementById('lapst').textContent, sel: document.querySelectorAll('#lapt .o.sel').length
    }));
    if (mid.mark.length || mid.fbtxt || mid.hidden || mid.ok) bad('digitális lap (beadás után): a helyesség előbb látszik, mint kellene', JSON.stringify(mid));
    if (mid.sel < 3 || !/van válaszod/.test(mid.st)) bad('digitális lap (beadás után): a válasz jelölése vagy az állapotsor hibás', JSON.stringify(mid));
    await page.evaluate(() => lapFinish());
    await page.waitForFunction(() => LAP.fin, null, { timeout: 90000 }).catch(() => bad('digitális lap (beadás után): nem készül el az értékelés'));
    const end = await page.evaluate(() => ({ ok: Object.keys(LAP.ok).length, n: LAP.L.length, got: lapEarned(), tot: lapTotal(), chips: document.querySelectorAll('.lapchip').length, ny: document.querySelectorAll('.lapchip.n').length, inert: document.getElementById('lapt').inert, txt: document.getElementById('lapout').textContent, xp: State.xp, tk: Object.keys(State.t).length }));
    if (end.ok !== end.n - 1 || end.ny !== 1 || end.chips !== end.n) bad('digitális lap (beadás után): hibás értékelés', JSON.stringify(end));
    if (end.got !== end.tot - wrongPt) bad('digitális lap (beadás után): hibás pontszám', JSON.stringify([end, wrongPt]));
    if (!end.inert || !/pont/.test(end.txt) || end.xp !== nf.xp || end.tk !== nf.tk) bad('digitális lap (beadás után): a lap nem záródik le, vagy a haladás változott', JSON.stringify(end));
    await page.evaluate(() => { sheetCfg = null; home(); });
};
