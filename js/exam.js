/* Érettségi mód: az érettségi 5. feladatához (algoritmizálás és programozás) hasonló feladatsorok
   időmérővel, beadás utáni, szempontonkénti részpontozással és opcionálisan ékezetmentes kimenet-elfogadással.
   Három csoport van: az érettségi típusú (g = "e": 15 pont, 3-4 rövid részfeladat), a hosszabb gyakorló feladatsorok (g = "h") és az emelt szintű
   gyakorlati feladatok (g = "m": 50 pont, bemeneti és kimeneti szövegfájlokkal, a hivatalos emelt szintű 3. feladat mintájára).
   A diák üres szerkesztővel indul: a bemenetet (input) és a feladat szövegében megadott adatokat is neki kell beírnia.
   Az adatok: EX (js/data/erettsegi.js, a tananyag/erettsegi/*.txt fájlokból generálva). */
var examState = null;   /* az éppen futó feladatsor állapota */
var EXTAB = "k";  /* az Érettségi mód aktív lapja: k = középszint, m = emelt szint */

function exInfo(id) { return (State.ex && State.ex[id]) || null; }
function exTotal(e) { return e.parts.reduce(function (a, p) { return a + p.p; }, e.gen ? e.gen.p : 0); }
/* A teszt bemeneti fájljai: a mintatesztnél a feladat mintafájljai (fa), a rejtett teszteknél a saját fájlok. */
function exFiles(e, t) { return t[4] || e.fa || null; }
function exCount() { return Object.keys(State.ex || {}).length; }
function exBest(frac) {
  return EX.some(function (e) { var r = exInfo(e.id); return r && r.b >= frac * exTotal(e); });
}
/* az érettségi százalékhatárai: középszint 25 / 40 / 60 / 80, emelt szint 25 / 33 / 47 / 60 (az alsó határok) */
function exJegy(pc, emelt) {
  if (emelt) return pc >= 60 ? 5 : pc >= 47 ? 4 : pc >= 33 ? 3 : pc >= 25 ? 2 : 1;   /* emelt szint: 0 / 25 / 33 / 47 / 60 */
  return pc >= 80 ? 5 : pc >= 60 ? 4 : pc >= 40 ? 3 : pc >= 25 ? 2 : 1;
}

/* A kimenet „N. feladat” fejlécek szerinti blokkokra bontása. A fejléc után ugyanabban a sorban álló szöveg is elfogadott. */
function exBlocks(out) {
  var B = {}, cur = null;
  out.replace(/\r/g, "").split("\n").forEach(function (ln) {
    var m = /^\s*(\d+)\.\s*feladat\s*:?\s*(.*)$/i.exec(ln);
    if (m) { cur = +m[1]; B[cur] = B[cur] || []; if (m[2].trim()) B[cur].push(m[2]); }
    else if (cur !== null && ln.trim() !== "") B[cur].push(ln);
  });
  return B;
}
/* A rejtett tesztekben a feladatban megadott adatokat (oszlopokat) a diák kódjában az értékük alapján találjuk meg és cseréljük le,
   akárhogyan tárolta őket: külön listákban, sorokként (lista/rekord soronként), szótárban. A változók neve nem számít.
   Ha valamelyik oszlopot nem ismerjük fel, a tesztet kihagyjuk ("ok": false), és ezt a diáknak is megmondjuk. */
var EXSUB = [
  "import ast, json",
  "def _exsub(code, samp, hid):",
  "    samp = json.loads(samp); hid = json.loads(hid); k = len(samp)",
  "    try:",
  "        tree = ast.parse(code)",
  "    except SyntaxError:",
  "        return json.dumps({'code': code, 'ok': True})",
  "    def seq(v): return isinstance(v, (list, tuple))",
  "    def rows(L):",
  "        if not L or not all(seq(r) and len(r) == len(L[0]) and len(r) > 0 for r in L): return None",
  "        mp = []",
  "        for c in range(len(L[0])):",
  "            col = [r[c] for r in L]",
  "            j = next((j for j in range(k) if j not in mp and samp[j] == col), None)",
  "            if j is None: return None",
  "            mp.append(j)",
  "        return mp",
  "    def mkrows(L, mp, h):",
  "        return [type(L[0])(h[j][i] for j in mp) for i in range(len(h[mp[0]]))]",
  "    def conv(v):",
  "        if seq(v):",
  "            L = list(v)",
  "            for j in range(k):",
  "                if L == samp[j]: return type(v)(hid[j]), {j}",
  "            mp = rows(L)",
  "            if mp: return type(v)(mkrows(L, mp, hid)), set(mp)",
  "        elif isinstance(v, dict) and v:",
  "            ks, vs = list(v.keys()), list(v.values())",
  "            for ja in range(k):",
  "                if ks != samp[ja]: continue",
  "                for jb in range(k):",
  "                    if jb != ja and vs == samp[jb]: return dict(zip(hid[ja], hid[jb])), {ja, jb}",
  "                mp = rows(vs)",
  "                if mp and ja not in mp: return dict(zip(hid[ja], mkrows(vs, mp, hid))), set(mp) | {ja}",
  "        return None",
  "    got = set()",
  "    for n in tree.body:",
  "        if not isinstance(n, ast.Assign): continue",
  "        try: v = ast.literal_eval(n.value)",
  "        except Exception: continue",
  "        r = conv(v)",
  "        if r:",
  "            n.value = ast.parse(repr(r[0]), mode='eval').body",
  "            got |= r[1]",
  "    ok = got == set(range(k))",
  "    return json.dumps({'code': ast.unparse(ast.fix_missing_locations(tree)) if ok else code, 'ok': ok})"
].join("\n");
function exSub(code, samp, hid) {
  if (!hid) return Promise.resolve({ code: code, ok: true });
  return pyLoad().then(function () {
    var P = pyState.py;
    if (!P.globals.get("_exsub")) P.runPython(EXSUB);
    return JSON.parse(P.globals.get("_exsub")(code, JSON.stringify(samp), JSON.stringify(hid)));
  });
}
/* A feladatban megadott adatok megjelenítése: "Címke: elem, elem, ..." (változónév és adatszerkezet említése nélkül). */
function exData(e, cols) {
  return cols.map(function (c, j) { return '<div class="exd"><b>' + esc(e.cl[j]) + "</b><div>" +
      c.map(function (x) { return esc(String(x)); }).join(", ") + "</div></div>"; }).join("");
}

