/*
 * Digitális feladatlap: a tanár a Feladatlap generátorból linket készít, a tanuló a linket megnyitva a lapot az oldalon oldja meg,
 * azonnali ellenőrzéssel (vagy, ha a tanár úgy kéri, csak a beadás után értékelve). A link a lap beállításait tartalmazza (nincs szerver), a feladatok a generátor ugyanazon összeállításából jönnek.
 * A feladatok egy virtuális témában (TOPICS["0-0"]) élnek, hogy a lecke-feladatok megjelenítői és ellenőrzői használhatók legyenek;
 * a válaszokat a onCorrect() / bad() a lapOk() / lapBad() függvényekhez irányítja, a haladást, XP-t és jelvényeket nem érintik.
 */
var LAP = null;
var LAPQ = "0-0";

/* ---- tanári oldal: link készítése ---- */
function lapLink(gi) {
  var c = sheetCfg, o = { t: c.title, s: c.sub, g: c.g, n: c.n, p: c.p, grp: c.grp, ord: c.order, seed: c.seed, b: c.band, bd: c.bands, gi: gi || 0, pl: sheetDoc ? sheetDoc.pool.length : 0, nf: c.nofb ? 1 : 0, nc: c.fcap === false ? 1 : 0 };
  return location.href.split("#")[0] + "#lap=" + b64e(JSON.stringify(o));
}
/* a Digitális változat panel: a begépelhető kód (táblára felírható) és a link; a link a vágólapra is kerül */
function lapCopy(gi) {
  if (!sheetDoc || !sheetDoc.groups[0].L.length) { toast("Előbb jelölj be témákat és feladatokat."); return; }
  var url = lapLink(gi), code = lapCode(gi), e = $("shlkb"), g2 = sheetCfg.grp > 1, dt = shDefault().title;
  var cust = (sheetCfg.title && sheetCfg.title !== dt) || sheetCfg.sub;
  if (e) e.innerHTML = '<div class="lapsh"><h3>🔗 Digitális változat' + (g2 ? " (" + (gi ? "B" : "A") + " csoport)" : "") + "</h3>" +
    (code ? '<p>A tanulók a PyTanuló kezdőlapján a <b>Feladatlap kóddal</b> gombra kattintva írják be ezt a kódot:</p>' +
      '<p class="lapkod" id="lapkod">' + code + "</p>" +
      (cust ? '<p class="mut"><small>A kód a lap címét és alcímét nem tartalmazza (a tanulóknál „' + shEsc(dt) +
          '” cím jelenik meg). Ha a cím fontos, a linket küldd el.</small></p>' : "") : "") +
    '<label class="rl" for="lapurl">' + (code ? "Vagy küldd el a linket" : "A tanulóknak szánt link") + ' (például a naplóban vagy e-mailben):</label>' +
    '<input id="lapurl" class="o shin" readonly value="' + shEsc(url) + '" onfocus="this.select()">' +
    '<p class="shact">' + (code ? btnHtml("📋 Kód másolása", "lapClip('lapkod')", "gh") : "") + btnHtml("📋 Link másolása", "lapClip('lapurl')", "gh") +
      btnHtml("Bezárás", "$('shlkb').innerHTML=''", "gh") + "</p></div>";
  lapClip("lapurl", true);
}
function lapClip(id, quiet) {
  var el = $(id); if (!el) return;
  var t = el.value != null && el.tagName === "INPUT" ? el.value : el.textContent;
  var ok = function () { toast(id === "lapkod" ? "A kód a vágólapra került." : "A link a vágólapra került. Küldd el a tanulóknak (például a naplóban vagy e-mailben)."); };
  var fb = function () { if (el.tagName === "INPUT") { el.focus(); el.select(); } if (!quiet) toast("Nem sikerült a vágólapra másolni: jelöld ki és másold kézzel."); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb();
}
function lapLinks() {
  var e = $("shlk");
  if (!e) return;
  var g2 = sheetCfg.grp > 1;
  e.innerHTML = '<button class="btn gh" onclick="lapCopy(0)">🔗 Digitális változat' + (g2 ? " (A)" : "") + "</button>" +
      (g2 ? btnHtml("🔗 Digitális változat (B)", "lapCopy(1)", "gh") : "");
}

/* ---- rövid kód: ugyanaz a lap, mint a linkkel, csak begépelhető formában ----
 * A kód a lap beállításait bitenként, tömören tárolja (szerver nincs, minden adat magában a kódban van), Crockford-féle
 * base32 betűkkel (0-9, A-Z az I, L, O, U nélkül; kis- és nagybetű, kötőjel, szóköz mindegy; I/L -> 1, O -> 0).
 * Felépítés (bitek): verzió 2 | csoport (A/B) 1 | két csoport 1 | csak beadás után 1 | ábrafelirat ki 1 | jegyhatárok 1 |
 * sorrend 2 | évfolyamok 4 + évfolyamonként a témák bitmaszkja | darabszámok (1 bit: alapértelmezett, különben típusonként
 * 1 + 5 bit) | pontok (1 bit: alapértelmezett, különben a használt típusokra 6 bit) | jegyhatárok (1 bit: alapértelmezett,
 * különben 4 × 7 bit) | azonosító (1 + 3 + 32 bit, ha legfeljebb 6 jegyű; különben 1 + 5 + 6 bit/jegy) | feladatbank mérete
 * mod 64 (6 bit) | ellenőrző összeg 10 bit. A cím és az alcím nem fér bele, azt csak a link viszi át.
 * Az ellenőrző összegbe az évfolyamok témaszáma is beleszámít: ha az oldal tananyaga azóta átrendeződött, a régi kód nem
 * nyit meg rossz lapot, hanem hibát jelez. */
var LC_ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", LC_ORD = ["tipus", "tema", "veletlen"], LC_BAND = [40, 55, 70, 85];
function lcSig() { return GRADES.map(function (y) { return topics(y).length; }).join(","); }
function lcSum(bits) {   /* 10 bites ellenőrző összeg (FNV-1a) a bitekből és a tananyag témaszámaiból */
  var h = 2166136261, s = bits + "|" + lcSig();
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h ^ (h >>> 10) ^ (h >>> 20)) & 1023;
}
function lcPut(a, v, n) { for (var i = n - 1; i >= 0; i--) a.push(Math.floor(v / Math.pow(2, i)) % 2); }
/* a lap beállításaiból kód (null, ha valami nem fér bele) */
function lapCode(gi) {
  var c = sheetCfg, a = [], dflt = shDefault();
  lcPut(a, 1, 2); lcPut(a, gi ? 1 : 0, 1); lcPut(a, c.grp > 1 ? 1 : 0, 1); lcPut(a, c.nofb ? 1 : 0, 1); lcPut(a, c.fcap === false ? 1 : 0, 1);
  lcPut(a, c.bands ? 1 : 0, 1); lcPut(a, Math.max(0, LC_ORD.indexOf(c.order)), 2);
  var gs = GRADES.map(function (y) { return c.g.some(function (k) { return k.split("-")[0] == y; }); });
  gs.forEach(function (b) { lcPut(a, b ? 1 : 0, 1); });
  GRADES.forEach(function (y, k) { if (gs[k]) topics(y).forEach(function (t, i) { lcPut(a, c.g.indexOf(y + "-" + i) >= 0 ? 1 : 0, 1); }); });
  var nd = SHEET_TYPES.every(function (t) { return c.n[t.k] === dflt.n[t.k]; });
  lcPut(a, nd ? 1 : 0, 1);
  if (!nd) SHEET_TYPES.forEach(function (t) { var n = c.n[t.k] | 0; lcPut(a, n ? 1 : 0, 1); if (n) lcPut(a, Math.min(31, n), 5); });
  var pd = SHEET_TYPES.every(function (t) { return !c.n[t.k] || c.p[t.k] === dflt.p[t.k]; });
  lcPut(a, pd ? 1 : 0, 1);
  if (!pd) SHEET_TYPES.forEach(function (t) { if (c.n[t.k]) lcPut(a, Math.max(0, Math.min(63, c.p[t.k] | 0)), 6); });
  var bdf = c.band.every(function (x, i) { return x === LC_BAND[i]; });
  lcPut(a, bdf ? 1 : 0, 1);
  if (!bdf) c.band.forEach(function (x) { lcPut(a, Math.max(1, Math.min(100, x | 0)), 7); });
  var sd = String(c.seed || "");
  if (!/^[0-9A-Z]{1,31}$/.test(sd)) return null;
  if (sd.length <= 6) { lcPut(a, 1, 1); lcPut(a, sd.length - 1, 3); lcPut(a, parseInt(sd, 36), 32); }
  else { lcPut(a, 0, 1); lcPut(a, sd.length, 5); sd.split("").forEach(function (ch) { lcPut(a, parseInt(ch, 36), 6); }); }
  lcPut(a, (sheetDoc ? sheetDoc.pool.length : 0) % 64, 6);
  lcPut(a, lcSum(a.join("")), 10);
  while (a.length % 5) a.push(0);
  var s = "";
  for (var i = 0; i < a.length; i += 5) s += LC_ABC[parseInt(a.slice(i, i + 5).join(""), 2)];
  return s.replace(/(.{4})(?=.)/g, "$1-");
}
/* kódból a link JSON-jával azonos szerkezetű objektum; hibánál {err: "…"} */
function lapDecode(code) {
  var s = String(code || "").toUpperCase().replace(/[\s-]/g, "").replace(/[IL]/g, "1").replace(/O/g, "0"), a = [];
  if (s.length < 15) return { err: "Ez túl rövid: a kód legalább 15 jelből áll (például AB12-CD34-EF56-GH78-J)." };
  for (var i = 0; i < s.length; i++) {
    var v = LC_ABC.indexOf(s[i]);
    if (v < 0) return { err: "A kódban nem szereplő jel van benne: „" + s[i] + "”." };
    lcPut(a, v, 5);
  }
  var p = 0, rd = function (n) { var v = 0; for (var k = 0; k < n; k++) { if (p >= a.length) throw 0; v = v * 2 + a[p++]; } return v; };
  try {
    if (rd(2) !== 1) throw 0;
    var o = { t: "", s: "", g: [], n: {}, p: {}, gi: rd(1) }, dflt = shDefault();
    o.grp = rd(1) ? 2 : 1; o.nf = rd(1); o.nc = rd(1); o.bd = !!rd(1); o.ord = LC_ORD[rd(2)] || "tipus";
    var gs = GRADES.map(function () { return rd(1); });
    GRADES.forEach(function (y, k) { if (gs[k]) topics(y).forEach(function (t, i) { if (rd(1)) o.g.push(y + "-" + i); }); });
    if (rd(1)) SHEET_TYPES.forEach(function (t) { o.n[t.k] = dflt.n[t.k]; });
    else SHEET_TYPES.forEach(function (t) { o.n[t.k] = rd(1) ? rd(5) : 0; });
    if (rd(1)) SHEET_TYPES.forEach(function (t) { o.p[t.k] = dflt.p[t.k]; });
    else SHEET_TYPES.forEach(function (t) { o.p[t.k] = o.n[t.k] ? rd(6) : dflt.p[t.k]; });
    o.b = rd(1) ? LC_BAND.slice() : [rd(7), rd(7), rd(7), rd(7)];
    if (rd(1)) { var ln = rd(3) + 1; o.seed = rd(32).toString(36).toUpperCase(); while (o.seed.length < ln) o.seed = "0" + o.seed; }
    else { var n2 = rd(5); o.seed = ""; for (var k = 0; k < n2; k++) o.seed += rd(6).toString(36).toUpperCase(); }
    o.plm = rd(6);
    var body = a.slice(0, p).join(""), sum = rd(10);
    if (a.slice(p).some(function (b) { return b; }) || a.length - p >= 5) throw 0;
    if (sum !== lcSum(body)) return { err: "A kód nem érvényes: valószínűleg elírás van benne, vagy az oldal tananyaga azóta megváltozott. Ellenőrizd, vagy kérd el a linket." };
    if (!o.g.length) throw 0;
    return o;
  } catch (e) {
    return { err: "A kód nem érvényes: valószínűleg elírás van benne (hiányzik vagy fölösleges egy jel). Ellenőrizd még egyszer." };
  }
}
/* tanulói kezdőfelület: kód (vagy a teljes link) beírása */
function lapEnter(msg) {
  reviewMode = false; scrollTo(0, 0);
  setV(pgCard("lapin", "📝 Digitális feladatlap", "home()", "Összes téma") +
    '<p>Írd be a tanárodtól kapott <b>kódot</b> (vagy illeszd be a feladatlap <b>linkjét</b>), és indítsd el a lapot. ' +
      'A kis- és nagybetű, a kötőjel és a szóköz nem számít.</p>' +
    '<form class="lapform" onsubmit="lapEnterGo();return false"><label class="rl" for="lapcode">A feladatlap kódja</label>' +
    '<div class="lapfrow"><input id="lapcode" class="o shin" autocomplete="off" autocapitalize="characters" spellcheck="false" ' +
      'placeholder="pl. AB12-CD34-EF56-GH78-J" aria-describedby="lapcerr"' + (msg ? ' aria-invalid="true"' : "") + ">" +
      '<button class="btn" type="submit">▶ Megnyitás</button></div>' +
    '<p id="lapcerr" class="fb' + (msg ? " no" : "") + '" aria-live="polite">' + (msg ? esc(msg) : "") + "</p></form>" +
    '<p class="mut"><small>A lap nem számít bele a tanulási haladásodba és az XP-dbe. A kódot a tanár a ' +
      "Feladatlap generátorban, a Digitális változat gombbal készíti.</small></p></div>", "nar");
  var i = $("lapcode"); if (i) i.focus();
}
function lapEnterGo() {
  var v = ($("lapcode").value || "").trim(), m = /#(lap|l)=([\w-]+)/.exec(v);
  if (!v) return lapErr("Írd be a kódot.");
  if (m && m[1] === "lap") { if (!lapOpen(m[2])) lapErr("A link sérült. Kérd el újra a tanárodtól."); return; }
  var o = lapDecode(m ? m[2] : v);
  if (o.err) return lapErr(o.err);
  lapOpenObj(o);
}
function lapErr(t) {
  var e = $("lapcerr"), i = $("lapcode");
  if (!e) return lapEnter(t);
  e.textContent = t; e.className = "fb no"; if (i) { i.setAttribute("aria-invalid", "true"); i.focus(); }
}

