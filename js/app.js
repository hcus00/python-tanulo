/* Az alkalmazás működése: állapot, téma, témalista, leckék, feladatok, jelvények, ismétlés, keresés. */
var State = { xp: 0, done: {}, t: {}, w: {}, b: {}, st: 0, sd: "", best: 0, rc: 0, pl: 0, ex: {}, ft: {}, pt: {}, dg: {}, gl: 3, gc: 0, dmx: 0, cb: 0, cbm: 0, sv: 0, tr: 0 };
/* A haladás stabil kulcsokkal tárolódik (lásd tkey / qkey): téma "9/szamlalos-ciklus", feladat "9/szamlalos-ciklus/6".
   State.done: kész témák, State.t: megoldott feladatok, State.w: elrontott feladatok (ismétlőhöz), State.b: jelvények,
   State.st / State.sd / State.best: napi sorozat, State.rc: sikeresen ismételt feladatok, State.pl: járt a kódszerkesztőben,
   State.ex: érettségi feladatsorok eredményei {id: {b: legjobb pont, tot: összpont, n: próbák}}
   Játékosítás (js/game.js): State.ft: elsőre megoldott feladatok, State.pt: hibátlan témák, State.cb / State.cbm: elsőre helyes kombó (jelenlegi / legjobb),
   State.dg: a mai nap {d, n, got}, State.gl: napi cél (feladat), State.gc: teljesített napi célok, State.dmx: legtöbb feladat egy nap alatt,
   State.ow / State.ea: éjjel / korán megoldott feladat, State.sv: mentett .py fájlok, State.tr: lépésenkénti futtatások
   Kabala és XP-bolt (js/mascot.js): State.so: vásárlások {o, e, sp}, State.sb: vásárlások száma, State.fz / State.fzu: sorozatmentők (meglévő / elhasznált),
   State.mo: kabala kikapcsolva, State.mn: a kabala neve */
var curGrade = 9;      /* a kiválasztott évfolyam */
/* A tananyag „évfolyamai”: a 12-es azonosító az emelt szintű fakultáció (nem külön évfolyam). */
/* A 13-as azonosító a Teknőcgrafika fejezet (tananyag/teknoc): évfolyamtól független, a 9. évfolyam ciklusai után ajánlott. */
var GRADES = [9, 10, 11, 12, 13];
var GRADE_SHORT = { 9: "9.", 10: "10.", 11: "11.", 12: "Emelt", 13: "🐢" };
var GRADE_NAME = { 9: "9. évfolyam", 10: "10. évfolyam", 11: "11. évfolyam", 12: "Emelt szintű fakultáció", 13: "Teknőcgrafika" };
var GRADE_TAG = { 9: "9.", 10: "10.", 11: "11.", 12: "E", 13: "T" };   /* nagyon rövid jel (keresési találat, feladatlap) */
var reviewMode = false; /* igaz, ha az Ismétlő oldal van nyitva */

try { var saved = JSON.parse(localStorage.getItem("pyt")); if (saved) for (var sk in saved) State[sk] = saved[sk]; } catch (e) {}
try { var th = localStorage.getItem("pyt-th"); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
var save = function () { try { localStorage.setItem("pyt", JSON.stringify(State)); } catch (e) {} };

migrate();   /* js/migrate.js */
accApply();  /* a boltban vett felületszín (js/mascot.js) */

/* A témák címei és sorrendje a TOPICS kulcsaiból jön: TOPICS["<évfolyam>-<sorszám>"]. */
function topics(y) {
  var L = [];
  for (var i = 0; TOPICS[y + "-" + i]; i++) L.push(TOPICS[y + "-" + i]);
  return L;
}

/* Stabil kulcsok a haladáshoz. A felület a sorszámos helyet használja (p = "9-3", j = a feladat indexe), a mentett haladás
   viszont a téma azonosítóját (TOPICS[p].id, a fájlnévből) és a feladat id-jét, így a tananyag átrendezése nem rontja el. */
function tkey(p) { return TOPICS[p] && TOPICS[p].id ? TOPICS[p].id : p; }
function qkey(p, j) { return tkey(p) + "/" + TOPICS[p].t[j].id; }
function isDone(p) { return !!State.done[tkey(p)]; }
var posCache = null;   /* stabil kulcs -> sorszámos hely: témánál "9-3", feladatnál ["9-3", j] */
function posIdx() {
  if (posCache) return posCache;
  posCache = {};
  for (var p in TOPICS) if (TOPICS[p].id) {
    posCache[TOPICS[p].id] = p;
    TOPICS[p].t.forEach(function (q, j) { posCache[TOPICS[p].id + "/" + q.id] = [p, j]; });
  }
  return posCache;
}
function tpos(k) { var x = posIdx()[k]; return typeof x === "string" ? x : null; }
function qpos(k) { var x = posIdx()[k]; return x && typeof x !== "string" ? x : null; }

function curTheme() {
  var r = document.documentElement;
  return r.dataset.theme || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
}
function toggleTheme() {
  var d = curTheme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = d;
  try { localStorage.setItem("pyt-th", d); } catch (e) {}
  themeBtn();
}
/* a téma váltó gomb az aktuális témát mutatja (nap / hold, áttűnéssel; a CSS dönti el, melyik látszik), a felirata
   pedig azt, mire vált */
function themeBtn() {
  var b = $("th");
  if (!b) return;
  if (!b.querySelector(".ic")) b.innerHTML = '<span class="thi" aria-hidden="true">' + ico("sun", "ths") + ico("moon", "thm") + "</span>";
  var t = curTheme() === "dark" ? "Váltás világos témára" : "Váltás sötét témára";
  b.setAttribute("aria-label", t); b.title = t;
}
themeBtn();
if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme:dark)"); if (mq.addEventListener) mq.addEventListener("change", themeBtn); }

/* A tartalom kirakása: cls = "nar" (keskeny, egyoszlopos oldal) vagy üres (széles, oldalsávos elrendezés). */
/* közös oldalfej: Vissza gomb (pirula) és cím; minden aloldal ezt használja */
function pgBack(fn, label, cls) {
  return '<div class="pgb noprint' + (cls ? " " + cls : "") + '"><button type="button" class="pback" onclick="' + fn +
      '" title="' + label + '"><span class="arw" aria-hidden="true">' + ico("chevron-left") + '</span><span class="bt">' + label + '</span></button></div>';
}
/* aloldal: a Vissza gomb a tartalom (kártya) mellett (asztali gépen balra, keskeny képernyőn fölötte), azon kívül; a cím a kártya
   első sora, mellette az opcionális act gomb (lásd hdBtn). A kártyát a hívó zárja le. */
function pgCard(cls, title, fn, label, act) {
  return pgBack(fn, label) + '<div class="card' + (cls ? " " + cls : "") + '">' + pgTitle("h2", "pgt", title, act);
}
/* cím és mellette, jobbra egy kisebb gomb (például Visszajelzés, Nyomtatás) */
function pgTitle(tag, cls, title, act) {
  var h = "<" + tag + ' class="' + cls + '">' + title + "</" + tag + ">";
  return act ? '<div class="pgh">' + h + act + "</div>" : h;
}
/* a cím melletti gomb: ikon + rövid felirat (telefonon csak az ikon); a hosszabb leírás a title / aria-label */
function hdBtn(icon, label, onclick, desc) {
  return '<button type="button" class="hact noprint" onclick="' + onclick + '" title="' + desc + '" aria-label="' + desc + '">' +
      '<span aria-hidden="true">' + icon + '</span><span class="hl" aria-hidden="true">' + label + "</span></button>";
}
function setV(html, cls) {
  var v = $("v"), lm = /(^| )lap( |$)/.test(cls || ""), lg = $("logo");
  /* sub: aloldal (a tartalom a Vissza gombbal kezdődik), asztali gépen a gomb a tartalom mellé, balra kerül */
  v.className = (cls || "") + (/^<div class="pgb noprint">/.test(html) ? " sub" : ""); v.innerHTML = html;
  document.body.classList.remove("typing");
  /* a kvíz teljes képernyős nézetéből más oldalra lépve kilépünk a teljes képernyőből */
  if (document.fullscreenElement === v && cls !== "qzm") document.exitFullscreen().catch(function () {});
  /* az előző oldal lebegő „+XP” feliratai ne maradjanak az új oldalon */
  document.querySelectorAll(".xpf").forEach(function (x) { x.remove(); });
  /* a digitális feladatlapon a fejlécben csak a téma váltó gomb marad, a logó nem visz el a lapról */
  document.body.classList.toggle("lapmode", lm);
  if (lg) { lg.tabIndex = lm ? -1 : 0; if (lm) lg.setAttribute("aria-disabled", "true"); else lg.removeAttribute("aria-disabled"); }
}