/* ---- a feladatsorok listája ---- */
function exItem(e, i, n) {
  var r = exInfo(e.id);
  return '<button class="tp' + (r && r.b >= exTotal(e) ? " d" : "") + '" onclick="exSetup(' + i + ')"><b>' +
      (r && r.b >= exTotal(e) ? "✓" : n) + "</b><span>" + esc(e.n) +
    '<br><small class="mut">' + exTotal(e) + " pont · " + e.parts.length + " részfeladat · " + e.t + " perc" +
        (r ? " · legjobb eredményed: " + r.b + "/" + r.tot : "") + "</small></span></button>";
}
function exams(tab) {
  reviewMode = false; scrollTo(0, 0);
  if (!State.ex) State.ex = {};
  if (tab) EXTAB = tab;
  var hasM = EX.some(function (e) { return e.g === "m"; }), m = EXTAB === "m" && hasM;
  var h = pgCard("", "🎓 Érettségi mód", "home()", "Összes téma") +
    (hasM ? '<div class="tabs" role="group" aria-label="Szint">' +
      [["k", "Középszint"], ["m", "Emelt szint"]].map(function (t) { return '<button class="' +
          (t[0] === (m ? "m" : "k") ? "on" : "") + '" aria-pressed="' + (t[0] === (m ? "m" : "k")) + '" onclick="exams(\'' +
          t[0] + '\')">' + t[1] + "</button>"; }).join("") + "</div>" : "");
  if (!m) {
    h += '<div class="tx">' +
    "<p>A digitális kultúra érettségi gyakorlati vizsgáján az <b>5. feladat</b> algoritmizálás és programozás: 15 pontot ér a 100-ból, és a 180 perces vizsgából nagyjából fél óra jut rá. Az érettségin ez általában egy rövid történet 3–4 részfeladattal, a megoldás 20–30 sor. Itt ugyanilyen feladatsorokat oldhatsz meg.</p>" +
    "<ul><li>Üres szerkesztővel indulsz. Ha a feladat adatokat ad meg, neked kell a programban eltárolnod őket (úgy, ahogy jónak látod). Ha a program bemenetet olvas, a minta bemenetét a <b>Bemenet</b> mezőbe kell felvinned, a bekéréskor pedig a minta szerinti szöveget kell megjelenítened.</li>" +
    "<li>A programodnak <b>bármilyen adatra</b> működnie kell: beadáskor más adatokkal és más bemenettel is lefuttatjuk.</li>" +
    "<li>Minden eredmény elé külön sorba írd ki a részfeladat sorszámát, például <code>3. feladat</code>, utána jön az eredmény.</li>" +
    "<li>A javítási útmutatókhoz hasonlóan a pontokat <b>logikai egységenként</b> kapod, ezért részpontokat is szerezhetsz: a program működéséért és a képernyőre írásért (az „N. feladat” fejléc a minta szerint), az adatok eltárolásáért, a bekérés szövegéért, a mintára helyes eredményért, a más adatokra is helyes eredményért és a feliratok helyességéért. A pontokat a beadás után látod, ahogy az éles vizsgán is az értékelésnél derül ki.</li>" +
    "<li>A kiírás szövegében a kis- és nagybetű, valamint az írásjelek eltérését elfogadjuk. Az ékezet nélküli kimenet is elfogadott, ezt itt ki is kapcsolhatod.</li>" +
    "<li>Az időmérő lejártakor a program automatikusan beadásra kerül.</li></ul></div>";
    var n = 0;
    h += "<h3>Érettségi típusú feladatsorok</h3>" + EX.map(function (e, i) { return e.g === "e" ? exItem(e, i, ++n) : ""; }).join("");
    n = 0;
    var longs = EX.map(function (e, i) { return e.g === "h" ? exItem(e, i, ++n) : ""; }).join("");
    if (longs) h += "<h3>Hosszabb gyakorló feladatsorok</h3><p class=\"mut\">Ezek terjedelmesebbek az érettségi feladatnál (6 " +
        "részfeladat, hosszabb megoldás), ha többet vagy nehezebbet szeretnél gyakorolni. Ugyanúgy működnek.</p>" + longs;
  } else {
    h += '<div class="tx">' +
    "<p>Az emelt szintű digitális kultúra gyakorlati vizsga 240 perces, és három feladatból áll. A <b>3. feladat a programozás: 50 pontot ér a 120-ból</b>, és erre a 240 percből nagyjából 100 percet javasolnak. Itt ugyanilyen feladatokat oldhatsz meg, a hivatalos feladatok mintájára (de nem azokat: ezek új feladatok).</p>" +
    "<ul><li>A feladat egy <b>szöveges állományban</b> adja meg az adatokat (például <code>meres.txt</code>). A program a futtatáskor megtalálja ezt a fájlt, a nevét a feladat írja le. A beadáskor a programot más tartalmú állományokkal is lefuttatjuk, ezért ne írj bele semmit az adatokból.</li>" +
    "<li>Az eredményeket a képernyőre és gyakran egy <b>kimeneti állományba</b> is ki kell írnod, a mintában megadott formátumban (például tabulátorral vagy pontosvesszővel elválasztva). A futtatás után a szerkesztő alatt látod a programod által létrehozott fájlokat.</li>" +
    "<li>Ahol a feladat bekérést kér, a minta szerinti szöveget írd ki, a beírandó értéket pedig a <b>Bemenet</b> mezőbe vidd fel.</li>" +
    "<li>Minden képernyőre írt eredmény elé külön sorba írd ki a részfeladat sorszámát (például <code>4. feladat</code>).</li>" +
    "<li>A pontozás a hivatalos javítási útmutatók mintájára <b>logikai egységenként</b> történik: a fájl megnyitásáért és az adatok eltárolásáért, a függvény elkészítéséért, a mintára és a más adatokra helyes eredményért, a kimeneti fájl létrehozásáért és tartalmáért is jár pont. A pontokat a beadás után látod.</li>" +
    "<li>Az időmérő lejártakor a program automatikusan beadásra kerül.</li></ul></div>";
    var k = 0;
    h += "<h3>Emelt szintű programozási feladatok</h3>" + EX.map(function (e, i) { return e.g === "m" ? exItem(e, i, ++k) : ""; }).join("");
  }
  setV(h + "</div>", "nar");
}