/* ---- tanulói oldal ---- */
function lapOpen(b64) {
  var o;
  try { o = JSON.parse(b64d(b64)); } catch (e) { o = null; }
  if (!o || !Array.isArray(o.g) || !o.n || !o.p) { toast("A feladatlap linkje sérült."); return false; }
  return lapOpenObj(o);
}
function lapOpenObj(o) {
  setV('<div class="card"><h2 class="pgt">📝 Feladatlap</h2><p class="mut" id="shld">A feladatok betöltése…</p></div>', "nar lap");
  var go = function () { sheetLoaded = true; lapStart(o); };
  if (typeof WB !== "undefined") go();
  else {
    var s = document.createElement("script");
    s.src = "js/data/lapbank.js";
    s.onload = go;
    s.onerror = function () { var e = $("shld"); if (e) e.textContent = "A feladatok nem tölthetők be (nincs kapcsolat?). Próbáld újra később."; };
    document.head.appendChild(s);
  }
  return true;
}
function lapStart(o, gi) {
  var c = shDefault();
  c.title = String(o.t || c.title).slice(0, 80); c.sub = String(o.s || "").slice(0, 80);
  c.g = o.g.filter(function (k) { return TOPICS[k]; });
  SHEET_TYPES.forEach(function (t) { if (typeof o.n[t.k] === "number") c.n[t.k] = Math.max(0, Math.min(30, o.n[t.k])); if (typeof o.p[t.k] === "number") c.p[t.k] = Math.max(0, Math.min(50, o.p[t.k])); });
  c.grp = o.grp > 1 ? 2 : 1; c.order = o.ord || "tipus"; c.seed = String(o.seed || c.seed).replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12);
  if (Array.isArray(o.b) && o.b.length === 4) c.band = o.b.map(function (x) { return Math.max(1, Math.min(100, +x || 50)); });
  c.bands = o.bd !== false; c.fcap = !o.nc;
  var D = shBuild(c);
  gi = gi == null ? (o.gi | 0) : gi;
  if (!D.groups[gi]) gi = 0;
  var L = D.groups[gi].L;
  if (!L.length) { setV('<div class="card"><h2 class="pgt">📝 Feladatlap</h2><p>Ebből a linkből nem jött ki feladat. Kérj új linket a tanárodtól.</p><p class="acts">' +
      btnHtml("Az oldal kezdőlapja", "home()", "gh") + '</p></div>', "nar lap"); return; }
  TOPICS[LAPQ] = { n: c.title, s: [], t: L.map(function (x) { return x.it.q; }) };
  LAP = { c: c, D: D, gi: gi, L: L, o: o, ok: {}, bad: {}, name: (LAP && LAP.name) || "", fin: false, nf: !!o.nf, sel: {} };
  lapView();
}
function lapPts(j) { return LAP.c.p[LAP.L[j].it.kind] || 0; }
function lapTotal() { return LAP.L.reduce(function (a, x) { return a + (LAP.c.p[x.it.kind] || 0); }, 0); }
function lapEarned() { var s = 0; LAP.L.forEach(function (x, j) { if (LAP.ok[j] && !LAP.bad[j]) s += lapPts(j); }); return s; }
function lapDone() { return Object.keys(LAP.ok).length; }
function lapGrade(pc) { var b = LAP.c.band; return pc >= b[3] ? 5 : pc >= b[2] ? 4 : pc >= b[1] ? 3 : pc >= b[0] ? 2 : 1; }

