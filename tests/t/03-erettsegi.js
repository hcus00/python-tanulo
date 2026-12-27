/* A PyTanuló böngészős tesztje: Érettségi mód (közép- és emelt szint, pontozás).
 * A tests/run.js futtatja (résztesztként: npm test -- --only=erettsegi). A T objektum: page, ctx, browser, base, bad, section, AXE, fs, path, ROOT. */
module.exports = async function (T) {
  const { page, ctx, browser, base, bad, section, AXE, fs, path, ROOT } = T;
  /* ---------- 3. érettségi mód ---------- */
  section('Érettségi mód');
  const blocks = await page.evaluate(() => JSON.stringify(exBlocks('2. feladat: 5\n3. feladat\nx\n\ny\n 4. feladat :  z')));
  if (blocks !== '{"2":["5"],"3":["x","y"],"4":["z"]}') bad('az exBlocks hibás:', blocks);
  const nEx = await page.evaluate(() => EX.length);
  const score = async (i, mod, acc) => {
    await page.evaluate(i => { exams(); exSetup(i); }, i);
    await page.evaluate(acc => { document.getElementById('exacc').checked = acc; }, acc);
    await page.evaluate(i => exRun(i), i);
    await page.evaluate(([i, mod]) => {
      if (typeof mod === 'string' && mod.startsWith('=>')) mod = eval(mod.slice(2));
      const e = EX[i], ta = document.querySelector('.rn textarea');
      let code = e.m;
      if (mod === 'starter') code = e.st;
      if (mod === 'hard') code = e.ts[0][1].split('\n').map(l => 'print(' + JSON.stringify(l) + ')').join('\n');
      if (mod === 'noacc') code = ['import unicodedata', '_p = print', 'def print(*a, **k):', '    _p(*[unicodedata.normalize("NFD", str(x)).encode("ascii", "ignore").decode() for x in a], **k)', e.m].join('\n');
      if (mod === 'sameline') code = e.m.replace(/print\("(\d+)\. feladat"\)\n(\s*)print\(/g, 'print("$1. feladat:", end=" ")\n$2print(');
      if (typeof mod === 'function') code = mod(e);
      ta.value = code; rnSync(document.querySelector('.rn').id);
    }, [i, mod]);
    await page.evaluate(() => exSubmit());
    await page.waitForFunction(() => document.querySelector('#exres h3'), null, { timeout: 120000 });
    return page.evaluate(() => { const m = /(\d+)\/(\d+) pont/.exec(document.querySelector('#exres h3').textContent); return [+m[1], +m[2], /nem ismertem fel/.test(document.querySelector('#exres').textContent)]; });
  };
  for (let i = 0; i < nEx; i++) {
    const [p, t] = await score(i, 'sol', true);
    if (p !== t) bad('érettségi', i + 1 + '. feladatsor: a mintamegoldás ' + p + '/' + t + ' pontot kapott');
    const [p2] = await score(i, 'starter', true);
    if (p2 > 0) bad('érettségi', i + 1 + '. feladatsor: a kezdőkód (üres program) is ' + p2 + ' pontot kap');
    const [p3, , skipped3] = await score(i, 'hard', true);
    const hasData = await page.evaluate(i => EX[i].c.length > 0, i);
    if (hasData && !skipped3) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet (adat nélkül) nem kap figyelmeztetést');
    if (p3 >= t) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet teljes pontot kap');
    if (p3 > t * 0.6) bad('érettségi', i + 1 + '. feladatsor: a beégetett kimenet ' + p3 + '/' + t + ' pontot kap (a rejtett adatokra nem működik)');
  }
  const [pa] = await score(1, 'noacc', true), [pb] = await score(1, 'noacc', false);
  if (pa !== 15) bad('ékezetmentes kimenet bekapcsolt opcióval nem teljes pontos:', pa);
  if (pb === 15) bad('ékezetmentes kimenet kikapcsolt opcióval is teljes pontos');
  const [pc] = await score(0, 'sameline', true);
  if (pc !== 15) bad('az „N. feladat:” fejlécet és az eredményt egy sorba író megoldás nem teljes pontos:', pc);
  /* az adatokat a diáknak kell beírnia; a szerkesztő és a bemenet üres; nincs táblázat és részpontszám a feladatlapon */
  for (let i = 0; i < nEx; i++) {
    const r = await page.evaluate(i => {
      exams(); exSetup(i); exRun(i);
      const e = EX[i], ta = document.querySelector('.rn textarea'), sin = document.querySelector('.rn .rin');
      const hasIn = e.ts.some(t => t[0] !== '');
      return { ta: ta.value, sin: sin ? sin.value : null, hasIn, hasSin: !!sin, tab: !!document.querySelector('table.exp'), li: document.querySelectorAll('ol.exl2 li').length, n: e.parts.length,
        pts: /\d+\/\d+ pont/.test(document.querySelector('.exleft').textContent), nc: e.c.length, nd: document.querySelectorAll('.exleft .exd').length, left: document.querySelector('.exleft').textContent, exres: document.querySelector('#exres').textContent };
    }, i);
    const id = i + 1 + '. feladatsor: ';
    if (r.nd !== r.nc) bad('érettségi', id + 'az adatblokkok száma ' + r.nd + ', ' + r.nc + ' kellene');
    if (/\b(random|randint|input\(\)|import|lista|list\()/i.test(r.left)) bad('érettségi', id + 'a feladatlap konkrét Python-utasítást vagy adatszerkezetet említ: ' + /\b(random|randint|input\(\)|import|lista|list\()/i.exec(r.left)[0]);
    if (r.ta.trim().split('\n').filter(l => !l.startsWith('#')).length) bad('érettségi', id + 'a szerkesztő nem üres: ' + JSON.stringify(r.ta.slice(0, 60)));
    if (r.hasIn !== r.hasSin) bad('érettségi', id + 'a Bemenet mező ' + (r.hasIn ? 'hiányzik' : 'feleslegesen látszik'));
    if (r.sin) bad('érettségi', id + 'a Bemenet mező nem üres');
    if (r.tab) bad('érettségi', id + 'a feladatok táblázatban vannak');
    if (r.li !== r.n) bad('érettségi', id + 'a feladatlista ' + r.li + ' pontból áll, ' + r.n + ' kellene');
    if (r.pts) bad('érettségi', id + 'a feladatlapon részpontszám látszik');
  }
  /* az adatot a diák bárhogy tárolhatja: sorokként, szótárban, bármilyen néven; a rejtett adatokra ez alapján cseréljük */
  const i3 = await page.evaluate(() => EX.findIndex(e => e.n === 'Mozgáskihívás'));
  const rowsCode = (mk) => '=>(e => { const n = e.c[0], p = e.c[1]; return ' + mk + '; })';
  const head12 = 'print("1. feladat")\nprint("Résztvevők: " + str(len(X)) + ", átlag: " + str(round(sum(Y) / len(X), 1)) + " perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for v in Y if v >= 150))\n';
  const variants = {
    rows: rowsCode("'adatok = ' + JSON.stringify(n.map((x, k) => [x, p[k]])) + '\\n' + " + JSON.stringify(head12.replace(/len\(X\)/g, 'len(adatok)').replace(/sum\(Y\)/g, 'sum(r[1] for r in adatok)').replace(/for v in Y/g, 'for r in adatok').replace(/v >= 150/, 'r[1] >= 150')) ),
    dict: rowsCode("'d = {' + n.map((x, k) => JSON.stringify(x) + ': ' + p[k]).join(', ') + '}\\n' + " + JSON.stringify(head12.replace(/len\(X\)/g, 'len(d)').replace(/sum\(Y\)/g, 'sum(d.values())').replace(/for v in Y/g, 'for v in d.values()')) ),
    hardcount: rowsCode("'adatok = ' + JSON.stringify(n.map((x, k) => [x, p[k]])) + '\\n' + " + JSON.stringify('print("1. feladat")\nprint("Résztvevők: 8, átlag: 165.0 perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for r in adatok if r[1] >= 150))\n')),
    unknown: rowsCode("'nevek = ' + JSON.stringify(n.join(' ')) + '.split()\\nszamok = ' + JSON.stringify(p) + '\\n' + " + JSON.stringify('print("1. feladat")\nprint("Résztvevők: " + str(len(nevek)) + ", átlag: " + str(round(sum(szamok) / len(szamok), 1)) + " perc")\nprint("2. feladat")\nprint("Teljesítők:", sum(1 for v in szamok if v >= 150))\n')),
  };
  const rr = {};
  for (const k of Object.keys(variants)) rr[k] = await score(i3, variants[k], true);
  if (process.env.DBG) console.log('variánsok:', JSON.stringify(rr));
  if (rr.rows[0] !== 4 || rr.rows[2]) bad('érettségi: soronként tárolt adat (rejtett tesztekkel) nem 4 pontos / jelzi a kihagyást:', rr.rows);
  if (rr.dict[0] !== 4 || rr.dict[2]) bad('érettségi: szótárban tárolt adat (rejtett tesztekkel) nem 4 pontos / jelzi a kihagyást:', rr.dict);
  /* részpontok: a mintára jó, de a rejtett adatokra nem működő megoldás csak a mintás szempontok pontjait kapja */
  if (rr.hardcount[0] !== 3 || rr.hardcount[2]) bad('érettségi: a beégetett résztvevőszám nem 3 pontot kap (minta jó, rejtett nem):', rr.hardcount);
  /* fel nem ismert adattárolás: a mintára jó pontok megvannak, a rejtettekre épülők nem, és a program jelzi */
  if (rr.unknown[0] !== 2 || !rr.unknown[2]) bad('érettségi: a fel nem ismert adattárolásnál nincs kihagyás-jelzés vagy nem 2 pont jár:', rr.unknown);
  /* az „adat” szempont: önmagában az adatok eltárolása már pontot ér */
  const iA = await page.evaluate(() => EX.findIndex(e => e.g === 'e' && e.parts[0].k.some(c => c.k === 'adat') && e.ts.every(t => t[0] === '')));
  if (iA < 0) bad('érettségi: nincs adat-szempontos, bemenet nélküli feladatsor');
  else {
    const rA = await score(iA, '=>(e => { const ls = e.m.split("\\n"), k = ls.findIndex(l => /feladat/.test(l)); return ls.slice(0, k).join("\\n") + "\\n"; })', true);
    const wantA = await page.evaluate(i => EX[i].parts[0].k.find(c => c.k === 'adat').p + (EX[i].gen ? 1 : 0), iA);
    if (rA[0] !== wantA) bad('érettségi: az adatok eltárolása önmagában ' + rA[0] + ' pontot kapott, ' + wantA + ' kellene:', rA);
    const res = await page.evaluate(() => [...document.querySelectorAll('#exres ul.cr li')].map(l => l.className + ':' + l.textContent.slice(0, 3)).join(' | '));
    if (!/ok:/.test(res) || !/no:/.test(res)) bad('érettségi: az eredménylistában nincs szempontonkénti ✔/✘:', res);
    const mid = await page.evaluate(() => document.querySelectorAll('#exres ul.exl > li.mid, #exres ul.exl > li.ok').length);
    if (!mid) bad('érettségi: nincs részben/teljesen jó részfeladat jelölve');
  }
  /* a hivatalos útmutatók szerinti szempontok: bekérés felirata, számok és feliratok külön, általános pontok */
  const iP = await page.evaluate(() => EX.findIndex(e => e.n === 'Péksütemény-eladás'));
  const iK = await page.evaluate(() => EX.findIndex(e => e.n === 'Könyvtári késedelem'));
  const sc = (i, f) => score(i, '=>(e => { const c = e.m; return (' + f + ')(c); })', true);
  const [pNoPrompt] = await sc(iP, 'c => c.replace(\'input("Kérem a napi feljegyzést: ")\', \'input()\')');
  if (pNoPrompt !== 14) bad('érettségi: bekérő felirat nélkül 14 pont kellene (a felirat 1 pontot ér):', pNoPrompt);
  const [pPrintPrompt] = await sc(iP, 'c => c.replace(\'input("Kérem a napi feljegyzést: ")\', \'input()\').replace(\'napi =\', \'print("Kérem a napi feljegyzést:")\\nnapi =\')');
  if (pPrintPrompt !== 15) bad('érettségi: a print-tel kiírt bekérő szöveg is elfogadott kell legyen (15 pont):', pPrintPrompt);
  /* nulla alapú sorszám: az érték (nap) jó, a sorszám nem: a szamK szempontok külön pontoznak */
  const [pIdx] = await sc(iK, 'c => c.replace(\'str(legtobb + 1)\', \'str(legtobb)\')');
  if (pIdx !== 13) bad('érettségi: a nulla alapú sorszám 13 pontot kapjon (az érték és a felirat jó):', pIdx);
  const [pEmpty] = await sc(iK, 'c => "# semmi\\n"');
  if (pEmpty !== 0) bad('érettségi: a csak megjegyzést tartalmazó program ' + pEmpty + ' pontot kap');
  /* fejléc nélkül kiírt eredmények: nincs „fejléc” pont, a részfeladatok sem pontozhatók */
  const [pNoHead] = await sc(iK, 'c => c.replace(/print\\("\\d\\. feladat"\\)\\n/g, "")');
  if (pNoHead > 5) bad('érettségi: az „N. feladat” fejlécek nélkül túl sok pont jár:', pNoHead);
  /* két csoport: érettségi típusú és hosszabb gyakorló */
  const grp = await page.evaluate(() => { exams(); const h = [...document.querySelectorAll('#v h3')].map(x => x.textContent); const n = document.querySelectorAll('#v .tp').length; return { h, n, e: EX.filter(e => e.g === 'e').length, l: EX.filter(e => e.g === 'h').length }; });
  if (grp.e !== 8 || grp.l !== 6 || grp.n !== 14 || !grp.h.includes('Érettségi típusú feladatsorok') || !grp.h.includes('Hosszabb gyakorló feladatsorok')) bad('érettségi: a csoportos lista nem a várt:', JSON.stringify(grp));
  const longT = await page.evaluate(() => EX.filter(e => e.g === 'e').every(e => e.t === 30 && e.m.split('\n').filter(l => l.trim()).length <= 30));
  if (!longT) bad('érettségi: az érettségi típusú feladatsorok mintamegoldása 30 sornál hosszabb, vagy nem 30 perces');
  console.log('  feladatsorok:', nEx);
  /* ---- emelt szintű fül: külön lap, fájlkezelés, részpontok ---- */
  {
    const jg = await page.evaluate(() => [24, 25, 32, 33, 46, 47, 59, 60].map(p => exJegy(p, true)).join('') + '|' + [24, 25, 39, 40, 59, 60, 79, 80].map(p => exJegy(p)).join(''));
    if (jg !== '12233445|12233445') bad('a jegyhatárok nem a várt értékek (emelt 25/33/47/60, közép 25/40/60/80):', jg);
    const em = await page.evaluate(() => { exams('m'); const a = { h: [...document.querySelectorAll('#v h3')].map(x => x.textContent), n: document.querySelectorAll('#v .tp').length, on: document.querySelector('#v .tabs button.on').textContent };
      exams('k'); a.k = document.querySelectorAll('#v .tp').length; a.kon = document.querySelector('#v .tabs button.on').textContent;
      a.m = EX.filter(e => e.g === 'm').map(e => [e.id, exTotal(e), e.t, e.fa && e.fa.length, e.ts.length, e.ts.every(t => t[5] && Object.keys(t[5]).length)]); return a; });
    if (em.n < 5 || em.on !== 'Emelt szint' || em.kon !== 'Középszint' || em.k !== 14 || !em.h.includes('Emelt szintű programozási feladatok')) bad('az emelt szintű fül nem a várt:', JSON.stringify(em));
    em.m.forEach(m => { if (m[1] !== 50 || !m[3] || m[4] < 4 || !m[5]) bad('emelt feladatsor hibás felépítésű (50 pont, bemeneti fájl, legalább 4 teszt, kimeneti fájlok):', JSON.stringify(m)); });
    const iE = await page.evaluate(() => EX.findIndex(e => e.id === '21'));
    const sol = (f) => '=>(e => { const c = e.m; return (' + f + ')(c); })';
    /* a futtató a feladat bemeneti fájljait odaadja, és a létrehozott fájlokat megmutatja */
    const ed = await page.evaluate(async i => {
      exams('m'); exSetup(i); exRun(i);
      const rn = document.querySelector('.rn'); rn.querySelector('textarea').value = EX[i].m; rnSync(rn.id);
      rn.querySelector('.rin').value = 'T3'; rnRun(rn.id);
      for (let k = 0; k < 300; k++) { await new Promise(r => setTimeout(r, 100)); if (rn.querySelector('.rres').innerHTML) break; }
      return { files: [...rn.querySelectorAll('.rres details.wf summary')].map(x => x.textContent), out: rn.querySelector('.rout').textContent.slice(0, 40), left: document.querySelector('.exleft').innerText };
    }, iE);
    if (ed.files.length !== 2 || !/kategoria\.txt/.test(ed.files.join()) || !/napi\.txt/.test(ed.files.join())) bad('az emelt szerkesztő nem mutatja a létrehozott fájlokat:', JSON.stringify(ed.files), ed.out);
    if (!/meres\.txt/.test(ed.left) || !/Bemeneti állomány/.test(ed.left) || !/a minta szerint létrejövő állomány/i.test(ed.left)) bad('az emelt feladatlapon nem látszik a minta bemeneti / kimeneti fájl');
    const full = (await score(iE, 'sol', true))[0];
    if (full !== 50) bad('emelt: a mintamegoldás nem 50 pontos:', full);
    const only2 = await score(iE, '=>(e => ["f = open(\\"meres.txt\\")", "n = int(f.readline())", "m = f.readlines()", "print(\\"2. feladat\\")", "print(\\"Mérések száma:\\", len(m))"].join("\\n"))', true);
    if (only2[0] !== 8) bad('emelt: a fájl beolvasása és a 2. részfeladat helyett (8 pont) ' + only2[0] + ' pont jár:', only2);
    const noTab = (await score(iE, sol('c => c.split("\\\\t").join(" ")'), true))[0];
    if (noTab !== 49) bad('emelt: tabulátor helyett szóköz 49 pontot kapjon (a tabulátor 1 pontot ér), kapott:', noTab);
    const noName = (await score(iE, sol('c => c.split("kategoria.txt").join("kategoria.csv")'), true))[0];
    if (noName !== 47) bad('emelt: rossz fájlnév 47 pontot kapjon (létrehozás 1 + tartalom 2 pont elveszik), kapott:', noName);
    const noFn = (await score(iE, sol('c => c.split("osztaly").join("besorol")'), true))[0];
    if (noFn !== 48) bad('emelt: a megadott nevű függvény hiánya 48 pontot érjen, kapott:', noFn);
    const noOpen = await score(iE, sol('c => c.split("meres.txt").join("adatok.txt")'), true);
    if (noOpen[0] > 3) bad('emelt: rossz bemeneti fájlnévvel legfeljebb az általános pontok járnak, kapott:', noOpen);
    const t = await page.evaluate(() => document.querySelector('#exres').innerText);
    if (!/FileNotFoundError/i.test(t)) bad('emelt: a hiányzó bemeneti fájl hibája nem jelenik meg az értékelésben');
    const noWrite = (await score(iE, sol('c => c.split("g.write(nev").join("pass #(nev")'), true))[0];
    if (noWrite >= 50 || noWrite < 44) bad('emelt: a kimeneti fájlba nem írt sorok miatt pontlevonás jár, kapott:', noWrite);
    /* az Eredmények oldalon az emelt feladatok is csempék */
    const tiles = await page.evaluate(() => { awards(); return { n: document.querySelectorAll('.bdg .bg').length, h: [...document.querySelectorAll('#v h3')].map(x => x.textContent).join('|') }; });
    if (!/Emelt szintű programozási feladatok/.test(tiles.h)) bad('az Eredmények oldalon nincs emelt szintű csoport:', tiles.h);
  }
};