/* ---- beállítások a kezdés előtt ---- */
function exSetup(i) {
  var e = EX[i], r = exInfo(e.id), opts = (e.g === "m" ? [60, 90, 100, 120, 150] : [20, 30, 45, 60]).filter(function (m) { return m !== e.t; }).concat([e.t]).sort(function (a, b) { return a - b; });
  scrollTo(0, 0);
  setV(pgCard("", "🎓 " + esc(e.n), "exams()", "Érettségi mód") + '<div class="tx"><p>' + exTotal(e) + " pontos " +
      (e.g === "m" ? "emelt szintű programozási feladat" : "feladatsor") + ", " + e.parts.length + " részfeladat. A feladat " +
          "szövege az indítás után jelenik meg.</p></div>" +
    '<p><label for="exmin"><b>Időkorlát</b></label><br><select id="exmin" class="o" style="width:auto">' +
    opts.map(function (m) { return '<option value="' + m + '"' + (m === e.t ? " selected" : "") + ">" + m + " perc" +
        (m === e.t ? " (ajánlott)" : "") + "</option>"; }).join("") +
    '<option value="0">időkorlát nélkül (gyakorlás)</option></select></p>' +
    '<p><label class="chk"><input type="checkbox" id="exacc" checked> Az ékezet nélküli kimenet is elfogadható (az érettségin is az)</label></p>' +
    (r ? '<p class="mut">Eddigi legjobb eredményed: <b>' + r.b + "/" + r.tot + "</b> pont.</p>" : "") +
    '<p class="acts"><button class="btn" onclick="exRun(' + i + ')">▶ Indítás</button></p></div>', "nar");
}

/* A mintafájlok megjelenítése: az első sorok, alatta kinyitható a teljes tartalom. */
function exFileBox(files, title) {
  return (files || []).map(function (f) {
    var L = f[1].replace(/\n$/, "").split("\n");
    return "<p><b>" + title + ": <code>" + esc(f[0]) + "</code></b> (" + L.length + " sor)</p><pre class=\"exmin\">" +
        esc(L.slice(0, 7).join("\n")) + (L.length > 7 ? "\n…" : "") + "</pre>" +
      (L.length > 7 ? "<details><summary>A teljes minta-állomány</summary><pre class=\"exmin\">" + esc(L.join("\n")) + "</pre></details>" : "");
  }).join("");
}