function lapTask(x, j) {
  var q = x.it.q, kind = x.it.kind, pt = LAP.c.p[kind] || 0;
  var pill = pt ? ' <span class="lappt">(' + pt + " pont)</span>" : "";
  if (kind === "kimenet" && /\n/.test(q.i[0])) {
    return '<div style="margin-bottom:20px"><p><b>' + (j + 1) + ". " + q.q + "</b>" + pill + "</p>" +
        (q.g ? '<div class="task-fig">' + flowFig(q.g) + "</div>" : "") + (q.c ? "<pre>" + highlight(dblQuotes(q.c)) + "</pre>" : "") +
      (q.bm !== undefined ? "<p><b>Bemenet</b> (soronként)</p><pre>" + esc(q.bm) + "</pre>" : "") +
      '<label class="rl" for="lk_' + j + '">A program kimenete (soronként egy kiírás):</label><textarea class="rin" id="lk_' +
        j + '" rows="' + Math.min(10, (q.i[0].match(/\n/g) || []).length + 2) + '" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>' +
      '<button class="btn" onclick="lapKim(' + j + ')">Ellenőrzés</button><div class="fb" id="f_' + elemId(LAPQ, j) + '" aria-live="polite"></div></div>';
  }
  return taskHtml(q, LAPQ, j, j + 1).replace("</b></p><button", "</b>" + pill + "</p><button");
}
function lapKim(j) {
  if (LAP.nf) return;
  var q = LAP.L[j].it.q, v = $("lk_" + j).value;
  if (rnNorm(v) === rnNorm(q.i[0])) return onCorrect(LAPQ, j);
  bad(LAPQ, j);
  $("f_" + elemId(LAPQ, j)).textContent = "Még nem egyezik a kimenet. Kövesd végig a programot sorról sorra!";
}
function lapView() {
  var c = LAP.c, N = LAP.L.length, g2 = LAP.D.groups.length > 1;
  var stale = LAP.o.plm != null ? LAP.D.pool.length % 64 !== LAP.o.plm : LAP.o.pl && LAP.D.pool.length !== LAP.o.pl;
  setV('<div class="card lapv"><h2 class="pgt">📝 ' + shEsc(c.title) + (g2 ? " – " + LAP.D.groups[LAP.gi].n + " csoport" : "") + "</h2>" +
    (c.sub ? '<p class="mut">' + shEsc(c.sub) + "</p>" : "") +
    (LAP.nf ? '<p>Oldd meg a feladatokat. A válaszaid helyességét <b>most még nem látod</b>: a lap végén a <b>Beadom</b> gombra ' +
        'kapod meg az értékelést, addig bármikor módosíthatod a válaszaidat. Ez a lap <b>nem számít bele</b> a tanulási haladásodba és az XP-dbe.</p>' :
      '<p>Oldd meg a feladatokat, és minden válaszod után azonnal látod, jó-e. A pontot az <b>elsőre helyes</b> megoldások érik. Ez a lap <b>nem számít bele</b> a tanulási haladásodba és az XP-dbe.</p>') +
    (stale ? '<p class="fb shr">Az oldal feladatbankja azóta bővült, ezért ez a lap eltérhet attól, amit a tanár a link készítésekor látott.</p>' : "") +
    '<div class="lapbar"><label for="lapn">Neved:</label><input id="lapn" class="o shin" maxlength="40" autocomplete="off" value="' +
      shEsc(LAP.name) + '" oninput="LAP.name=this.value">' +
    (g2 ? '<div class="seg" role="radiogroup" aria-label="Csoport">' +
      LAP.D.groups.map(function (g, i) { return '<label><input type="radio" name="lapg" value="' + i + '"' +
      (i === LAP.gi ? " checked" : "") + ' onchange="lapGroup(' + i + ')"><span>' + g.n + " csoport</span></label>"; }).join("") + "</div>" : "") + "</div>" +
    '<p class="lapst" id="lapst" aria-live="polite"></p><div class="bar" aria-hidden="true"><i id="lapbar" style="width:0%"></i></div></div>' +
    '<div class="card lapv" id="lapt">' + (FC_NOCAP = !c.fcap, LAP.L.map(function (x, j) { return '<div class="lapq" data-j="' +
      j + '">' + lapTask(x, j) + "</div>"; }).join("")) + "</div>" + (FC_NOCAP = false, "") +
    '<div class="card lapv" id="lapres"><button class="btn" id="lapfin" onclick="lapFinish()">' +
        (LAP.nf ? "Beadom, mutasd az eredményt" : "Befejezem, mutasd az eredményt") +
        '</button><div id="lapout" aria-live="polite"></div></div>', "nar lap" + (LAP.nf ? " lapnf" : ""));
  rnInit();
  if (LAP.nf) { var lt = $("lapt"); ["input", "click", "change"].forEach(function (ev) { lt.addEventListener(ev, function () { setTimeout(lapStatus, 0); }); }); }
  lapStatus();
}
function lapGroup(i) {
  if (i === LAP.gi) return;
  if (LAP.nf ? lapAnsN() : (lapDone() || Object.keys(LAP.bad).length)) {
    document.querySelector('input[name=lapg][value="' + LAP.gi + '"]').checked = true;
    toast("Már elkezdted a lapot, ezért a csoport nem váltható.");
    return;
  }
  lapStart(LAP.o, i);
}
function lapStatus() {
  var N = LAP.L.length, d = LAP.nf && !LAP.fin ? lapAnsN() : lapDone();
  var e = $("lapst"); if (e) e.textContent = LAP.nf && !LAP.fin ? d + " / " + N + " feladatra van válaszod · összesen " +
      lapTotal() + " pont" : d + " / " + N + " feladat megoldva · pont: " + lapEarned() + " / " + lapTotal();
  var b = $("lapbar"); if (b) b.style.width = (d / N * 100) + "%";
}
function lapOk(j) {
  if (!LAP.ok[j]) LAP.ok[j] = 1;
  var box = $("f_" + elemId(LAPQ, j));
  if (box) { box.textContent = LAP.bad[j] ? "Helyes! (de nem elsőre, így nem jár érte pont)" : "Helyes! 🎉" + (lapPts(j) ? " +" + lapPts(j) + " pont" : ""); }
  var q = LAP.L[j].it.q;
  if (box && q.e && !q.k) box.innerHTML += '<br><span style="font-weight:400">' + q.e + "</span>";
  lapStatus();
}
function lapBad(j) {
  if (!LAP.ok[j]) LAP.bad[j] = (LAP.bad[j] || 0) + 1;
  var b = $("f_" + elemId(LAPQ, j));
  if (b && !reduced()) fxTask(b.parentNode, "shk");
}
/* ---- „csak a beadás után” mód: a válaszok a beadáskor értékelődnek ---- */
function lapBox(j) { return document.querySelector('#lapt .lapq[data-j="' + j + '"]'); }
function lapSel(j, k, b) {
  LAP.sel[j] = k;
  b.parentNode.querySelectorAll(".o").forEach(function (x) { x.classList.remove("sel"); x.setAttribute("aria-pressed", "false"); });
  b.classList.add("sel"); b.setAttribute("aria-pressed", "true");
}
function lapNz(x) { return String(x).trim().toLowerCase().replace(/\s+/g, " "); }
function lapAnswered(j) {
  var q = LAP.L[j].it.q, b = lapBox(j), f = elemId(LAPQ, j), e;
  if (!b) return false;
  if (q.k) { e = b.querySelector(".rn textarea"); return !!e && e.value.trim() !== (q.st || "").trim(); }
  if (q.pz) return true;
  if (q.tr) return [].some.call(b.querySelectorAll("input.tc"), function (i) { return i.value.trim() !== ""; });
  if (q.o) return LAP.sel[j] != null;
  e = $("lk_" + j) || $("in_" + f);
  return !!e && e.value.trim() !== "";
}
function lapAnsN() { var n = 0; LAP.L.forEach(function (_, j) { if (lapAnswered(j)) n++; }); return n; }
/* a tesztek sorban; igaz, ha mind sikerül */
function lapTests(code, T, files) {
  var run = function (k) {
    if (k >= T.length) return Promise.resolve(true);
    var t = T[k], c2 = t[2] ? t[2] + "\n" + code.split("\n").slice(t[2].split("\n").length).join("\n") : code;
    return pyRun(c2, t[0], t[3], false, false, t[4] || files).then(function (x) {
      return !x.err && rnNorm(x.out) === rnNorm(t[1]) ? run(k + 1) : false;
    }, function () { return false; });
  };
  return run(0);
}
function lapEvalOne(j) {
  var q = LAP.L[j].it.q, b = lapBox(j), f = elemId(LAPQ, j), e;
  if (!b) return Promise.resolve(false);
  if (q.k) {
    e = b.querySelector(".rn");
    return e && editors[e.id] ? lapTests(e.querySelector("textarea").value, editors[e.id].tests, editors[e.id].files) : Promise.resolve(false);
  }
  if (q.pz) {
    var tx = [].map.call($("pz_" + f).querySelectorAll(".pl"), function (x) { return x.textContent; });
    if (tx.every(function (t, i) { return t === q.pz[i]; })) return Promise.resolve(true);
    return q.ts ? lapTests(tx.join("\n"), q.ts, q.fl) : Promise.resolve(false);
  }
  if (q.tr) {
    var nz = function (x) { return String(x).replace(/\s+/g, "").toLowerCase().replace(/'/g, '"'); };
    return Promise.resolve([].every.call(b.querySelectorAll("input.tc"), function (i) { return nz(i.value) === nz(q.tr.rows[+i.dataset.r][+i.dataset.c]); }));
  }
  if (q.o) return Promise.resolve(LAP.sel[j] === q.a);
  e = $("lk_" + j);
  if (e) return Promise.resolve(rnNorm(e.value) === rnNorm(q.i[0]));
  e = $("in_" + f);
  return Promise.resolve(!!e && q.i.some(function (a) { return lapNz(a) === lapNz(e.value); }));
}
function lapEvalAll() {
  var V = [], go = function (j) {
    if (j >= LAP.L.length) return Promise.resolve(V);
    return lapEvalOne(j).then(function (v) { V.push(!!v); return go(j + 1); });
  };
  return go(0);
}
function lapChips() {
  return '<div class="lapchips" role="list" aria-label="Feladatonként">' + LAP.L.map(function (x, j) {
    var ok = !!LAP.ok[j];
    return '<span role="listitem" class="lapchip ' + (ok ? "y" : "n") + '"><b>' + (j + 1) + ".</b> " + (ok ? "✓ helyes" : "✗ nem jó") + "</span>";
  }).join("") + "</div>";
}
function lapFinish() {
  if (!LAP.nf || LAP.fin) return lapRender();
  var b = $("lapfin"), out = $("lapout");
  if (b) b.disabled = true;
  out.textContent = "Értékelés… (a programokat le kell futtatni, ez pár másodperc is lehet)";
  lapEvalAll().then(function (V) {
    LAP.ok = {}; LAP.bad = {}; LAP.fin = true;
    V.forEach(function (v, j) {
      if (v) LAP.ok[j] = 1;
      var fb = $("f_" + elemId(LAPQ, j));
      if (fb) fb.innerHTML = v ? "✅ Helyes" + (lapPts(j) ? " (+" + lapPts(j) + " pont)" : "") : "❌ Nem helyes";
    });
    var t = $("lapt"); if (t) t.inert = true;
    if (b) b.hidden = true;
    lapStatus(); lapRender();
  }, function () { out.textContent = "Az értékelés nem sikerült (a Python nem töltődött be?). Próbáld újra."; if (b) b.disabled = false; });
}
function lapRender() {
  var tot = lapTotal(), got = lapEarned(), pc = tot ? Math.round(got / tot * 100) : 0, N = LAP.L.length, d = lapDone();
  var nm = (LAP.name || "").trim() || "(név nélkül)";
  var txt = LAP.c.title + (LAP.D.groups.length > 1 ? " – " + LAP.D.groups[LAP.gi].n + " csoport" : "") + " (azonosító: " +
      LAP.c.seed + ")\nNév: " + nm + "\nPont: " + got + " / " + tot + " (" + pc + "%)" +
    (LAP.c.bands ? "\nJegy: " + lapGrade(pc) : "") + "\n" + (LAP.nf ? "Helyes válasz" : "Megoldott feladat") + ": " + d + " / " + N;
  LAP.txt = txt;
  $("lapout").innerHTML = '<div class="lapres"><div class="lapbig">' + got + " / " + tot + " pont</div><p>" + pc + "%" +
      (LAP.c.bands ? " · érdemjegy: <b>" + lapGrade(pc) + "</b>" : "") + " · " + (LAP.nf ? "helyes válasz" : "megoldott feladat") + ": " + d + " / " + N +
    (d < N && !LAP.nf ? ' <span class="mut">(' + (N - d) + " feladat megoldatlan)</span>" : "") + "</p>" +
    '<p class="mut">Az eredményt a tanárod kérésére küldd el neki: másold ki a szöveget, vagy készíts róla képernyőképet.</p>' +
    '<pre class="lapt">' + esc(txt) + '</pre>' + btnHtml("📋 Eredmény másolása", "lapCopyRes()") + ' ' +
        btnHtml("Kilépek a feladatlapból", "home()", "gh") + '</div>' + (LAP.nf ? lapChips() : "");
  $("lapout").scrollIntoView({ block: "nearest" });
}
function lapCopyRes() {
  var done = function () { toast("Az eredmény a vágólapra került."); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(LAP.txt).then(done, function () { toast("A vágólap nem érhető el: jelöld ki és másold a szöveget."); }); else toast("A vágólap nem érhető el: jelöld ki és másold a szöveget.");
}