/* ---- napi sorozat ---- */
function today(d) {
  d = d || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function yday() { var d = new Date(); d.setDate(d.getDate() - 1); return today(d); }
/* a sorozat él, ha ma vagy tegnap gyakoroltál, vagy ha a kihagyott napokat fedezik a sorozatmentők (js/mascot.js, XP-bolt) */
function streak() {
  if (State.sd === today() || State.sd === yday()) return State.st;
  var need = fzNeed();
  return need > 0 && need <= (State.fz || 0) ? State.st : 0;
}
function touch() {
  var t = today();
  if (State.sd === t) return;
  var need = State.sd === yday() ? 0 : fzNeed();
  if (need > 0 && need <= (State.fz || 0)) {
    State.fz -= need; State.fzu = (State.fzu || 0) + need;
    celebrate({ i: "🛡️", t: "A sorozatmentő megvédte a sorozatodat", s: need + " kihagyott nap · " + (State.st + 1) + " napos sorozat" });
    need = 0;
  }
  State.st = need === 0 && State.sd ? State.st + 1 : 1;
  State.sd = t;
  if (State.st > State.best) State.best = State.st;
}

/* ---- jelvények ---- */
function countSolved(fn) {
  var n = 0;
  for (var k in State.t) {
    var x = qpos(k);
    if (x && fn(TOPICS[x[0]].t[x[1]])) n++;
  }
  return n;
}
function gradeDone(y) { var L = topics(y); return L.length > 0 && L.every(function (_, i) { return isDone(y + "-" + i); }); }
/* Lebegő lépegetés a leckék között: a képernyő alján marad, így nem kell a lap tetejére vagy aljára görgetni. */
function nav(i) {
  var L = topics(curGrade), n = L.length;
  var btn = function (cls, j, ar, txt, lab) {
    return '<button class="fnb ' + cls + '" onclick="lesson(' + j + ')" aria-label="' + lab + ': ' + esc(L[j].n) + '" title="' +
        esc(L[j].n) + '"><span class="ar" aria-hidden="true">' + ar + '</span><span class="fl">' + txt + "</span></button>";
  };
  /* az „Összes téma” gomb is itt van, minden képernyőméreten */
  return '<div class="fnav" role="navigation" aria-label="Lépés a leckék között">' +
    '<button class="fnb hm" onclick="home()" aria-label="Összes téma" title="Összes téma">' + ico("chevrons-left") + "</button>" +
    (i > 0 ? btn("pv", i - 1, "←", "Előző", "Előző lecke") : '<span class="fnb sp"></span>') +
    '<span class="fnp" aria-label="' + (i + 1) + ". lecke, összesen " + n + '">' + (i + 1) + " / " + n + "</span>" +
    (i < n - 1 ? btn("nx", i + 1, "→", "Következő", "Következő lecke") : '<span class="fnb sp"></span>') + "</div>";
}
/* Gépelés közben (különösen telefonon, a billentyűzet fölött) a lebegő gombok elbújnak. */
(function () {
  var ty = function (e) { var t = e.target; return t && /^(TEXTAREA|INPUT)$/.test(t.tagName) && !/^(checkbox|radio|button)$/.test(t.type || ""); };
  addEventListener("focusin", function (e) { if (ty(e)) document.body.classList.add("typing"); });
  addEventListener("focusout", function (e) { if (ty(e)) document.body.classList.remove("typing"); });
})();

/* ---- leckék ---- */
/* Egy szakasz: [cím, szöveg, kód?, ábra-kulcs?]. A "Megoldás..." című szakasz lenyitható. */
var tryCodes = [];   /* az aktuális lecke kódpéldái a „Kipróbálom” gombokhoz */
function code(c) {
  var d = dblQuotes(c), b = "<pre>" + highlight(d) + "</pre>";
  if (runnable(d)) {
    tryCodes.push(d);
    var n = tryCodes.length - 1;
    b += '<div class="trys"><button class="btn gh try" onclick="rnTry(this,tryCodes[' + n + '])">▶ Kipróbálom</button>' +
      (predOk(d) ? '<button class="btn gh try" onclick="rnPredict(this,tryCodes[' + n + '])">🔮 Előbb tippelek</button>' : "") + '</div><div class="rnbox"></div>';
  }
  return b;
}

/* Kulcsgondolat és Gyakori hiba dobozok (a szakasz s[4] eleme: {k: [szöveg], h: [[hibaüzenet, emberi nyelven, javítás]]}) */
function kbox(x) { return '<aside class="kb"><b>💡 Kulcsgondolat</b><p>' + textHtml(x) + "</p></aside>"; }
function hbox(h) {
  return '<aside class="hb"><b>⚠️ Gyakori hiba</b><code class="hbe">' + esc(dblQuotes(h[0])) +
      '</code><p><span>Emberi nyelven:</span> ' + textHtml(h[1]) + '</p><p><span>Javítás:</span> ' + textHtml(h[2]) + "</p></aside>";
}
function boxes(x) { return x ? x.k.map(kbox).join("") + x.h.map(hbox).join("") : ""; }
function sectionHtml(s, k) {
  var b = '<div class="tx">' + textHtml(s[1]) + "</div>" + (s[2] ? code(s[2]) : "") + (s[3] ? flowFig(s[3]) : "") + boxes(s[4]);
  return /^Megoldás/.test(s[0])
    ? '<details id="sec-' + k + '"><summary>' + s[0] + " (kattints a megnyitáshoz)</summary>" + b + "</details>"
    : '<h3 id="sec-' + k + '">' + s[0] + "</h3>" + b;
}

/* ---- keresés ---- */
var searchIdx = null;
var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
function buildIdx() {
  searchIdx = [];
  GRADES.forEach(function (y) {
    topics(y).forEach(function (e, i) {
      searchIdx.push({ y: y, i: i, n: e.n, fn: fold(e.n), s: e.s.map(function (s, k) { return { k: k, t: s[0], ft: fold(s[0]), f: fold(s[0] +
          " " + s[1].replace(/<[^>]*>/g, "") + " " + (s[2] || "")) }; }) });
    });
  });
}
function srch(q) {
  var tl = $("tl"), sr = $("sr"), sd = $("side");
  var T = fold(q).split(/\s+/).filter(Boolean);
  sd.classList.toggle("srch", T.length > 0);
  if (!T.length) { sr.innerHTML = ""; tl.style.display = ""; return; }
  if (!searchIdx) buildIdx();
  var res = [];
  searchIdx.forEach(function (e) {
    var tt = T.every(function (w) { return e.fn.indexOf(w) >= 0; });
    var hit = e.s.filter(function (s) { return T.every(function (w) { return s.f.indexOf(w) >= 0 || e.fn.indexOf(w) >= 0; }); });
    /* a találati alcím: előbb az, amelynek a címében szerepelnek a szavak */
    var best = hit.filter(function (s) { return T.every(function (w) { return s.ft.indexOf(w) >= 0; }); })[0] || hit[0];
    if (tt || hit.length) res.push({ e: e, sc: (tt ? 0 : 1), h: best });
  });
  res.sort(function (a, b) { return a.sc - b.sc; });
  tl.style.display = "none";
  sr.innerHTML = res.length ? '<div class="tgrid">' + res.slice(0, 20).map(function (r) {
    return '<button class="tp" onclick="openL(' + r.e.y + "," + r.e.i + (r.h ? "," + r.h.k : "") + ')"><b>' +
        GRADE_TAG[r.e.y] + '</b><span>' + esc(r.e.n) + (r.h ? '<br><small class="mut">' + esc(r.h.t) + "</small>" : "") + "</span></button>";
  }).join("") + "</div>" : '<p class="mut">Nincs találat.</p>';
}
function openL(y, i, k) { curGrade = y; lesson(i, k); }

/* ---- témalista ---- */
function mistakes() { return Object.keys(State.w).filter(function (k) { var x = qpos(k); return x && !TOPICS[x[0]].t[x[1]].k; }); }

function home() {
  reviewMode = false;
  updateHeader();
  var L = topics(curGrade), n = L.filter(function (_, i) { return isDone(curGrade + "-" + i); }).length, mk = mistakes().length;
  var nx = -1, hv = homeView();
  L.forEach(function (_, i) { if (nx < 0 && !isDone(curGrade + "-" + i)) nx = i; });
  setV('<div class="layout"><aside class="side" id="side" aria-label="Keresés, évfolyamok és eszközök">' +
    '<div class="sqr"><input id="sq" class="o sq" type="search" aria-label="Keresés a tananyagban" placeholder="Keresés a tananyagban…" oninput="srch(this.value)" autocomplete="off">' +
      /* telefonon egyetlen gomb vált a lista és a térkép között (a kereső mellett) */
      '<button class="btn gh vtg" onclick="setHomeView(\'' + (hv === "map" ? "list" : "map") + '\')" aria-label="' + (hv === "map" ? "Lista nézet" : "Térkép nézet") +
        '" title="' + (hv === "map" ? "Váltás lista nézetre" : "Váltás térkép nézetre") + '">' + (hv === "map" ? "☰" : "🗺️") + "</button></div>" +
    '<div class="sx"><div class="tabs">' + GRADES.map(function (y) { return '<button class="' + (y == curGrade ? "on" : "") +
      '" aria-label="' + GRADE_NAME[y] + '" aria-pressed="' + (y == curGrade) + '" onclick="curGrade=' + y + ';home()">' + GRADE_SHORT[y] + "</button>"; }).join("") + "</div>" +
    '<div class="prog"><span>' + GRADE_NAME[curGrade] + "</span><span>" + n + "/" + L.length + " téma kész</span></div>" +
    '<div class="bar"><i style="width:' + n / L.length * 100 + '%"></i></div>' +
    mscHome() +
    (nx >= 0 ? '<button class="btn go" onclick="lesson(' + nx + ')">▶ ' + (n ? "Folytatás" : "Kezdés") + ": " + (nx + 1) + ". " + L[nx].n + "</button>" : "") +
    '<div class="tools">' + btnHtml("⌨️ Kódszerkesztő", "play()", "gh") + btnHtml("🤖 Robot-labirintus", "robots()", "gh") + btnHtml("🧩 Mini-projektek", "projects()", "gh") +
      btnHtml("🎓 Érettségi mód", "exams()", "gh") +
    (mk ? '<button class="btn gh rv" onclick="review()">🔁 Ismétlő (' + mk + ")</button>" : "") + "</div></div></aside>" +
    '<div class="mn"><div class="mhr"><h2 class="mh">' + GRADE_NAME[curGrade] + "</h2>" +
      '<div class="tabs vsw" role="group" aria-label="Nézet"><button class="' + (hv === "list" ? "on" : "") + '" aria-pressed="' + (hv === "list") +
        '" onclick="setHomeView(\'list\')">☰ Lista</button><button class="' + (hv === "map" ? "on" : "") + '" aria-pressed="' + (hv === "map") +
        '" onclick="setHomeView(\'map\')">🗺️ Térkép</button></div></div>' +
    '<div id="sr"></div><div id="tl">' + (hv === "map" ? mapHtml(curGrade, L) : '<div class="tgrid col" style="--rows:' + Math.ceil(L.length / 2) + '">' +
    L.map(function (e, i) { var d = isDone(curGrade + "-" + i); return '<button class="tp' + (d ? " d" : "") + '" onclick="lesson(' +
        i + ')"><b aria-hidden="true">' + (d ? "✓" : i + 1) + "</b>" + (d ? '<span class="sr">Kész: </span>' : "") + "<span>" +
        e.n + "</span></button>"; }).join("") + "</div>") + "</div></div></div>");
}

/* ---- feladatok ---- */
var elemId = function (p, j) { return p + "-" + j; };

/* Kódolós / hibakereső feladat: szerkesztő + tesztek. */
function flHtml(fl) {
  return fl ? fl.map(function (f) { return "<p><b>A(z) <code>" + esc(f[0]) + "</code> fájl tartalma</b></p><pre>" + esc(f[1]) + "</pre>"; }).join("") : "";
}
function codeTask(q, p, j) {
  if (q.dr) return '<p><b>Ezt rajzold le</b> (a teknős a vászon közepéről, jobbra nézve indul)</p><div class="tdr" data-p="' + p + '" data-j="' + j + '"></div>' +
    rnHtml(q.st, { task: [p, j], check: true, file: true, input: false, model: q.m, draw: q.dr }) + hintBox(q, p, j);
  var t0 = q.ts[0];
  return flHtml(q.fl) +
    (t0[0] !== "" ? "<p><b>Példa bemenet</b></p><pre>" + esc(t0[0]) + "</pre>" : "") +
    "<p><b>Példa kimenet</b></p><pre>" + esc(t0[1]) + "</pre>" +
    rnHtml(q.st, { task: [p, j], tests: q.ts, check: true, file: true, input: /input\(/.test(q.st) || t0[0] !== "", sin: t0[0], files: q.fl || null, model: q.m }) +
    hintBox(q, p, j);
}

/* ---- lépcsőzetes tippek (kódolós és hibakereső feladatokhoz) ----
   A szintek: szerzői tipp (t), a megoldás szerkezete (s), a hiba helye (l: csak hibakereső), a megoldás eleje / a javított sorok (b), a teljes megoldás (m).
   Az első három szint ingyenes; a „b” és „m” szint megnyitása után a feladat már nem számít „elsőre” megoldottnak (nincs bónusz, a kombó megszakad). */
var hintStep = {};   /* hányadik tippnél tart a diák (csak a megnyitott oldalig él) */
var HINT_LABELS = {
  t: ["💡 Tipp", "💡 Tipp kérése"], s: ["🧩 A megoldás szerkezete", "🧩 Mi legyen a megoldásban?"], l: ["🔎 A hiba helye", "🔎 Hol a hiba?"],
  b: ["✏️ A megoldás eleje", "✏️ A megoldás eleje"], m: ["🔑 Teljes mintamegoldás", "🔑 Teljes mintamegoldás"]
};
function hintTiers(q) { return (q.hs || []).concat(q.m ? [["m", q.m]] : []); }
function hintOne(q, x) {
  var title = x[0] === "b" && q.bug ? "🛠 A javított sorok" : HINT_LABELS[x[0]][0];
  var body = x[0] === "t" ? '<div class="tx">' + x[1] + "</div>" : x[0] === "b" || x[0] === "m" ? "<pre>" + highlight(dblQuotes(x[1])) + "</pre>" : "<p>" + esc(x[1]) + "</p>";
  return '<div class="tpi"><b>' + title + "</b>" + body + "</div>";
}
function hintBtn(q, k) {
  var T = hintTiers(q), n = hintStep[k] || 0;
  if (n >= T.length) return "";
  var x = T[n], cost = x[0] === "b" || x[0] === "m";
  var lab = x[0] === "b" && q.bug ? "🛠 A javított sorok" : HINT_LABELS[x[0]][1];
  return '<button class="btn gh" onclick="hintNext(\'' + k + '\')">' + lab + " <small>(" + (n + 1) + "/" + T.length +
      (cost ? ", nincs „elsőre” bónusz" : "") + ")</small></button>";
}
function hintBox(q, p, j) {
  if (p === "0-0") return "";
  var k = elemId(p, j), T = hintTiers(q);
  if (!T.length) return "";
  return '<div class="tipp" id="tp_' + k + '"><div class="tpl" aria-live="polite">' +
      T.slice(0, hintStep[k] || 0).map(function (x) { return hintOne(q, x); }).join("") + "</div>" +
    '<div class="tpb">' + hintBtn(q, k) + "</div></div>";
}
function hintNext(k) {
  var m = /^(\d+-\d+)-(\d+)$/.exec(k), q = TOPICS[m[1]].t[m[2]], T = hintTiers(q), n = hintStep[k] || 0;
  if (n >= T.length) return;
  var x = T[n];
  hintStep[k] = n + 1;
  if (x[0] === "b" || x[0] === "m") { (State.hu = State.hu || {})[qkey(m[1], +m[2])] = 1; State.cb = 0; save(); }
  var box = $("tp_" + k), l = box.querySelector(".tpl");
  l.insertAdjacentHTML("beforeend", hintOne(q, x));
  box.querySelector(".tpb").innerHTML = hintBtn(q, k);
  var nb = box.querySelector(".tpb button");
  if (nb) nb.focus({ preventScroll: true }); else l.lastChild.setAttribute("tabindex", "-1"), l.lastChild.focus({ preventScroll: true });
}

/* Sorbarendezős (Parsons) feladat: a sorok össze vannak keverve, ▲▼ gombokkal rendezheted őket. */
function parsonsHtml(q, p, j) {
  var L = q.pz.map(function (s, i) { return { s: s, i: i }; }), tries = 0;
  do {
    for (var a = L.length - 1; a > 0; a--) { var b = Math.floor(Math.random() * (a + 1)), x = L[a]; L[a] = L[b]; L[b] = x; }
  } while (L.every(function (o, i) { return o.s === q.pz[i]; }) && ++tries < 20);
  return '<ol class="pz" id="pz_' + elemId(p, j) + '">' + L.map(function (o) {
    return '<li><span class="pl">' + highlight(dblQuotes(o.s)) +
        '</span><span class="pb"><button onclick="pzMove(this,-1)" aria-label="Feljebb: ' + esc(dblQuotes(o.s).trim()) +
        '">▲</button><button onclick="pzMove(this,1)" aria-label="Lejjebb: ' + esc(dblQuotes(o.s).trim()) + '">▼</button></span></li>';
  }).join("") + '</ol><button class="btn chk" onclick="pzCheck(\'' + p + "'," + j + ')">Ellenőrzés</button>';
}
function pzMove(b, d) {
  var li = b.closest("li"), o = li.parentNode;
  if (d < 0 && li.previousElementSibling) o.insertBefore(li, li.previousElementSibling);
  else if (d > 0 && li.nextElementSibling) o.insertBefore(li.nextElementSibling, li);
  var fb = $("f_" + o.id.slice(3));
  if (fb) fb.textContent = "A sor most a(z) " + (Array.prototype.indexOf.call(o.children, li) + 1) + ". helyen áll a(z) " + o.children.length + " közül.";
}
function pzCheck(p, j) {
  if (p === "0-0" && LAP && LAP.nf) return;
  if (locked(p, j)) return;
  var q = TOPICS[p].t[j], box = $("f_" + elemId(p, j));
  var tx = [].map.call($("pz_" + elemId(p, j)).querySelectorAll(".pl"), function (e) { return e.textContent; });
  var good = tx.filter(function (t, i) { return t === q.pz[i]; }).length;
  if (good === tx.length) return onCorrect(p, j);
  /* más, de szintén helyes sorrend? (a tesztek eldöntik) */
  if (q.ts) {
    box.textContent = "Tesztelés…";
    var T = q.ts, k = 0, code = tx.join("\n");
    (function next() {
      if (k >= T.length) return onCorrect(p, j);
      pyRun(code, T[k][0], T[k][3], false, false, T[k][4] || q.fl).then(function (x) {
        if (!x.err && rnNorm(x.out) === rnNorm(T[k][1])) { k++; next(); } else pzBad(p, j, good, tx.length);
      }).catch(function () { pzBad(p, j, good, tx.length); });
    })();
  } else pzBad(p, j, good, tx.length);
}
function pzBad(p, j, good, n) {
  bad(p, j);
  $("f_" + elemId(p, j)).textContent = "Még nem jó a sorrend (" + good + " sor van a helyén a(z) " + n + "-ból). Gondold végig, mi az, ami előbb kell, hogy létezzen!";
}

/* Nyomkövetési táblázat: a rejtett cellákat kell kitölteni. Az első sor a kezdőállapot (a ciklus előtt, ez a minta),
   a többi a ciklus 1., 2., ... lefutása UTÁNI állapot. A kód sorszámozva látszik, a ciklus ki van emelve. */
function trLabel(ri) { return ri === 0 ? "Kezdet" : ri + ". futás után"; }
function trPre(q) {
  var L = dblQuotes(q.c).replace(/\n$/, "").split("\n"), T = q.tr;
  return '<pre class="trpre" aria-label="A program, a figyelt ciklus a(z) ' + T.at + '. sorban kezdődik.">' + L.map(function (s, i) {
    var n = i + 1;
    return '<span class="tl' + (n === T.at ? " on" : n > T.at && n <= (T.to || T.at) ? " lp" : "") + '">' + (highlight(s) || "&#8203;") + "</span>";
  }).join("") + "</pre>";
}
function traceHtml(q, p, j) {
  var T = q.tr, hid = {}, rowHid = {}, id = elemId(p, j);
  T.hid.forEach(function (h) { hid[h[0] + "," + h[1]] = 1; rowHid[h[0]] = 1; });
  return (T.at ? '<p class="trcap" id="trc_' + id + '"><b>🔍 Figyelt ciklus: ' + T.at +
      '. sor.</b> A táblázat a ciklus <b>lefutásai utáni</b> állapotot mutatja. Az 1. sor a kezdőállapot (a ciklus előtt), ez a minta.</p>' : "") +
    '<div class="tw"><table class="trt"' + (T.at ? ' aria-describedby="trc_' + id + '"' : "") + '><thead><tr><th scope="col">' +
      esc(T.h || "") + "</th>" + T.cols.map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
    T.rows.map(function (r, ri) {
      return '<tr' + (rowHid[ri] ? "" : ' class="ex"') + '><th scope="row">' + trLabel(ri) +
          (rowHid[ri] ? "" : '<span class="trm">minta</span>') + "</th>" + r.map(function (v, ci) {
        return hid[ri + "," + ci] ? '<td><input class="tc" data-r="' + ri + '" data-c="' + ci + '" aria-label="' +
            esc(T.cols[ci]) + ", " + trLabel(ri) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></td>' : "<td>" + esc(v) + "</td>";
      }).join("") + "</tr>";
    }).join("") + '</tbody></table></div><button class="btn chk" onclick="trCheck(\'' + p + "'," + j + ')">Ellenőrzés</button>';
}
function trCheck(p, j) {
  if (p === "0-0" && LAP && LAP.nf) return;
  if (locked(p, j)) return;
  var q = TOPICS[p].t[j], T = q.tr, nz = function (x) { return String(x).replace(/\s+/g, "").toLowerCase().replace(/'/g, '"'); };
  var tb = $("f_" + elemId(p, j)).parentNode, wrong = 0, empty = 0, shifted = true;
  tb.querySelectorAll("input.tc").forEach(function (inp) {
    var r = +inp.dataset.r, c = +inp.dataset.c, ok = nz(inp.value) === nz(T.rows[r][c]);
    if (inp.value.trim() === "") empty++;
    if (nz(inp.value) !== nz(T.rows[r - 1][c])) shifted = false;   /* mindenhová az előző sor értéke került: a futás ELŐTTI állapotot írta be */
    inp.classList.toggle("ok", ok); inp.classList.toggle("no", !ok);
    if (!ok) wrong++;
  });
  if (!wrong) return onCorrect(p, j);
  bad(p, j);
  $("f_" + elemId(p, j)).innerHTML = wrong + " cella nem jó" + (empty ? " (ebből " + empty + " üres)" : "") + ". " +
    (shifted ? "Úgy látom, minden sorba az <b>előző</b> sor értékét írtad be, vagyis a futás <b>előtti</b> állapotot. A táblázat " +
        "a futás <b>utáni</b> állapotot kéri: az <i>k.</i> sorba az kerül, amit a változók a ciklus <i>k.</i> lefutásának a végén tárolnak." : (q.h || "Kövesd végig a programot lépésenként!"));
}

/* Válaszlehetőség szövege: ha a szerző HTML-t írt bele (<code>, &lt; ...), azt megjelenítjük, különben szövegként kezeljük. */
function optHtml(o) {
  o = dblQuotes(o);
  return /<\/?(code|b|i|em|strong)>|&(lt|gt|amp);/.test(o) ? o : esc(o);
}

/* Egy feladat HTML-je (j az eredeti sorszám a lecke feladattömbjében; n a kijelzett sorszám). */
/* A válaszlehetőségek sorrendje: megjelenítéskor összekeverjük, hogy a jó válasz helyéből ne lehessen tippelni.
   Marad az eredeti sorrend, ha egy lehetőség a többire hivatkozik („mindkettő”, „egyik sem”, „a fentiek”). A rans() az eredeti sorszámot kapja. */
function optOrder(q) {
  var L = q.o.map(function (_, i) { return i; });
  if (q.o.some(function (o) { return /^(mind|az összes|egyik sem|a fenti|egyik se|a másik)/i.test(o.replace(/<[^>]*>/g, "").trim()); })) return L;
  for (var a = L.length - 1; a > 0; a--) { var b = Math.floor(Math.random() * (a + 1)), x = L[a]; L[a] = L[b]; L[b] = x; }
  return L;
}
function taskHtml(q, p, j, n) {
  var body;
  if (q.k) body = codeTask(q, p, j);
  else if (q.pz) body = parsonsHtml(q, p, j);
  else if (q.tr) body = traceHtml(q, p, j);
  else if (q.o) body = optOrder(q).map(function (k) {
    var o = q.o[k];
    return '<button class="o' + (q.oc ? " oc" : "") + '" data-i="' + k + '" onclick="rans(\'' + p + "'," + j + "," + k +
        ',this)">' + (q.oc ? '<span class="pl">' + highlight(dblQuotes(o)) + "</span>" : optHtml(o)) + "</button>";
  }).join("");
  else body = '<input id="in_' + elemId(p, j) +
      '" class="o" placeholder="Írd be a választ"><button class="btn chk" onclick="checkInput(\'' + p + "'," + j + ')">Ellenőrzés</button>';
  return '<div style="margin-bottom:20px"><div class="qh"><p><b>' + n + ". " +
      (q.lp ? '<span class="lpill" title="Lépcsős feladatsor: egyre kevesebb segítséggel">🪜 ' + q.lp + " lépcső</span>" : "") +
      (q.bug ? "🐞 " : q.pz ? "🧩 " : q.tr ? "🔍 " : "") + q.q + "</b></p>" +
    '<button class="fbi" aria-label="Visszajelzés erről a feladatról" title="Visszajelzés erről a feladatról" onclick="fbOpen(\'' + elemId(p, j) + '\')">💬</button></div>' +
    (q.g ? '<div class="task-fig">' + flowFig(q.g) + "</div>" : "") +
    (q.c ? (q.tr && q.tr.at ? trPre(q) : "<pre>" + highlight(dblQuotes(q.c)) + "</pre>") : "") + (q.k ? "" : flHtml(q.fl)) + body +
    '<div class="fb" id="f_' + elemId(p, j) + '" aria-live="polite"></div></div>';
}

/* Ugrás a lecke egy részéhez (alcím, gyakorló feladatok, Programozz!). */
function jump(id, instant) {
  var el = $(id);
  if (!el) return;
  if (el.tagName === "DETAILS") el.open = true;
  var d = document.querySelector("details.jump");
  if (d) d.open = false;
  var calm = instant || matchMedia("(prefers-reduced-motion:reduce)").matches || Math.abs(el.getBoundingClientRect().top) > innerHeight * 3;  /* nagy távolságnál a lassú, hosszú animáció zavaró */
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  el.setAttribute("tabindex", "-1");
  try { el.focus({ preventScroll: true }); } catch (x) {}
}
/* az oldalsáv kiemeli, melyik résznél tartasz */
var spyT = 0;
function scrollSpy() {
  spyT = 0;
  var L = document.querySelectorAll(".si");
  if (!L.length) return;
  var cur = null;
  L.forEach(function (b) { var el = $(b.dataset.t); if (el && el.getBoundingClientRect().top <= 140) cur = b; });
  L.forEach(function (b) { b.classList.toggle("cur", b === cur); });
}
addEventListener("scroll", function () { if (!spyT) spyT = requestAnimationFrame(scrollSpy); }, { passive: true });

function lesson(i, goto) {
  reviewMode = false;
  scrollTo(0, 0);
  tryCodes = [];
  var p = curGrade + "-" + i, e = TOPICS[p], A = "", B = "", C = "", a = 0, b = 0, c = 0;
  e.t.forEach(function (q, j) { if (q.fo) C += taskHtml(q, p, j, ++c); else if (q.k) B += taskHtml(q, p, j, ++b); else A += taskHtml(q, p, j, ++a); });
  /* az ugrópontok: alcímek, gyakorló feladatok, Programozz! */
  var J = e.s.map(function (x, k) { return ["sec-" + k, x[0]]; });
  J.push(["gyak", "Gyakorló feladatok"]);
  if (B) J.push(["progr", "💻 Programozz!"]);
  if (C) J.push(["fofel", "⚔️ Főfeladat"]);
  var jb = function (cls) { return J.map(function (x) { return '<button class="' + cls + '" data-t="' + x[0] +
      '" onclick="jump(\'' + x[0] + '\')">' + esc(x[1]) + "</button>"; }).join(""); };
  var tocOff = false;
  try { tocOff = localStorage.getItem("pyt-toc") === "0"; } catch (x) {}
  var tt = "Tartalomjegyzék " + (tocOff ? "kinyitása" : "összecsukása");
  var toc = '<nav class="side toc" aria-label="' + GRADE_NAME[curGrade] +
      ' témái"><div class="tochd"><div class="tocrow"><button class="tocx" id="tocx" aria-expanded="' + !tocOff + '" aria-label="' + tt +
      '" title="' + tt + '" onclick="tocToggle()">' + ico("menu") + '</button><b class="tocgr">' + GRADE_NAME[curGrade] + "</b></div></div>" +
    '<div class="tocl" tabindex="0" role="region" aria-label="Témák listája">' + topics(curGrade).map(function (t, k) {
      return '<button class="ti' + (k === i ? " on" : "") + (isDone(curGrade + "-" + k) ? " d" : "") + '"' +
          (k === i ? ' aria-current="page"' : "") + ' onclick="lesson(' + k + ')"><b aria-hidden="true">' + (isDone(curGrade + "-" +
          k) ? "✓" : k + 1) + "</b>" + (isDone(curGrade + "-" + k) ? '<span class="sr">Kész: </span>' : "") + "<span>" + t.n +
          "</span></button>" + (k === i ? '<div class="sub" role="group" aria-label="A lecke részei">' + jb("si") + "</div>" : "");
    }).join("") + "</div></nav>";
  setV('<div class="layout' + (tocOff ? " tocoff" : "") + '">' + toc + '<div class="mn">' +
    '<details class="jump"><summary>☰ Ugrás a lecke részeihez</summary><div class="jl">' + jb("ji") + "</div></details>" +
    '<div class="card">' + pgTitle("h2", "lt", e.n, hdBtn("💬", "Visszajelzés", "fbOpen(\'" + p + "\')", "Visszajelzés ehhez a leckéhez")) +
      e.s.map(sectionHtml).join("") + "</div>" +
    '<div class="card" id="gyak"><h3 style="margin-top:0">Gyakorló feladatok</h3>' + A + '<div id="fb" aria-live="polite"></div></div>' +
    (B ? '<div class="card" id="progr"><h3 style="margin-top:0">💻 Programozz!</h3><div class="tx"><p>Írd meg a programot a ' +
        'szerkesztőben, és az <b>Ellenőrzés</b> gomb több tesztadattal is kipróbálja. ' +
        (e.t.some(function (q) { return q.bug; }) ? 'A 🐞 jelű feladatokban egy hibás programot kell kijavítanod. ' : '') +
        (e.t.some(function (q) { return q.fl; }) ? 'A fájlt használó feladatoknál a fájl tartalma a feladat leírásában látható, a ' +
            'futtató a program indulásakor létrehozza a fájlt a program mappájában. ' : '') +
        'Ezek a feladatok nem kötelezők a téma teljesítéséhez, de mindegyik 15 XP-t ér. Ha elakadsz, a <b>🔍 Lépésenként</b> gomb megmutatja, mit csinál a program. Saját gépen írt <code>.py</code> fájlt is betölthetsz.</p></div>' +
        B + "</div>" : "") +
    (C ? '<div class="card boss" id="fofel"><h3 style="margin-top:0">⚔️ Témazáró főfeladat</h3><div class="tx"><p>' +
        (isDone(p) ? "A téma kész, jöhet a próbatétel! " : "Akkor érdemes nekivágni, ha a téma gyakorló feladataival már megvagy. ") +
        "Ez egy nehezebb, több részből álló program, amelyben a téma szinte minden eszközére szükség lesz. <b>40 XP</b> és külön jelvény jár érte.</p></div>" +
        C + "</div>" : "") + nav(i) + "</div></div>");
  rnInit();
  lockSolved();
  if (goto != null) requestAnimationFrame(function () { jump("sec-" + goto, true); });
  scrollSpy();
}

/* A lecke melletti tartalomjegyzék összecsukása / kinyitása (a választás megmarad). */
function tocToggle() {
  var l = document.querySelector(".layout"), b = $("tocx");
  if (!l || !b) return;
  var off = l.classList.toggle("tocoff");
  b.setAttribute("aria-expanded", !off);
  var t = "Tartalomjegyzék " + (off ? "kinyitása" : "összecsukása");
  b.setAttribute("aria-label", t); b.title = t;
  try { localStorage.setItem("pyt-toc", off ? "0" : "1"); } catch (x) {}
}

/* ---- ismétlő: a korábban elrontott feladatok ---- */
function review() {
  reviewMode = true;
  scrollTo(0, 0);
  var K = mistakes().slice(0, 8);
  var h = pgCard("", "🔁 Ismétlő", "home()", "Összes téma") +
      '<div class="tx"><p>Ezeket a feladatokat korábban elrontottad legalább egyszer. Ha most hibátlanul megoldod, kikerülnek a listából, és 5 XP-t kapsz.</p></div>';
  if (!K.length) h += '<p>🎉 Nincs több ismételnivaló feladat!</p>';
  else K.forEach(function (k, n) {
    var x = qpos(k), e = TOPICS[x[0]];
    h += '<p class="mut"><small>' + esc(e.n) + "</small></p>" + taskHtml(e.t[x[1]], x[0], x[1], n + 1);
  });
  setV(h + "</div>", "nar");
  lockSolved();
}

/* ---- eredmények ---- */
function awards(at) {
  reviewMode = false;
  scrollTo(0, 0);
  var solved = countSolved(one), total = 0, li = lvInfo(), d = dayState(), g = goalN();
  GRADES.forEach(function (y) { topics(y).forEach(function (e) { total += e.t.length; }); });
  var n = BADGES.filter(function (b) { return State.b[b.id]; }).length;
  /* a legközelebbi jelvények: a legnagyobb haladású, még meg nem szerzettek */
  var nxt = BADGES.filter(function (b) { return !State.b[b.id] && badgeGoal(b) > 1 && b.v() > 0; })
    .sort(function (a, b) { return b.v() / badgeGoal(b) - a.v() / badgeGoal(a); }).slice(0, 3);
  var badge = function (b) {
    var got = State.b[b.id], v = Math.min(b.v(), badgeGoal(b)), pc = Math.round(v / badgeGoal(b) * 100);
    return '<div class="bg t' + b.t + (got ? " got" : "") + '"><i aria-hidden="true">' + b.i + "</i><b>" + b.n + "</b><span>" +
        b.d + (got ? " <em>(" + got + ")</em>" : "") + "</span>" +
      (!got && badgeGoal(b) > 1 ? '<div class="bp" role="img" aria-label="' + v + " a(z) " + badgeGoal(b) + '-ból"><i style="width:' + pc +
          '%"></i></div><small>' + v + " / " + badgeGoal(b) + "</small>" : "") + "</div>";
  };
  setV(pgCard("", "🏅 Eredmények", "home()", "Összes téma") +
    '<div class="lvcard"><div class="lvn" aria-hidden="true">' + li.L + '</div><div class="lvt"><b>' + li.L + ". szint · " +
      esc(li.name) + '</b><div class="bar"><i style="width:' + li.pct + '%"></i></div>' +
    "<span>" + li.cur + " / " + li.need + " XP a(z) " + (li.L + 1) + ". szintig</span></div></div>" +
    '<div class="goal"><span><b>Napi cél:</b> ' + Math.min(d.n, g) + " / " + g + " feladat" + (d.got ? " ✓" : "") +
      '</span><span class="gchips" role="group" aria-label="Napi cél beállítása">' +
    [3, 5, 10].map(function (x) { return '<button class="chip' + (g === x ? " on" : "") + '" aria-pressed="' + (g === x) +
        '" onclick="setGoal(' + x + ')">' + x + "</button>"; }).join("") + "</span></div>" +
    '<div class="stats">' +
    '<div><b>' + State.xp + '</b><span>XP</span></div><div><b>' + streak() + '</b><span>napos sorozat</span></div><div><b>' +
      State.best + '</b><span>leghosszabb sorozat</span></div>' +
    '<div><b>' + solved + "/" + total + '</b><span>megoldott feladat</span></div><div><b>' + Object.keys(State.done).length +
      '</b><span>kész téma</span></div><div><b>' + Object.keys(State.ft || {}).length + '</b><span>elsőre megoldva</span></div>' +
    '<div><b>' + (State.cbm || 0) + '</b><span>legjobb kombó</span></div><div><b>' + (State.gc || 0) +
      '</b><span>teljesített napi cél</span></div><div><b>' + Object.keys(State.pt || {}).length + '</b><span>hibátlan téma</span></div></div>' +
    mscCard() +
    (nxt.length ? '<h3>Ezek vannak legközelebb</h3><div class="bdg">' + nxt.map(badge).join("") + "</div>" : "") +
    '<h3>Jelvények (' + n + "/" + BADGES.length + ')</h3><div class="bdg">' + BADGES.map(badge).join("") +
    '</div>' + exSummary() + '</div>', "nar");
  if (at && $(at)) $(at).scrollIntoView({ block: "start" });
}

/* ---- kódszerkesztő (szabad programozás) ---- */
function play(code, sin, shared) {
  reviewMode = false;
  scrollTo(0, 0);
  State.pl = 1; checkBadges(); save();
  var dflt = code == null;
  setV(pgCard("", "⌨️ Kódszerkesztő", "home()", "Összes téma") +
    (shared ? '<p class="fb shr">🔗 Ezt a programot linken kaptad. Futtasd, nézd meg lépésenként, és próbálj módosítani rajta. A ' +
        'saját példányod, a küldőét nem írod át.</p>' : "") +
    '<div class="tx"><p>Itt bármilyen Python-programot kipróbálhatsz. Ha az <code>input()</code> kér adatot, írd a <b>Bemenet</b> mezőbe, soronként egy értéket. A <b>🔍 Lépésenként</b> gombbal végigkövetheted, mit csinál a program. A saját gépen írt <code>.py</code> fájlt is betöltheted, a <b>🔗 Megosztás linkkel</b> gombbal pedig elküldheted valakinek a programodat. A <code>turtle</code> modullal rajzolhatsz is. <a href="#" onclick="info(\'sze\');return false">Részletek a szerkesztőről</a></p></div>' +
    rnHtml(dflt ? 'nev = input("Hogy hívnak? ")\nprint("Szia, " + nev + "!")' : code, { file: true, share: true, sin: dflt ? "Bence" : (sin || ""), input: dflt ? true : (/input\(/.test(code) || !!sin) }) + "</div>", "nar");
  rnInit();
}

/* ---- útválasztás a link # utáni részéből: #k=… (megosztott program), #lap=… (digitális feladatlap) ---- */
function route() {
  var h = location.hash || "", m, r = routeGo(h);
  if (r) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  return r;
}
function routeGo(h) {
  var m;
  if ((m = /^#k=([\w-]+)$/.exec(h))) {
    try { var o = JSON.parse(b64d(m[1])); if (typeof o.c === "string") { play(o.c, o.i || "", true); return true; } } catch (e) {}
    toast("A link sérült, ezt a programot nem sikerült megnyitni.");
  } else if ((m = /^#lap=([\w-]+)$/.exec(h)) && window.lapOpen) {
    return lapOpen(m[1]);
  }
  return false;
}
addEventListener("hashchange", function () { if (location.hash) route(); });

/* ---- válaszok ---- */
/* Egy feladat csak egyszer adható be sikeresen: a megoldott feladat lezárul, nem lehet újra beadni (így XP-t sem lehet
   vele gyűjteni). Kivétel az Ismétlő: ott a korábban elrontott feladat még egyszer megoldható, utána ott is lezárul. */
function solved(p, j) { return p === DZQ ? dzSolvedToday() : p !== "0-0" && !!(TOPICS[p] && State.t[qkey(p, j)]); }
function locked(p, j) { return solved(p, j) && !(reviewMode && State.w[qkey(p, j)]); }
function lockTask(p, j, fresh) {
  var box = $("f_" + elemId(p, j)), q = TOPICS[p] && TOPICS[p].t[j];
  if (!box || !q) return;
  var w = box.parentNode;
  w.classList.add("locked");
  w.querySelectorAll("button.o, input.o, input.tc, .pz button, .chk, .ck").forEach(function (e) { e.disabled = true; });
  if (fresh) return;   /* most oldotta meg: a „Helyes!” üzenet marad */
  /* korábban megoldott feladat: a helyes válasz látszik */
  if (q.o) { var ok = w.querySelector('button.o[data-i="' + q.a + '"]'); if (ok) ok.classList.add("ok"); }
  else if (q.i && !q.k) { var inp = $("in_" + elemId(p, j)); if (inp) inp.value = dblQuotes(q.i[0]); }
  else if (q.tr) w.querySelectorAll("input.tc").forEach(function (x) { x.value = q.tr.rows[+x.dataset.r][+x.dataset.c]; x.classList.add("ok"); });
  box.textContent = "✓ Ezt a feladatot már megoldottad.";
  box.classList.add("done");
}
/* a lap összes megoldott feladatának lezárása (lecke, Ismétlő) */
function lockSolved() {
  [].forEach.call(document.querySelectorAll('#v .fb[id^="f_"]'), function (b) {
    var m = /^f_(\d+-\d+)-(\d+)$/.exec(b.id);
    if (m && TOPICS[m[1]] && locked(m[1], +m[2])) lockTask(m[1], +m[2]);
  });
}
function bad(p, j) {
  if (p === "0-0") return lapBad(j);
  if (p === DZQ) return dzBad();
  var k = qkey(p, j);
  State.w[k] = (State.w[k] || 0) + 1; State.cb = 0; save();
  sfx("bad"); mscWrong(State.w[k]);
  var b = $("f_" + elemId(p, j));
  if (b) fxTask(b.parentNode, "shk");
}

/* Helyes válasz: XP (elsőre-, kombó-, napi és téma-bónuszokkal), sorozat, jelvények, téma kész-e. */
function onCorrect(p, j) {
  if (p === "0-0") return lapOk(j);
  if (p === DZQ) return dzOk();
  var e = TOPICS[p], q = e.t[j], k = qkey(p, j), tk = tkey(p), m = "Helyes! 🎉", bonus = { xp: 0, t: [] }, base = 0;
  var box = $("f_" + elemId(p, j)), host = box && box.parentNode, hour = new Date().getHours();
  if (!State.t[k]) {
    State.t[k] = 1; base = q.fo ? 40 : q.k ? 15 : 10;
    if (q.fo) celebrate({ i: "⚔️", t: "Főfeladat teljesítve!", s: e.n, big: true });
    if (!State.w[k] && !(State.hu && State.hu[k])) {
      /* elsőre helyes (megoldás-részlet megnézése nélkül): bónusz és kombó */
      State.ft[k] = 1; State.cb++;
      if (State.cb > State.cbm) State.cbm = State.cb;
      var fb = 5 + (State.cb % 5 === 0 ? 10 : 0);
      bonus.xp += fb; bonus.t.push("⚡ elsőre +" + fb + (State.cb >= 3 ? " (kombó ×" + State.cb + ")" : ""));
    }
    dayTick(bonus);
    if (hour >= 22 || hour < 5) State.ow = 1;
    if (hour >= 5 && hour < 7) State.ea = 1;
  }
  if (reviewMode && State.w[k]) { delete State.w[k]; bonus.xp += 5; State.rc++; bonus.t.push("🔁 ismétlés +5"); }
  touch();
  /* a kódolós feladatok nem kötelezők a téma teljesítéséhez */
  var was = State.done[tk];
  if (e.t.every(function (t, x) { return t.k || State.t[qkey(p, x)]; })) State.done[tk] = 1;
  if (State.done[tk] && !was) {
    bonus.xp += 25; bonus.t.push("✅ téma kész +25");
    var req = e.t.map(function (t, x) { return t.k ? null : qkey(p, x); }).filter(Boolean);
    var perfect = req.length >= 3 && req.every(function (x) { return State.ft[x]; });
    if (perfect) { State.pt[tk] = 1; bonus.xp += 15; bonus.t.push("💎 hibátlan +15"); }
    var gd = gradeDone(+p.split("-")[0]);
    if (gd) { bonus.xp += 100; bonus.t.push("🎓 évfolyam kész +100"); }
    celebrate({ i: gd ? "🎓" : perfect ? "💎" : "✅", t: gd ? GRADE_NAME[+p.split("-")[0]] + " kész!" : perfect ? "Hibátlan téma!" : "A téma kész!", s: e.n, big: gd ? 2 : true });
  }
  var tot = base + bonus.xp;
  var parts = (base ? ["+" + base + " XP"] : []).concat(bonus.t);
  if (parts.length) m += " " + parts.join(" · ");
  gain(tot);
  checkBadges();
  save(); updateHeader();
  sfx("ok");
  if (box) {
    if (q.k) box.textContent = m;
    else box.innerHTML = m + (q.e ? '<br><span style="font-weight:400">' + q.e + "</span>" : "");
    if (tot) floatTxt(box, "+" + tot + " XP");
    fxTask(host, "win");
    if (base) mscCorrect(bonus);
  }
  lockTask(p, j, true);
  if (State.done[tk] && $("fb")) $("fb").innerHTML = '🏆 A téma kész! ' + btnHtml("Vissza a témákhoz", "home()");
}

function rans(p, j, k, b) {
  if (p === "0-0" && LAP && LAP.nf) return lapSel(j, k, b);
  if (locked(p, j)) return;
  if (k !== TOPICS[p].t[j].a) { b.classList.add("bad"); b.disabled = true; bad(p, j); $("f_" + elemId(p, j)).textContent = "Nem egészen, gondold át újra!"; return; }
  b.classList.add("ok");
  b.parentNode.querySelectorAll(".o").forEach(function (x) { x.disabled = true; });
  onCorrect(p, j);
}

/* Beírt válasz: kis-nagybetű és a szóközök száma nem számít. */
function checkInput(p, j) {
  if (p === "0-0" && LAP && LAP.nf) return;
  if (locked(p, j)) return;
  var nz = function (x) { return x.trim().toLowerCase().replace(/\s+/g, " "); };
  var q = TOPICS[p].t[j], v = nz($("in_" + elemId(p, j)).value);
  if (q.i.some(function (a) { return nz(a) === v; })) onCorrect(p, j);
  else { bad(p, j); $("f_" + elemId(p, j)).innerHTML = "Még nem az. " + (q.h || "Nézd át újra a példát!"); }
}

/* ---- az oldalváltás után: oldalcím, fókusz a tartalomra (képernyőolvasóhoz, billentyűzethez); görgethető kódblokkok elérhetősége ---- */
function fixScroll() {
  Array.prototype.forEach.call(document.querySelectorAll("#v pre:not(.hlp)"), function (p) {
    if (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1) { if (!p.hasAttribute("tabindex")) p.tabIndex = 0; }
  });
}
(function () {
  var v = $("v"), first = true, h = 0;
  new MutationObserver(function () {
    /* a témalistán (h2.mh: az évfolyam neve) állandó az oldalcím, a többi nézeten a nézet címe szerepel benne */
    var t = v.querySelector("h2:not(.mh)");
    document.title = t ? t.textContent.replace(/^[^\p{L}\p{N}]+/u, "") + " – PyTanuló" : "PyTanuló – Python és algoritmizálás";
    if (first) first = false; else v.focus({ preventScroll: true });
    clearTimeout(h); h = setTimeout(fixScroll, 60);
  }).observe(v, { childList: true });
  new MutationObserver(function () { clearTimeout(h); h = setTimeout(fixScroll, 60); }).observe(v, { childList: true, subtree: true });
  addEventListener("resize", function () { clearTimeout(h); h = setTimeout(fixScroll, 150); });
})();

/* ---- fejléc-menü: Eredmények, Szószedet, Puska, Információ ---- */
/* [ikon, felirat, onclick, data-i]; az ikon és a felirat függvény is lehet (például a hangok kapcsolója) */
var MENU = [["📚", "Szószedet, hibakártyák, puska", "refs()"], ["📝", "Feladatlap generátor", "sheet()"],
  ["📽️", "Kivetítős kvíz", "quiz()"], ["ℹ️", "Információ", "info()", "inf"]];
function menuDot() {
  var n = false; try { n = infoNew(); } catch (e) {}
  var b = $("mnb"); if (b) b.classList.toggle("nw", n);
  var i = document.querySelector("#mnl [data-i=inf]"); if (i) i.classList.toggle("nw", n);
}
function menu(open) {
  var l = $("mnl"), b = $("mnb");
  var show = open == null ? l.hidden : open;
  if (show) {
    l.innerHTML = MENU.map(function (m) {
      return '<button type="button"' + (m[3] ? ' data-i="' + m[3] + '"' : "") + ' onclick="menu(false);' + m[2] +
          '"><span aria-hidden="true">' + (typeof m[0] === "function" ? m[0]() : m[0]) + "</span> " + (typeof m[1] === "function" ? m[1]() : m[1]) + "</button>";
    }).join("");
  }
  l.hidden = !show;
  b.setAttribute("aria-expanded", show);
  if (show) { menuDot(); var f = l.querySelector("button"); if (f) f.focus(); }
}
addEventListener("click", function (e) { var l = $("mnl"); if (l && !l.hidden && !e.target.closest(".mw")) menu(false); });
addEventListener("keydown", function (e) {
  var l = $("mnl");
  if (!l || l.hidden) return;
  if (e.key === "Escape") { menu(false); $("mnb").focus(); }
  else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    var L = [].slice.call(l.querySelectorAll("button")), k = L.indexOf(document.activeElement);
    e.preventDefault(); L[(k + (e.key === "ArrowDown" ? 1 : L.length - 1)) % L.length].focus();
  }
});

/* ---- offline használat (service worker + a Pyodide gyorsítótárazása) ---- */
var CANSW = "serviceWorker" in navigator && /^https?:$/.test(location.protocol);
function offBtn() {
  if (!CANSW) return "";
  var on = false;
  try { on = localStorage.getItem("pyt-off") === "1"; } catch (e) {}
  return '<button class="btn gh" id="offb" onclick="offlinePrep()"' + (on ? " disabled" : "") + ">" +
      (on ? "✓ Offline is használható" : "📥 Offline használat") + "</button>";
}
function offlinePrep() {
  var b = $("offb");
  if (!b) return;
  b.disabled = true; b.textContent = "Letöltés… (kb. 10 MB)";
  var fail = function (m) { b.disabled = false; b.textContent = "📥 Offline használat"; toast(m); };
  navigator.serviceWorker.ready.then(function () {
    if (!navigator.serviceWorker.controller) return fail("Frissítsd az oldalt, és próbáld újra.");
    return pyLoad().then(function () {
      try { localStorage.setItem("pyt-off", "1"); } catch (e) {}
      b.textContent = "✓ Offline is használható";
      toast("Kész: az oldal és a Python internet nélkül is működik.");
    });
  }).catch(function () { fail("Nem sikerült letölteni. Internetkapcsolat kell hozzá."); });
}
if (CANSW) navigator.serviceWorker.register("sw.js").catch(function () {});

/* A lebegő gombok a lábléc fölé csúsznak, ha az látszik, így nem takarják a feliratot. */
(function () {
  var f = document.querySelector("footer.site"), de = document.documentElement;
  if (!f) return;
  function fb() { de.style.setProperty("--fb", Math.max(0, innerHeight - f.getBoundingClientRect().top) + "px"); }
  addEventListener("scroll", fb, { passive: true }); addEventListener("resize", fb);
  new MutationObserver(fb).observe(document.getElementById("v"), { childList: true });
  fb();
})();

menuDot();
sndBtn();
if (!route()) home();