/* ---- a feladatsor megoldása ---- */
function exRun(i) {
  var e = EX[i], min = +$("exmin").value, acc = $("exacc").checked;
  var key = "pyt-exc-" + e.id, saved = null;
  try { saved = localStorage.getItem(key); } catch (x) {}
  var code = saved && saved !== e.st ? saved : e.st;
  var t0 = e.ts[0], hasIn = e.ts.some(function (t) { return t[0] !== ""; });
  var rnd = t0[3] != null;
  setV('<div class="exbar"><span id="extimer" role="timer" aria-live="off"></span><span class="mut" id="exinfo">Összesen ' +
      exTotal(e) + ' pont</span>' + btnHtml("📤 Beadás és értékelés", "exSubmit()") + '</div>' +
    '<div class="exsplit"><section class="card exleft" tabindex="0" role="region" aria-label="A feladat leírása"><h2>🎓 ' +
      esc(e.n) + '</h2><div class="tx">' + textHtml(e.d) + "</div>" +
    (e.c.length ? "<p><b>Az adatok</b> (ezeket neked kell a programban eltárolnod; az azonos sorszámú elemek összetartoznak):</p>" + exData(e, e.c) : "") +
    (e.fa ? exFileBox(e.fa, "Bemeneti állomány") +
      '<p class="mut"><small>A program a futtatáskor ezt a fájlt a saját mappájában találja, a megadott néven.</small></p>' : "") +
    "<h3>Feladatok</h3><ol class=\"exl2\">" + e.parts.map(function (p) { return "<li>" + p.t + "</li>"; }).join("") + "</ol>" +
    '<p class="mut"><small>Minden részfeladat eredménye elé külön sorba írd ki a részfeladat sorszámát (például <code>' +
      Math.min(2, e.parts.length) + '. feladat</code>). ' +
    (hasIn ? "A bekéréskor a minta szerinti szöveg jelenjen meg. " : "") + "A pontokat a beadás után látod.</small></p>" +
    "<h3>Minta</h3>" + (t0[0] ? "<p><b>Bemenet</b> (a Bemenet mezőbe soronként ezt kell beírnod)</p><pre class=\"exmin\">" + esc(t0[0]) + "</pre>" : "") +
    "<p><b>" + (hasIn ? "Kimenet (a bekérések és a beírt értékek is látszanak)" : "Kimenet") + "</b></p><pre class=\"exmin\">" +
      esc(e.sm || t0[1] || "(nincs kimenet)") + "</pre>" +
    (t0[5] && Object.keys(t0[5]).length ? exFileBox(Object.keys(t0[5]).map(function (n) { return [n, t0[5][n]]; }), "A minta szerint létrejövő állomány") : "") +
    (rnd ? '<p class="mut"><small>A minta véletlen értékeket tartalmaz, a te programod más számokat is adhat. Beadáskor a ' +
        'véletlenszám-generátort rögzítjük, ezért pontosan annyiszor és olyan sorrendben sorsolj, ahogy a feladat leírja.</small></p>' : "") +
    '</section><section class="card exright" aria-label="Szerkesztő és értékelés"><h3 style="margin-top:0">Program</h3>' +
    (hasIn ? '<p class="mut"><small>A bemenetet (amit a program beolvas) a szerkesztő alatti <b>Bemenet</b> mezőbe írd, soronként egyet.</small></p>' : "") +
    (e.fa ? '<p class="mut"><small>A bemeneti állomány (<code>' +
      e.fa.map(function (f) { return esc(f[0]); }).join("</code>, <code>") +
      '</code>) a futtatáskor elérhető a programodnak. A program által létrehozott fájlokat a futtatás után a kimenet alatt látod.</small></p>' : "") +
    rnHtml(code, { input: hasIn, sin: "", ph: "", files: e.fa || null }) +
    '<div id="exres" aria-live="polite"></div><button class="fbl" onclick="fbOpen(\'ex\')">💬 Visszajelzés erről a feladatról</button></section></div>');
  var r = document.querySelector(".rn"), ta = r.querySelector("textarea");
  ta.rows = 22;
  ta.setAttribute("aria-label", "A program kódja");
  ta.addEventListener("input", function () { try { localStorage.setItem(key, ta.value); } catch (x) {} });
  rnInit();
  scrollTo(0, 0);
  examState = { i: i, acc: acc, end: min ? Date.now() + min * 60000 : 0, rn: r.id, over: false, busy: false, key: key, warned: false };
  clearInterval(exTick.h);
  exTick(); exTick.h = setInterval(exTick, 1000);
}

function exTick() {
  var el = $("extimer");
  if (!el || !examState) { clearInterval(exTick.h); return; }
  if (!examState.end) { el.textContent = "⏱ időkorlát nélkül"; return; }
  var left = Math.max(0, Math.round((examState.end - Date.now()) / 1000));
  el.textContent = "⏱ " + String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  el.classList.toggle("warn", left <= 300);
  if (left <= 300 && left > 0 && !examState.warned) { examState.warned = true; toast("⏱ Még 5 perced van."); }
  if (left <= 0 && !examState.over) {
    examState.over = true; el.textContent = "⏱ Lejárt az idő"; clearInterval(exTick.h);
    toast("⏱ Lejárt az idő, a program beadásra került.");
    exSubmit(true);
  }
}

/* ---- beadás és értékelés ---- */
function exSubmit(auto) {
  var st = examState;
  if (!st || st.busy) return;
  var e = EX[st.i], r = $(st.rn), code = r.querySelector("textarea").value, box = $("exres"), res = [], k = 0, dataOk = true;
  st.busy = true;
  box.innerHTML = '<p class="mut">Értékelés… (a program lefut a minta- és a rejtett adatokkal is)</p>';
  (function next() {
    if (k >= e.ts.length) { st.busy = false; return exScore(e, res, code, !!auto, dataOk); }
    var t = e.ts[k];
    (k === 0 && e.c.length ? exSub(code, e.c, e.c).then(function (d) { dataOk = d.ok; }) : Promise.resolve()).then(function () {
      return exSub(code, e.c, t[2]);
    }).then(function (sb) {
      if (!sb.ok) return { out: "", err: "", skip: true, code: code };
      return pyRun(sb.code, t[0], t[3], false, true, exFiles(e, t)).then(function (x) { x.code = sb.code; return x; });
    }).then(function (x) { res.push(x); k++; next(); }).catch(function () {
      st.busy = false;
      if ($("exres")) $("exres").innerHTML = '<p class="bd">Nem sikerült betölteni a Python-futtatót. Internetkapcsolat kell hozzá.</p>';
    });
  })();
}

/* A kimenetek összehasonlításához: kis- és nagybetű, írásjelek és a számok írásmódja (3.50 = 3.5) nem számít, az ékezet kérésre sem. */
function exNz(acc) {
  return function (s) {
    s = s.toLowerCase().replace(/[:;,!?()"'„”–]/g, " ").replace(/\.(?!\d)/g, " ").replace(/\d+\.\d+/g, function (m) { return String(parseFloat(m)); });
    if (acc) s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return s.replace(/\s+/g, " ").trim();
  };
}

/* Számok a kimenet soraiban (a feliratok és az írásmód nem számít). */
function exNums(lines) {
  return (lines.join(" ").match(/-?\d+(?:[.,]\d+)?/g) || []).map(function (t) { return parseFloat(t.replace(",", ".")); });
}
/* A diák kimenetének egy részfeladat-blokkja. Ha a részfeladatnál bekérés-szöveg is van, a print-tel kiírt kérdést kiszűrjük. */
function exGot(x, p, nz) {
  var b = exBlocks(x.out)[p.n];
  if (b && p.q) { var q = nz(p.q); b = b.filter(function (l) { return nz(l).indexOf(q) !== 0; }); }
  return b || null;
}

/* Egy részfeladat kimenetének egyezése a várttal: kind = blokk | sor | szam | felirat, scope = minta | rejtett | mind.
   Visszaadja: {ok} vagy {ok: false, test, none, kind} (az első eltérő teszt), illetve {ok: false, skip: true}. */
function exMatch(e, res, p, kind, L, scope, nz) {
  var mask = function (l) { return nz(l).replace(/-?\d+(?:\.\d+)?/g, "#"); };
  for (var k = 0; k < e.ts.length; k++) {
    if (scope === "minta" ? k !== 0 : scope === "rejtett" ? k === 0 : false) continue;
    if (res[k].skip) return { ok: false, skip: true };
    var x = res[k], want = exBlocks(e.ts[k][1])[p.n] || [], got = exGot(x, p, nz);
    var same = !got ? false :
      kind === "sor" ? nz(want[L - 1] || "") === nz(got[L - 1] || "") :
      kind === "szam" ? (function () { var a = exNums(want)[L - 1], b = exNums(got)[L - 1]; return b !== undefined && Math.abs(a - b) < 1e-9; })() :
      kind === "felirat" ? want.map(mask).join("\n") === got.map(mask).join("\n") :
      want.map(nz).join("\n") === got.map(nz).join("\n");
    if (!same) return { ok: false, test: k, none: !got, kind: kind };
  }
  return { ok: true };
}

/* Szövegfájlok összehasonlításához: a sorvégi szóközök, az üres záró sorok és a szóközök/tabulátorok mennyisége nem számít (a tabulátort külön szempont ellenőrzi). */
function exFnz(acc) {
  return function (s) {
    var L = String(s).replace(/\r/g, "").split("\n").map(function (l) { l = l.replace(/[ \t]+/g, " ").replace(/^ | $/g, ""); return acc ? l.normalize("NFD").replace(/[̀-ͯ]/g, "") : l; });
    while (L.length && L[L.length - 1] === "") L.pop();
    return L.join("\n");
  };
}
function exFLines(s) { return String(s).replace(/\r/g, "").split("\n").filter(function (l) { return l.trim() !== ""; }); }

/* Egy pontozási szempont kiértékelése. Kulcsok:
   adat – az adatok felismerhetően el vannak tárolva; kerdes – a bekérésnél megjelenik a minta szerinti szöveg;
   fut, fejlec – általános szempontok (hiba nélkül lefut; legalább egy részfeladat a minta szerint, „N. feladat” fejléc alatt);
   blokk | sorK | szamK | felirat : minta | rejtett | mind – a részfeladat kimenete (egésze / K. sora / K. száma / a számoktól független felirata)
   egyezik a mintatesztben / a rejtett tesztekben / mindben.
   Emelt szint: beolv – megnyitotta a bemeneti állományt; tarol:K[.L…] – a felsorolt részfeladatok valamelyike minden tesztben helyes (tehát az összes adat el van tárolva);
   fv:név:N – van legalább N paraméteres, ilyen nevű függvény; tab – a részfeladat kimenetének minden sorában van tabulátor;
   fnev:név / fsor:név / ftab:név / ftart:név:minta|rejtett|mind – a kimeneti állomány létrejött / a sorok száma a mintával egyezik / minden sorában van tabulátor / tartalma egyezik. */
function exCrit(e, res, p, c, nz, dataOk) {
  var x0 = res[0], k, x, ks = c.k.split(":");
  if (c.k === "adat") return { ok: dataOk, kind: "adat" };
  if (c.k === "fut") return { ok: !x0.err && !x0.skip && /^\s*[^#\s]/m.test(x0.code || ""), kind: "fut", test: 0 };
  if (c.k === "fejlec") {
    var any = e.parts.some(function (q) {
      if (!q.h) return false;
      var w = exBlocks(e.ts[0][1])[q.n] || [], g = exGot(x0, q, nz);
      return g && w.map(nz).join("\n") === g.map(nz).join("\n");
    });
    return { ok: any, kind: "fejlec" };
  }
  if (c.k === "kerdes") {
    var q = nz(p.q);
    return { ok: !x0.skip && (nz(x0.prompts || "").indexOf(q) >= 0 || x0.out.split("\n").some(function (l) { return nz(l).indexOf(q) >= 0; })), kind: "kerdes" };
  }
  if (c.k === "beolv") return { ok: /\bopen\s*\(/.test(x0.code || "") && !/FileNotFoundError|No such file/.test(x0.err || ""), kind: "beolv" };
  if (ks[0] === "tarol") {
    var okT = ks[1].split(".").some(function (n) {
      var pp = e.parts.filter(function (z) { return z.n === +n; })[0];
      return pp && exMatch(e, res, pp, "blokk", 0, "mind", nz).ok;
    });
    return { ok: okT, kind: "tarol" };
  }
  if (ks[0] === "fv") {
    var mf = new RegExp("(?:^|\\n)\\s*def\\s+" + ks[1] + "\\s*\\(([^)]*)\\)").exec(x0.code || "");
    var np = mf ? mf[1].split(",").filter(function (z) { return z.trim() !== ""; }).length : -1;
    return { ok: np >= +ks[2], kind: "fv", name: ks[1] };
  }
  if (c.k === "tab") {
    var g0 = exGot(x0, p, nz);
    return { ok: !!g0 && g0.length > 0 && g0.every(function (l) { return l.indexOf("\t") >= 0; }), kind: "tab" };
  }
  if (/^(fnev|fsor|ftab|ftart)$/.test(ks[0])) {
    var nm = ks[1], fnz = exFnz(examState && examState.acc);
    if (ks[0] === "fnev") return { ok: !x0.skip && !!(x0.wr && nm in x0.wr), kind: "fnev", name: nm };
    if (ks[0] === "fsor") return { ok: !!(x0.wr && nm in x0.wr) && exFLines(x0.wr[nm]).length === exFLines(e.ts[0][5][nm]).length, kind: "fsor", name: nm };
    if (ks[0] === "ftab") { var fl = x0.wr && nm in x0.wr ? exFLines(x0.wr[nm]) : []; return { ok: fl.length > 0 && fl.every(function (l) { return l.indexOf("\t") >= 0; }), kind: "ftab", name: nm }; }
    for (k = 0; k < e.ts.length; k++) {
      if (ks[2] === "minta" ? k !== 0 : ks[2] === "rejtett" ? k === 0 : false) continue;
      if (res[k].skip) return { ok: false, skip: true };
      if (!(res[k].wr && nm in res[k].wr) || fnz(res[k].wr[nm]) !== fnz(e.ts[k][5][nm])) return { ok: false, test: k, kind: "ftart", name: nm, none: !(res[k].wr && nm in res[k].wr) };
    }
    return { ok: true };
  }
  var m = /^(blokk|sor|szam|felirat)(\d?):(minta|rejtett|mind)$/.exec(c.k);
  return exMatch(e, res, p, m[1], m[2] ? +m[2] : 0, m[3], nz);
}

/* Egy részfeladat (vagy az általános rész) eredménysora a szempontokkal. Visszaadja: [pont, html, az első elbukott szempont]. */
function exPartRows(e, res, p, nz, dataOk) {
  var got = 0, rows = "", first = null;
  p.k.forEach(function (c) {
    var r = exCrit(e, res, p, c, nz, dataOk);
    if (r.ok) got += c.p;
    else if (!first && !r.skip) first = { c: c, r: r };
    rows += '<li class="' + (r.ok ? "ok" : "no") + '"><span aria-hidden="true">' + (r.ok ? "✔" : "✘") + "</span> " + c.t +
        " <b>(" + (r.ok ? c.p : 0) + "/" + c.p + " pont)</b>" +
      (r.skip ? ' <span class="mut">– nem ellenőrizhető: nem ismertem fel az adatok tárolását</span>' : "") + "</li>";
  });
  return [got, rows, first];
}

function exScore(e, res, code, auto, dataOk) {
  var st = examState, box = $("exres");
  if (!st || !box) return;
  var nz = exNz(st.acc);
  var pts = 0, total = exTotal(e), li = "", errShown = false, nskip = res.filter(function (x) { return x.skip; }).length;
  function head(got, max, title, sub, rows) {
    var cls = got === max ? "ok" : got === 0 ? "no" : "mid";
    return '<li class="' + cls + '"><b>' + (cls === "ok" ? "✔" : cls === "no" ? "✘" : "◐") + " " + title + ": " + got + "/" +
        max + ' pont</b>' + (sub ? '<br><span class="mut">' + sub + "</span>" : "") + '<ul class="cr">' + rows + "</ul>";
  }
  function err(x, hidden) {
    var h = "<p>A program " + (errShown ? "ugyanezzel a hibával" : "hibával") + " állt le" + (hidden ? " a rejtett adatoknál" : "") + ".</p>";
    if (!errShown) { errShown = true; h += '<pre class="rout er">' + esc(x.err) + "</pre>" + hibaMagyaraz(x.err, x.code); }
    return h;
  }
  if (e.gen) {
    var g = exPartRows(e, res, e.gen, nz, dataOk), more = "";
    pts += g[0];
    if (g[2] && g[2].r.kind === "fut" && res[0].err) more = err(res[0], false);
    else if (g[2] && g[2].r.kind === "fejlec") more = "<p>Egyik részfeladatnál sem találtam a minta szerinti kimenetet a " +
        "megfelelő <code>N. feladat</code> fejléc alatt. Minden eredmény elé külön sorba írd ki a részfeladat sorszámát, utána jöjjön az eredmény a mintának megfelelően.</p>";
    li += head(g[0], e.gen.p, "Általános", "A program működése és a képernyőre írás", g[1]) + more + "</li>";
  }
  e.parts.forEach(function (p) {
    var r0 = exPartRows(e, res, p, nz, dataOk), first = r0[2];
    pts += r0[0];
    li += head(r0[0], p.p, p.n + ". részfeladat", p.t, r0[1]);
    if (first) {
      var c = first.c, r = first.r;
      if (r.kind === "adat") {
        li += "<p>Nem ismertem fel, hogy a feladatban megadott adatokat eltároltad a programban. Az adatok elemeit pontosan és " +
            "ugyanabban a sorrendben kell beírnod (például külön sorozatokban, soronként vagy párokban); a változók neve tetszőleges.</p>";
      } else if (r.kind === "beolv") {
        li += "<p>Nem találtam a bemeneti állomány megnyitását, vagy a program a fájl hiánya miatt leállt. A fájl neve a " +
            "feladatban szerepel, a programod mappájából kell megnyitnod (például <code>open(\"név.txt\")</code>).</p>";
      } else if (r.kind === "tarol") {
        li += "<p>Az összes adat eltárolását azon látom, hogy a fájlt feldolgozó részfeladatok eredménye helyes-e minden " +
            "állományra. Egyik ilyen részfeladat sem lett teljesen jó, ezért ide nem adtam pontot: ellenőrizd, hogy minden sort beolvastál-e (az első sor külön szerepe, az utolsó sor, az üres sor a fájl végén).</p>";
      } else if (r.kind === "fv") {
        li += "<p>Nem találtam a(z) <code>" + esc(r.name) +
            "</code> nevű függvényt a feladatban kért számú paraméterrel. A függvény <code>def " + esc(r.name) +
            "(…):</code> alakban kezdődjön, a neve pontosan egyezzen a feladatban megadottal.</p>";
      } else if (r.kind === "tab") {
        li += "<p>Az adatokat tabulátorral kell elválasztani (a kiírásban <code>\\t</code>), és minden sorban kell lennie ilyennek.</p>";
      } else if (r.kind === "fnev") {
        li += "<p>A program nem hozta létre a(z) <code>" + esc(r.name) +
            "</code> állományt. Ellenőrizd a fájl nevét, azt, hogy írásra nyitottad meg (<code>\"w\"</code>), és hogy a végén lezártad.</p>";
      } else if (r.kind === "fsor" || r.kind === "ftab") {
        li += "<p>A(z) <code>" + esc(r.name) + "</code> állomány " +
            (r.kind === "fsor" ? "sorainak száma nem egyezik a mintáéval" : "sorai között olyan van, amelyben nincs tabulátor") + ".</p>";
      } else if (r.kind === "ftart") {
        var tt = e.ts[r.test], xx = res[r.test], hid2 = r.test > 0;
        li += "<p>A(z) <code>" + esc(r.name) + "</code> állomány " + (r.none ? "nem jött létre" : "tartalma eltér a vártól") +
            (hid2 ? " (más adatokat tartalmazó bemeneti állománynál)" : "") + ".</p>";
        if (xx.err) li += err(xx, hid2);
        if (hid2 && tt[4]) li += exFileBox(tt[4], "A bemeneti állomány");
        li += "<p><b>Várt tartalom</b></p><pre>" + esc(exFLines(tt[5][r.name]).slice(0, 14).join("\n")) + "</pre>";
        li += "<p><b>A te állományod</b></p><pre>" + esc(r.none ? "(nincs)" : exFLines(xx.wr[r.name]).slice(0, 14).join("\n")) + "</pre>";
      } else if (r.kind === "kerdes") {
        li += "<p>A bekérésnél nem találtam a minta szerinti szöveget (<code>" + esc(p.q) + "</code>). A mintában látszik, mit kell kiírni a beírandó érték előtt.</p>";
      } else {
        var t = e.ts[r.test], x = res[r.test], hidden = r.test > 0 || !!t[2];
        if (x.err) li += err(x, hidden);
        if (r.none && !x.err) li += "<p>Nem találom a kimenetben a <code>" + p.n + ". feladat</code> fejlécet: minden eredmény elé külön sorba írd ki.</p>";
        else if (r.kind === "felirat" && !x.err) li += "<p>A számok lehetnek jók, de a felirat vagy a kiírás formátuma eltér a mintától.</p>";
        else if (hidden && !x.err && /rejtett|mind/.test(c.k)) li += "<p>A mintaadatokra jó lehet, de <b>ezekre az adatokra nem " +
            "működik</b>. Valószínűleg beleírtál valamit az adatokból, vagy egy különleges eset nem működik (üres találat, egyenlő értékek, határérték).</p>";
        if (hidden && t[4]) li += exFileBox(t[4], "A bemeneti állomány");
        if (hidden && (t[2] || t[0])) li += "<p><b>Az adatok</b></p>" + (t[2] ? exData(e, t[2]) : "") +
            (t[0] ? '<pre class="exmin">bemenet: ' + esc(t[0].replace(/\n/g, " ")) + "</pre>" : "");
        var wb = exBlocks(t[1])[p.n], gb = exGot(x, p, nz);
        li += "<p><b>Várt kimenet</b></p><pre>" + esc(p.n + ". feladat\n" + (wb || []).join("\n")) + "</pre>";
        li += "<p><b>A te kimeneted</b></p><pre>" + esc(gb ? p.n + ". feladat\n" + gb.join("\n") : "(nincs)") + "</pre>";
      }
    }
    li += "</li>";
  });
  var pc = Math.round(pts / total * 100), jegy = exJegy(pc, e.g === "m"), cnts = !st.over || auto, em = e.g === "m";
  var msg = "";
  if (cnts) {
    var r = (State.ex = State.ex || {})[e.id] || { b: 0, tot: total, n: 0 }, old = r.b;
    r.n++; r.tot = total;
    if (pts > r.b) { gain((pts - r.b) * 2); r.b = pts; msg = "Új legjobb eredmény! +" + (pts - old) * 2 + " XP"; }
    State.ex[e.id] = r;
    touch(); checkBadges(); save(); updateHeader();
  } else msg = "Ez már időn túli próba, ezért nem számít bele a legjobb eredményedbe.";
  box.innerHTML = '<h3>' + (auto ? "Lejárt az idő – " : "") + "Eredményed: " + pts + "/" + total + " pont (" + pc + "%)</h3>" +
    '<p class="exj">' +
      (em ? "Az emelt szintű gyakorlati vizsgán ez a feladat 120 pontból 50-et ér, a vizsga egészét az emelt szintű " +
          "százalékhatárok szerint értékelik (az alsó határok: 25, 33, 47 és 60%). Ha a másik két feladatod is ilyen arányú lenne, az eredmény " +
      jegy + "-" + (jegy === 5 ? "ös" : jegy === 3 ? "as" : "es") +
      " jegynek felelne meg. " : "Ha ez a teljes gyakorlati vizsga eredménye lenne, " + jegy + "-" +
      (jegy === 5 ? "ös" : jegy === 3 ? "as" : "es") + " jegynek felelne meg (a határok: 25, 40, 60, 80%). ") + esc(msg) + "</p>" +
    (nskip ? '<p class="mut">⚠ A rejtett adatokkal futtatott tesztek közül ' + nskip +
      " db-ot nem tudtam elvégezni, mert nem ismertem fel, hogyan tárolod el a feladatban megadott adatokat (a program az adatokat ugyanazokkal az elemekkel, ugyanabban a sorrendben várja, például külön sorozatokban, soronként vagy szótárban). Az ezektől függő szempontokra nem járt pont.</p>" : "") +
    '<ul class="exl">' + li + '</ul><div id="exan"></div>' +
    "<details><summary>Mintamegoldás (előbb próbálkozz magad!)</summary><pre>" + highlight(dblQuotes(e.m)) + "</pre></details>" +
    '<div class="rb"><button class="btn gh" onclick="exSetup(' + st.i + ')">Új próba</button>' + btnHtml("Másik feladatsor", "exams()", "gh") + '</div>';
  box.scrollIntoView({ block: "start" });
  pyAnalyze(code, e.m).then(function (L) { var a = $("exan"); if (a) a.innerHTML = anHtml(L); });
}

/* Az Eredmények oldal érettségi része. */
function exSummary() {
  if (!EX.length) return "";
  /* a feladatsorok is kis csempék, mint a jelvények: a legjobb pont, a próbák száma és egy sáv */
  function tile(e) {
    var r = exInfo(e.id), tot = r ? r.tot : exTotal(e), pc = r && tot ? Math.round(r.b / tot * 100) : 0;
    var cls = r ? " got t" + (pc >= 80 ? 3 : pc >= 60 ? 2 : 1) : "";
    return '<div class="bg' + cls + '"><i aria-hidden="true">' + (e.g === "h" ? "📚" : e.g === "m" ? "🎓" : "📝") + "</i><b>" + esc(e.n) + "</b>" +
      (r ? "<span>" + r.b + "/" + r.tot + " pont (" + pc + "%) · " + r.n + " próba" + (pc >= 100 ? " ✓" : "") +
        '</span><div class="bp" role="img" aria-label="' + pc + '%"><i style="width:' + pc + '%"></i></div>'
        : '<span>még nem próbáltad</span>') + "</div>";
  }
  var h = "<h3>Érettségi típusú feladatsorok</h3><div class=\"bdg\">" + EX.filter(function (e) { return e.g === "e"; }).map(tile).join("") + "</div>";
  var l = EX.filter(function (e) { return e.g === "h"; });
  var m = EX.filter(function (e) { return e.g === "m"; });
  return h + (l.length ? "<h3>Hosszabb gyakorló feladatsorok</h3><div class=\"bdg\">" + l.map(tile).join("") + "</div>" : "") +
    (m.length ? "<h3>Emelt szintű programozási feladatok</h3><div class=\"bdg\">" + m.map(tile).join("") + "</div>" : "");
}
