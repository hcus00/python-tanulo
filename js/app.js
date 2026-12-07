/* Az alkalmazás működése: állapot, téma, témalista, leckék, feladatok, jelvények, ismétlés, keresés. */
var S = { xp: 0, done: {}, t: {}, w: {}, b: {}, st: 0, sd: "", best: 0, rc: 0, pl: 0, ex: {}, ft: {}, pt: {}, dg: {}, gl: 3, gc: 0, dmx: 0, cb: 0, cbm: 0, sv: 0, tr: 0 };
/* S.t: megoldott feladatok ("évf-téma-feladat"), S.w: elrontott feladatok (ismétlőhöz), S.b: jelvények,
   S.st / S.sd / S.best: napi sorozat, S.rc: sikeresen ismételt feladatok, S.pl: járt a kódszerkesztőben,
   S.ex: érettségi feladatsorok eredményei {id: {b: legjobb pont, tot: összpont, n: próbák}}
   Játékosítás (js/game.js): S.ft: elsőre megoldott feladatok, S.pt: hibátlan témák, S.cb / S.cbm: elsőre helyes kombó (jelenlegi / legjobb),
   S.dg: a mai nap {d, n, got}, S.gl: napi cél (feladat), S.gc: teljesített napi célok, S.dmx: legtöbb feladat egy nap alatt,
   S.ow / S.ea: éjjel / korán megoldott feladat, S.sv: mentett .py fájlok, S.tr: lépésenkénti futtatások */
var Y = 9;      /* a kiválasztott évfolyam */
/* A tananyag „évfolyamai”: a 12-es azonosító az emelt szintű fakultáció (nem külön évfolyam). */
var GR = [9, 10, 11, 12];
var GN = { 9: "9.", 10: "10.", 11: "11.", 12: "Emelt" };
var GL = { 9: "9. évfolyam", 10: "10. évfolyam", 11: "11. évfolyam", 12: "Emelt szintű fakultáció" };
var REV = false; /* igaz, ha az Ismétlő oldal van nyitva */

try { var saved = JSON.parse(localStorage.getItem("pyt")); if (saved) for (var sk in saved) S[sk] = saved[sk]; } catch (e) {}
try { var th = localStorage.getItem("pyt-th"); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
var save = function () { try { localStorage.setItem("pyt", JSON.stringify(S)); } catch (e) {} };

/* Tananyag-átrendezések: a mentett haladás (S.done, S.t, S.w) kulcsait átírjuk, hogy a megoldott feladatok megoldottak maradjanak.
   S.mv a már elvégzett átírások száma. Ha újra átrendezed a tananyagot, adj hozzá új lépést (a régieket ne töröld).
   1. lépés: a 9. évfolyam 2. fejezetéből kivált a „Hibaüzenetek és hibakeresés” fejezet, a Python alapjai feladatai átrendeződtek.
   2. lépés: a hibaüzenetes fejezet a 9. évfolyam végére (12. fejezet, a vegyes gyakorlók elé) került.
   3. lépés: az emelt szint új 12. fejezete (Rövidítések) a mintafeladat elé került.
   4. lépés: az emelt szint négy hosszú fejezete kettébomlott (táblás tételek, rendezés, függvények, rövidítések), a fejezetek száma 14-ről 18-ra nőtt. */
function migrate() {
  var v = S.mv || 0;
  if (v >= 4) return;
  var MAP1 = { "9-1-0": "9-1-5", "9-1-1": "9-1-6", "9-1-2": "9-1-7", "9-1-6": "9-1-8", "9-1-8": "9-1-9",
               "9-1-3": "9-2-4", "9-1-4": "9-2-6", "9-1-9": "9-2-7", "9-1-5": "9-2-8", "9-1-7": "9-2-11" };
  var step1 = function (k, m) { return MAP1[k] ? MAP1[k] : +m[1] >= 2 ? "9-" + (+m[1] + 1) + (m[2] || "") : k; };
  var step2 = function (k, m) { var n = +m[1]; return n === 2 ? "9-12" + (m[2] || "") : n >= 3 && n <= 12 ? "9-" + (n - 1) + (m[2] || "") : k; };
  /* 4. lépés: a régi emelt feladatazonosítók (fejezet-feladat, a „12-” nélkül) új helye */
  var MAP4 = {"2-5":"3-0", "2-6":"2-5", "2-7":"2-6", "2-8":"2-7", "2-9":"2-8", "2-10":"2-9", "2-11":"2-10", "2-12":"3-1", "2-13":"3-2", "2-14":"3-3", "2-15":"3-4", "2-16":"3-5", "2-17":"3-6", "2-18":"3-7", "2-19":"3-8", "2-20":"3-9", "2-21":"3-10", "2-22":"3-11", "2-23":"3-12", "2-24":"3-13", "2-25":"3-14", "3-0":"4-0", "3-1":"4-1", "3-2":"4-2", "3-3":"4-3", "3-4":"4-4", "3-5":"4-5", "3-6":"4-6", "3-7":"4-7", "3-8":"4-8", "3-9":"4-9", "3-10":"4-10", "3-11":"4-11", "3-12":"4-12", "4-0":"5-0", "4-1":"5-1", "4-2":"5-2", "4-3":"5-3", "4-4":"5-4", "4-5":"5-5", "4-6":"5-6", "4-7":"5-7", "4-8":"5-8", "4-9":"5-9", "4-10":"5-10", "4-11":"5-11", "4-12":"5-12", "4-13":"5-13", "4-14":"5-14", "5-0":"6-0", "5-1":"6-1", "5-2":"6-2", "5-3":"6-3", "5-4":"6-4", "5-5":"6-5", "5-6":"6-6", "5-7":"6-7", "5-8":"6-8", "5-9":"6-9", "5-10":"6-10", "5-11":"6-11", "5-12":"6-12", "5-13":"6-13", "5-14":"6-14", "5-15":"6-15", "6-0":"7-0", "6-1":"7-1", "6-2":"7-2", "6-3":"7-3", "6-4":"7-4", "6-5":"7-5", "6-6":"7-6", "6-7":"7-7", "6-8":"7-8", "6-9":"7-9", "6-10":"7-10", "6-11":"7-11", "6-12":"7-12", "6-13":"7-13", "6-14":"7-14", "6-15":"7-15", "6-16":"7-16", "6-17":"7-17", "6-18":"7-18", "6-19":"7-19", "6-20":"7-20", "7-0":"8-0", "7-1":"8-1", "7-2":"8-2", "7-3":"8-3", "7-4":"8-4", "7-5":"8-5", "7-6":"8-6", "7-7":"8-7", "7-8":"8-8", "7-9":"9-0", "7-10":"9-1", "7-11":"9-2", "7-12":"9-3", "7-13":"8-9", "7-14":"8-10", "7-15":"8-11", "7-16":"9-4", "7-17":"9-5", "7-18":"9-6", "7-19":"9-7", "7-20":"9-8", "7-21":"9-9", "8-0":"10-0", "8-1":"10-1", "8-2":"10-2", "8-3":"10-3", "8-4":"10-4", "8-5":"10-5", "8-6":"10-6", "8-7":"10-7", "8-8":"10-8", "8-9":"10-9", "8-10":"10-10", "8-11":"10-11", "8-12":"10-12", "8-13":"10-13", "8-14":"10-14", "8-15":"10-15", "9-0":"11-0", "9-1":"11-1", "9-2":"11-2", "9-3":"11-3", "9-4":"12-0", "9-5":"12-1", "9-6":"11-4", "9-7":"12-2", "9-8":"11-5", "9-9":"12-3", "9-10":"12-4", "9-11":"11-6", "9-12":"11-7", "9-13":"12-5", "9-14":"12-6", "9-15":"11-8", "9-16":"11-9", "9-17":"12-7", "9-18":"11-10", "9-19":"11-11", "9-20":"11-12", "9-21":"11-13", "9-22":"11-14", "10-0":"13-0", "10-1":"13-1", "10-2":"13-2", "10-3":"13-3", "10-4":"13-4", "10-5":"13-5", "10-6":"13-6", "10-7":"13-7", "10-8":"13-8", "10-9":"13-9", "10-10":"13-10", "10-11":"13-11", "10-12":"13-12", "10-13":"13-13", "10-14":"13-14", "11-0":"14-0", "11-1":"14-1", "11-2":"14-2", "11-3":"14-3", "11-4":"14-4", "11-5":"14-5", "11-6":"14-6", "11-7":"14-7", "11-8":"14-8", "11-9":"14-9", "11-10":"14-10", "11-11":"14-11", "11-12":"14-12", "11-13":"14-13", "11-14":"14-14", "12-0":"15-0", "12-1":"15-1", "12-2":"15-2", "12-3":"16-0", "12-4":"15-3", "12-5":"16-1", "12-6":"15-4", "12-7":"15-5", "12-8":"16-2", "12-9":"15-6", "12-10":"15-7", "12-11":"16-3", "12-12":"16-4", "12-13":"16-5", "12-14":"15-8", "12-15":"15-9", "12-16":"16-6", "12-17":"15-10", "12-18":"15-11", "13-0":"17-0", "13-1":"17-1", "13-2":"17-2", "13-3":"17-3", "13-4":"17-4", "13-5":"17-5", "13-6":"17-6", "13-7":"17-7", "13-8":"17-8", "13-9":"17-9", "13-10":"17-10", "13-11":"17-11"};
  var CH4 = { 3: 4, 4: 5, 5: 6, 6: 7, 8: 10, 10: 13, 11: 14, 13: 17 };   /* a nem bontott fejezetek új sorszáma */
  function mk(o) {
    var r = {}, k, m, q;
    for (k in o) {
      q = k;
      if (v < 2 && (m = /^9-(\d+)(-\d+)?$/.exec(k))) {
        if (v < 1) { q = step1(q, m); m = /^9-(\d+)(-\d+)?$/.exec(q); }
        q = step2(q, m);
      }
      /* 3. lépés: az emelt szint új 12. fejezete (Rövidítések) a mintafeladat elé került, a mintafeladat 13. lett */
      if (v < 3 && (m = /^12-12(-\d+)?$/.exec(k))) q = "12-13" + (m[1] || "");
      /* a feladatkulcsok a táblázat szerint, a fejezetkulcsokat lent külön számoljuk */
      if (v < 4 && (m = /^12-(\d+-\d+)$/.exec(q)) && MAP4[m[1]]) q = "12-" + MAP4[m[1]];
      r[q] = o[k];
    }
    return r;
  }
  var had = S.done["9-1"];
  var old12 = {};
  if (v < 4) for (var dk in S.done) if (/^12-\d+$/.test(dk)) old12[v < 3 && dk === "12-12" ? "12-13" : dk] = 1;   /* a 3. lépés előtt a mintafeladat még a 12. volt */
  S.t = mk(S.t); S.w = mk(S.w); S.done = mk(S.done);
  if (v < 4) {
    /* kész fejezetek: a nem bontottak új sorszámot kapnak, a kettébontottak két részre oszlanak (mindkettő kész, ha a régi kész volt) */
    for (dk in old12) delete S.done[dk];
    for (dk in old12) {
      var oc = +dk.slice(3);
      if (CH4[oc] != null) S.done["12-" + CH4[oc]] = 1;
      else if (oc < 2) S.done[dk] = 1;
      else [[2, 2, 3], [7, 8, 9], [9, 11, 12], [12, 15, 16]].forEach(function (g) { if (g[0] === oc) { S.done["12-" + g[1]] = 1; S.done["12-" + g[2]] = 1; } });
    }
    /* a régi állapotból nem kész, de most teljesen megoldott fejezetek */
    for (var ci = 0; R["12-" + ci]; ci++) {
      var ce = R["12-" + ci], cn = ce.t.filter(function (t) { return !t.k; });
      if (!S.done["12-" + ci] && cn.length && ce.t.every(function (t, x) { return t.k || S.t["12-" + ci + "-" + x]; }) && Object.keys(S.t).some(function (k) { return k.indexOf("12-" + ci + "-") === 0; })) S.done["12-" + ci] = 1;
    }
  }
  if (v < 1) [1, 12].forEach(function (c) {
    var e = R["9-" + c];
    if (e && (c === 1 ? had : e.t.some(function (t, x) { return S.t["9-" + c + "-" + x]; })))
      S.done["9-" + c] = e.t.every(function (t, x) { return t.k || S.t["9-" + c + "-" + x]; }) ? 1 : 0;
    if (!S.done["9-" + c]) delete S.done["9-" + c];
  });
  S.mv = 4;
  save();
}
migrate();

/* A témák címei és sorrendje a R kulcsaiból jön: R["<évfolyam>-<sorszám>"]. */
function topics(y) {
  var L = [];
  for (var i = 0; R[y + "-" + i]; i++) L.push(R[y + "-" + i]);
  return L;
}

function tgl() {
  var r = document.documentElement;
  var cur = r.dataset.theme || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
  var d = cur === "dark" ? "light" : "dark";
  r.dataset.theme = d;
  try { localStorage.setItem("pyt-th", d); } catch (e) {}
}

/* A tartalom kirakása: cls = "nar" (keskeny, egyoszlopos oldal) vagy üres (széles, oldalsávos elrendezés). */
/* közös oldalfej: Vissza gomb (pirula) és cím; minden aloldal ezt használja */
function pgBack(fn, label, cls) {
  return '<div class="pgb noprint' + (cls ? " " + cls : "") + '"><button type="button" class="pback" onclick="' + fn + '"><span class="arw" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span><span class="bt">' + label + '</span></button></div>';
}
function pgHead(title, fn, label) { return pgBack(fn, label) + '<h2 class="pgt">' + title + "</h2>"; }
function setV(html, cls) {
  var v = $("v"), lm = /(^| )lap( |$)/.test(cls || ""), lg = $("logo");
  v.className = cls || ""; v.innerHTML = html; document.body.classList.remove("typing");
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
function streak() { return (S.sd === today() || S.sd === yday()) ? S.st : 0; }
function touch() {
  var t = today();
  if (S.sd === t) return;
  S.st = S.sd === yday() ? S.st + 1 : 1;
  S.sd = t;
  if (S.st > S.best) S.best = S.st;
}

/* ---- jelvények ---- */
function cnt(fn) {
  var n = 0;
  for (var k in S.t) {
    var m = /^(\d+-\d+)-(\d+)$/.exec(k);
    if (m && R[m[1]] && R[m[1]].t[m[2]] && fn(R[m[1]].t[m[2]])) n++;
  }
  return n;
}
function gradeDone(y) { var L = topics(y); return L.length > 0 && L.every(function (_, i) { return S.done[y + "-" + i]; }); }
/* Lebegő lépegetés a leckék között: a képernyő alján marad, így nem kell a lap tetejére vagy aljára görgetni. */
function nav(i) {
  var L = topics(Y), n = L.length;
  var btn = function (cls, j, ar, txt, lab) {
    return '<button class="fnb ' + cls + '" onclick="lesson(' + j + ')" aria-label="' + lab + ': ' + esc(L[j].n) + '" title="' + esc(L[j].n) + '"><span class="ar" aria-hidden="true">' + ar + '</span><span class="fl">' + txt + "</span></button>";
  };
  return '<div class="fnav" role="navigation" aria-label="Lépés a leckék között">' +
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
var TRY = [];   /* az aktuális lecke kódpéldái a „Kipróbálom” gombokhoz */
function code(c) {
  var d = dq(c), b = "<pre>" + hl(d) + "</pre>";
  if (runnable(d)) {
    TRY.push(d);
    var n = TRY.length - 1;
    b += '<div class="trys"><button class="btn gh try" onclick="rnTry(this,TRY[' + n + '])">▶ Kipróbálom</button>' +
      (predOk(d) ? '<button class="btn gh try" onclick="rnPredict(this,TRY[' + n + '])">🔮 Előbb tippelek</button>' : "") + '</div><div class="rnbox"></div>';
  }
  return b;
}

/* Kulcsgondolat és Gyakori hiba dobozok (a szakasz s[4] eleme: {k: [szöveg], h: [[hibaüzenet, emberi nyelven, javítás]]}) */
function kbox(x) { return '<aside class="kb"><b>💡 Kulcsgondolat</b><p>' + dl(x) + "</p></aside>"; }
function hbox(h) {
  return '<aside class="hb"><b>⚠️ Gyakori hiba</b><code class="hbe">' + esc(dq(h[0])) + '</code><p><span>Emberi nyelven:</span> ' + dl(h[1]) + '</p><p><span>Javítás:</span> ' + dl(h[2]) + "</p></aside>";
}
function boxes(x) { return x ? x.k.map(kbox).join("") + x.h.map(hbox).join("") : ""; }
function sec(s, k) {
  var b = '<div class="tx">' + dl(s[1]) + "</div>" + (s[2] ? code(s[2]) : "") + (s[3] ? fig(s[3]) : "") + boxes(s[4]);
  return /^Megoldás/.test(s[0])
    ? '<details id="sec-' + k + '"><summary>' + s[0] + " (kattints a megnyitáshoz)</summary>" + b + "</details>"
    : '<h3 id="sec-' + k + '">' + s[0] + "</h3>" + b;
}

/* ---- keresés ---- */
var IDX = null;
var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
function buildIdx() {
  IDX = [];
  GR.forEach(function (y) {
    topics(y).forEach(function (e, i) {
      IDX.push({ y: y, i: i, n: e.n, fn: fold(e.n), s: e.s.map(function (s, k) { return { k: k, t: s[0], ft: fold(s[0]), f: fold(s[0] + " " + s[1].replace(/<[^>]*>/g, "") + " " + (s[2] || "")) }; }) });
    });
  });
}
function srch(q) {
  var tl = $("tl"), sr = $("sr"), sd = $("side");
  var T = fold(q).split(/\s+/).filter(Boolean);
  sd.classList.toggle("srch", T.length > 0);
  if (!T.length) { sr.innerHTML = ""; tl.style.display = ""; return; }
  if (!IDX) buildIdx();
  var res = [];
  IDX.forEach(function (e) {
    var tt = T.every(function (w) { return e.fn.indexOf(w) >= 0; });
    var hit = e.s.filter(function (s) { return T.every(function (w) { return s.f.indexOf(w) >= 0 || e.fn.indexOf(w) >= 0; }); });
    /* a találati alcím: előbb az, amelynek a címében szerepelnek a szavak */
    var best = hit.filter(function (s) { return T.every(function (w) { return s.ft.indexOf(w) >= 0; }); })[0] || hit[0];
    if (tt || hit.length) res.push({ e: e, sc: (tt ? 0 : 1), h: best });
  });
  res.sort(function (a, b) { return a.sc - b.sc; });
  tl.style.display = "none";
  sr.innerHTML = res.length ? '<div class="tgrid">' + res.slice(0, 20).map(function (r) {
    return '<button class="tp" onclick="openL(' + r.e.y + "," + r.e.i + (r.h ? "," + r.h.k : "") + ')"><b>' + (r.e.y === 12 ? "E" : r.e.y + ".") + '</b><span>' + esc(r.e.n) + (r.h ? '<br><small class="mut">' + esc(r.h.t) + "</small>" : "") + "</span></button>";
  }).join("") + "</div>" : '<p class="mut">Nincs találat.</p>';
}
function openL(y, i, k) { Y = y; lesson(i, k); }

/* ---- témalista ---- */
function mistakes() { return Object.keys(S.w).filter(function (k) { var m = /^(\d+-\d+)-(\d+)$/.exec(k); return m && R[m[1]] && R[m[1]].t[m[2]] && !R[m[1]].t[m[2]].k; }); }

function home() {
  REV = false;
  hdr();
  var L = topics(Y), n = L.filter(function (_, i) { return S.done[Y + "-" + i]; }).length, mk = mistakes().length;
  var nx = -1;
  L.forEach(function (_, i) { if (nx < 0 && !S.done[Y + "-" + i]) nx = i; });
  setV('<div class="layout"><aside class="side" id="side" aria-label="Keresés, évfolyamok és eszközök">' +
    '<input id="sq" class="o sq" type="search" aria-label="Keresés a tananyagban" placeholder="🔎 Keresés a tananyagban…" oninput="srch(this.value)" autocomplete="off">' +
    '<div class="sx"><div class="tabs">' + GR.map(function (y) { return '<button class="' + (y == Y ? "on" : "") + '" aria-label="' + GL[y] + '" aria-pressed="' + (y == Y) + '" onclick="Y=' + y + ';home()">' + GN[y] + "</button>"; }).join("") + "</div>" +
    '<div class="prog"><span>' + GL[Y] + "</span><span>" + n + "/" + L.length + " téma kész</span></div>" +
    '<div class="bar"><i style="width:' + n / L.length * 100 + '%"></i></div>' +
    (nx >= 0 ? '<button class="btn go" onclick="lesson(' + nx + ')">▶ ' + (n ? "Folytatás" : "Kezdés") + ": " + (nx + 1) + ". " + L[nx].n + "</button>" : "") +
    '<div class="tools"><button class="btn gh" onclick="play()">⌨️ Kódszerkesztő</button><button class="btn gh" onclick="projects()">🧩 Mini-projektek</button><button class="btn gh" onclick="exams()">🎓 Érettségi mód</button><button class="btn gh" onclick="cheat()">🧾 Puska</button>' +
    (mk ? '<button class="btn gh" onclick="review()">🔁 Ismétlő (' + mk + ")</button>" : "") + "</div></div></aside>" +
    '<div class="mn"><h2 class="mh">' + GL[Y] + "</h2>" + '<div id="sr"></div><div id="tl"><div class="tgrid col" style="--rows:' + Math.ceil(L.length / 2) + '">' +
    L.map(function (e, i) { var d = S.done[Y + "-" + i]; return '<button class="tp' + (d ? " d" : "") + '" onclick="lesson(' + i + ')"><b aria-hidden="true">' + (d ? "✓" : i + 1) + "</b>" + (d ? '<span class="sr">Kész: </span>' : "") + "<span>" + e.n + "</span></button>"; }).join("") + "</div></div></div></div>");
}

/* ---- feladatok ---- */
var fid = function (p, j) { return p + "-" + j; };

/* Kódolós / hibakereső feladat: szerkesztő + tesztek. */
function flHtml(fl) {
  return fl ? fl.map(function (f) { return "<p><b>A(z) <code>" + esc(f[0]) + "</code> fájl tartalma</b></p><pre>" + esc(f[1]) + "</pre>"; }).join("") : "";
}
function codeTask(q, p, j) {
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
var HV = {};   /* hányadik tippnél tart a diák (csak a megnyitott oldalig él) */
var HT = {
  t: ["💡 Tipp", "💡 Tipp kérése"], s: ["🧩 A megoldás szerkezete", "🧩 Mi legyen a megoldásban?"], l: ["🔎 A hiba helye", "🔎 Hol a hiba?"],
  b: ["✏️ A megoldás eleje", "✏️ A megoldás eleje"], m: ["🔑 Teljes mintamegoldás", "🔑 Teljes mintamegoldás"]
};
function hintTiers(q) { return (q.hs || []).concat(q.m ? [["m", q.m]] : []); }
function hintOne(q, x) {
  var title = x[0] === "b" && q.bug ? "🛠 A javított sorok" : HT[x[0]][0];
  var body = x[0] === "t" ? '<div class="tx">' + x[1] + "</div>" : x[0] === "b" || x[0] === "m" ? "<pre>" + hl(dq(x[1])) + "</pre>" : "<p>" + esc(x[1]) + "</p>";
  return '<div class="tpi"><b>' + title + "</b>" + body + "</div>";
}
function hintBtn(q, k) {
  var T = hintTiers(q), n = HV[k] || 0;
  if (n >= T.length) return "";
  var x = T[n], cost = x[0] === "b" || x[0] === "m";
  var lab = x[0] === "b" && q.bug ? "🛠 A javított sorok" : HT[x[0]][1];
  return '<button class="btn gh" onclick="hintNext(\'' + k + '\')">' + lab + " <small>(" + (n + 1) + "/" + T.length + (cost ? ", nincs „elsőre” bónusz" : "") + ")</small></button>";
}
function hintBox(q, p, j) {
  if (p === "0-0") return "";
  var k = fid(p, j), T = hintTiers(q);
  if (!T.length) return "";
  return '<div class="tipp" id="tp_' + k + '"><div class="tpl" aria-live="polite">' + T.slice(0, HV[k] || 0).map(function (x) { return hintOne(q, x); }).join("") + "</div>" +
    '<div class="tpb">' + hintBtn(q, k) + "</div></div>";
}
function hintNext(k) {
  var m = /^(\d+-\d+)-(\d+)$/.exec(k), q = R[m[1]].t[m[2]], T = hintTiers(q), n = HV[k] || 0;
  if (n >= T.length) return;
  var x = T[n];
  HV[k] = n + 1;
  if (x[0] === "b" || x[0] === "m") { (S.hu = S.hu || {})[k] = 1; S.cb = 0; save(); }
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
  return '<ol class="pz" id="pz_' + fid(p, j) + '">' + L.map(function (o) {
    return '<li><span class="pl">' + hl(dq(o.s)) + '</span><span class="pb"><button onclick="pzMove(this,-1)" aria-label="Feljebb: ' + esc(dq(o.s).trim()) + '">▲</button><button onclick="pzMove(this,1)" aria-label="Lejjebb: ' + esc(dq(o.s).trim()) + '">▼</button></span></li>';
  }).join("") + '</ol><button class="btn" onclick="pzCheck(\'' + p + "'," + j + ')">Ellenőrzés</button>';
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
  var q = R[p].t[j], box = $("f_" + fid(p, j));
  var tx = [].map.call($("pz_" + fid(p, j)).querySelectorAll(".pl"), function (e) { return e.textContent; });
  var good = tx.filter(function (t, i) { return t === q.pz[i]; }).length;
  if (good === tx.length) return rok(p, j);
  /* más, de szintén helyes sorrend? (a tesztek eldöntik) */
  if (q.ts) {
    box.textContent = "Tesztelés…";
    var T = q.ts, k = 0, code = tx.join("\n");
    (function next() {
      if (k >= T.length) return rok(p, j);
      pyRun(code, T[k][0], T[k][3], false, false, T[k][4] || q.fl).then(function (x) {
        if (!x.err && rnNorm(x.out) === rnNorm(T[k][1])) { k++; next(); } else pzBad(p, j, good, tx.length);
      }).catch(function () { pzBad(p, j, good, tx.length); });
    })();
  } else pzBad(p, j, good, tx.length);
}
function pzBad(p, j, good, n) {
  bad(p, j);
  $("f_" + fid(p, j)).textContent = "Még nem jó a sorrend (" + good + " sor van a helyén a(z) " + n + "-ból). Gondold végig, mi az, ami előbb kell, hogy létezzen!";
}

/* Nyomkövetési táblázat: a rejtett cellákat kell kitölteni. Az első sor a kezdőállapot (a ciklus előtt, ez a minta),
   a többi a ciklus 1., 2., ... lefutása UTÁNI állapot. A kód sorszámozva látszik, a ciklus ki van emelve. */
function trLabel(ri) { return ri === 0 ? "Kezdet" : ri + ". futás után"; }
function trPre(q) {
  var L = dq(q.c).replace(/\n$/, "").split("\n"), T = q.tr;
  return '<pre class="trpre" aria-label="A program, a figyelt ciklus a(z) ' + T.at + '. sorban kezdődik.">' + L.map(function (s, i) {
    var n = i + 1;
    return '<span class="tl' + (n === T.at ? " on" : n > T.at && n <= (T.to || T.at) ? " lp" : "") + '">' + (hl(s) || "&#8203;") + "</span>";
  }).join("") + "</pre>";
}
function traceHtml(q, p, j) {
  var T = q.tr, hid = {}, rowHid = {}, id = fid(p, j);
  T.hid.forEach(function (h) { hid[h[0] + "," + h[1]] = 1; rowHid[h[0]] = 1; });
  return (T.at ? '<p class="trcap" id="trc_' + id + '"><b>🔍 Figyelt ciklus: ' + T.at + '. sor.</b> A táblázat a ciklus <b>lefutásai utáni</b> állapotot mutatja. Az 1. sor a kezdőállapot (a ciklus előtt), ez a minta.</p>' : "") +
    '<div class="tw"><table class="trt"' + (T.at ? ' aria-describedby="trc_' + id + '"' : "") + '><thead><tr><th scope="col">' + esc(T.h || "") + "</th>" + T.cols.map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
    T.rows.map(function (r, ri) {
      return '<tr' + (rowHid[ri] ? "" : ' class="ex"') + '><th scope="row">' + trLabel(ri) + (rowHid[ri] ? "" : '<span class="trm">minta</span>') + "</th>" + r.map(function (v, ci) {
        return hid[ri + "," + ci] ? '<td><input class="tc" data-r="' + ri + '" data-c="' + ci + '" aria-label="' + esc(T.cols[ci]) + ", " + trLabel(ri) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></td>' : "<td>" + esc(v) + "</td>";
      }).join("") + "</tr>";
    }).join("") + '</tbody></table></div><button class="btn" onclick="trCheck(\'' + p + "'," + j + ')">Ellenőrzés</button>';
}
function trCheck(p, j) {
  if (p === "0-0" && LAP && LAP.nf) return;
  var q = R[p].t[j], T = q.tr, nz = function (x) { return String(x).replace(/\s+/g, "").toLowerCase().replace(/'/g, '"'); };
  var tb = $("f_" + fid(p, j)).parentNode, wrong = 0, empty = 0, shifted = true;
  tb.querySelectorAll("input.tc").forEach(function (inp) {
    var r = +inp.dataset.r, c = +inp.dataset.c, ok = nz(inp.value) === nz(T.rows[r][c]);
    if (inp.value.trim() === "") empty++;
    if (nz(inp.value) !== nz(T.rows[r - 1][c])) shifted = false;   /* mindenhová az előző sor értéke került: a futás ELŐTTI állapotot írta be */
    inp.classList.toggle("ok", ok); inp.classList.toggle("no", !ok);
    if (!ok) wrong++;
  });
  if (!wrong) return rok(p, j);
  bad(p, j);
  $("f_" + fid(p, j)).innerHTML = wrong + " cella nem jó" + (empty ? " (ebből " + empty + " üres)" : "") + ". " +
    (shifted ? "Úgy látom, minden sorba az <b>előző</b> sor értékét írtad be, vagyis a futás <b>előtti</b> állapotot. A táblázat a futás <b>utáni</b> állapotot kéri: az <i>k.</i> sorba az kerül, amit a változók a ciklus <i>k.</i> lefutásának a végén tárolnak." : (q.h || "Kövesd végig a programot lépésenként!"));
}

/* Válaszlehetőség szövege: ha a szerző HTML-t írt bele (<code>, &lt; ...), azt megjelenítjük, különben szövegként kezeljük. */
function optHtml(o) {
  o = dq(o);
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
    return '<button class="o' + (q.oc ? " oc" : "") + '" data-i="' + k + '" onclick="rans(\'' + p + "'," + j + "," + k + ',this)">' + (q.oc ? '<span class="pl">' + hl(dq(o)) + "</span>" : optHtml(o)) + "</button>";
  }).join("");
  else body = '<input id="in_' + fid(p, j) + '" class="o" placeholder="Írd be a választ"><button class="btn" onclick="rin(\'' + p + "'," + j + ')">Ellenőrzés</button>';
  return '<div style="margin-bottom:20px"><div class="qh"><p><b>' + n + ". " + (q.lp ? '<span class="lpill" title="Lépcsős feladatsor: egyre kevesebb segítséggel">🪜 ' + q.lp + " lépcső</span>" : "") + (q.bug ? "🐞 " : q.pz ? "🧩 " : q.tr ? "🔍 " : "") + q.q + "</b></p>" +
    '<button class="fbi" aria-label="Visszajelzés erről a feladatról" title="Visszajelzés erről a feladatról" onclick="fbOpen(\'' + fid(p, j) + '\')">💬</button></div>' +
    (q.g ? '<div class="task-fig">' + fig(q.g) + "</div>" : "") +
    (q.c ? (q.tr && q.tr.at ? trPre(q) : "<pre>" + hl(dq(q.c)) + "</pre>") : "") + (q.k ? "" : flHtml(q.fl)) + body +
    '<div class="fb" id="f_' + fid(p, j) + '" aria-live="polite"></div></div>';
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
function spy() {
  spyT = 0;
  var L = document.querySelectorAll(".si");
  if (!L.length) return;
  var cur = null;
  L.forEach(function (b) { var el = $(b.dataset.t); if (el && el.getBoundingClientRect().top <= 140) cur = b; });
  L.forEach(function (b) { b.classList.toggle("cur", b === cur); });
}
addEventListener("scroll", function () { if (!spyT) spyT = requestAnimationFrame(spy); }, { passive: true });

function lesson(i, goto) {
  REV = false;
  scrollTo(0, 0);
  TRY = [];
  var p = Y + "-" + i, e = R[p], A = "", B = "", a = 0, b = 0;
  e.t.forEach(function (q, j) { if (q.k) B += taskHtml(q, p, j, ++b); else A += taskHtml(q, p, j, ++a); });
  /* az ugrópontok: alcímek, gyakorló feladatok, Programozz! */
  var J = e.s.map(function (x, k) { return ["sec-" + k, x[0]]; });
  J.push(["gyak", "Gyakorló feladatok"]);
  if (B) J.push(["progr", "💻 Programozz!"]);
  var jb = function (cls) { return J.map(function (x) { return '<button class="' + cls + '" data-t="' + x[0] + '" onclick="jump(\'' + x[0] + '\')">' + esc(x[1]) + "</button>"; }).join(""); };
  var tocOff = false;
  try { tocOff = localStorage.getItem("pyt-toc") === "0"; } catch (x) {}
  var tt = "Tartalomjegyzék " + (tocOff ? "kinyitása" : "összecsukása");
  var toc = '<nav class="side toc" aria-label="' + GL[Y] + ' témái"><div class="tochd"><div class="tocrow"><button class="back" onclick="home()" title="Összes téma" aria-label="Összes téma"><span class="arw" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span><span class="bt">Összes téma</span></button>' +
    '<button class="tocx" id="tocx" aria-expanded="' + !tocOff + '" aria-label="' + tt + '" title="' + tt + '" onclick="tocToggle()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg></button></div><b class="tocgr">' + GL[Y] + '</b></div>' +
    '<div class="tocl" tabindex="0" role="region" aria-label="Témák listája">' + topics(Y).map(function (t, k) {
      return '<button class="ti' + (k === i ? " on" : "") + (S.done[Y + "-" + k] ? " d" : "") + '"' + (k === i ? ' aria-current="page"' : "") + ' onclick="lesson(' + k + ')"><b aria-hidden="true">' + (S.done[Y + "-" + k] ? "✓" : k + 1) + "</b>" + (S.done[Y + "-" + k] ? '<span class="sr">Kész: </span>' : "") + "<span>" + t.n + "</span></button>" + (k === i ? '<div class="sub" role="group" aria-label="A lecke részei">' + jb("si") + "</div>" : "");
    }).join("") + "</div></nav>";
  setV('<div class="layout' + (tocOff ? " tocoff" : "") + '">' + toc + '<div class="mn">' + pgBack("home()", "Összes téma", "jumpback") +
    '<details class="jump"><summary>☰ Ugrás a lecke részeihez</summary><div class="jl">' + jb("ji") + "</div></details>" +
    '<div class="card"><h2 style="margin-top:0">' + e.n + "</h2>" + e.s.map(sec).join("") + "</div>" +
    '<div class="card" id="gyak"><h3 style="margin-top:0">Gyakorló feladatok</h3>' + A + '<div id="fb" aria-live="polite"></div></div>' +
    (B ? '<div class="card" id="progr"><h3 style="margin-top:0">💻 Programozz!</h3><div class="tx"><p>Írd meg a programot a szerkesztőben, és az <b>Ellenőrzés</b> gomb több tesztadattal is kipróbálja. ' + (e.t.some(function (q) { return q.bug; }) ? 'A 🐞 jelű feladatokban egy hibás programot kell kijavítanod. ' : '') + (e.t.some(function (q) { return q.fl; }) ? 'A fájlt használó feladatoknál a fájl tartalma a feladat leírásában látható, a futtató a program indulásakor létrehozza a fájlt a program mappájában. ' : '') + 'Ezek a feladatok nem kötelezők a téma teljesítéséhez, de mindegyik 15 XP-t ér. Ha elakadsz, a <b>🔍 Lépésenként</b> gomb megmutatja, mit csinál a program. Saját gépen írt <code>.py</code> fájlt is betölthetsz.</p></div>' + B + "</div>" : "") + '<p class="fbp"><button class="fbl" onclick="fbOpen(\'' + p + '\')">💬 Visszajelzés ehhez a leckéhez</button></p>' + nav(i) + "</div></div>");
  rnInit();
  if (goto != null) requestAnimationFrame(function () { jump("sec-" + goto, true); });
  spy();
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
  REV = true;
  scrollTo(0, 0);
  var K = mistakes().slice(0, 8);
  var h = '<div class="card">' + pgHead("🔁 Ismétlő", "home()", "Összes téma") + '<div class="tx"><p>Ezeket a feladatokat korábban elrontottad legalább egyszer. Ha most hibátlanul megoldod, kikerülnek a listából, és 5 XP-t kapsz.</p></div>';
  if (!K.length) h += '<p>🎉 Nincs több ismételnivaló feladat!</p>';
  else K.forEach(function (k, n) {
    var m = /^(\d+-\d+)-(\d+)$/.exec(k), e = R[m[1]];
    h += '<p class="mut"><small>' + esc(e.n) + "</small></p>" + taskHtml(e.t[m[2]], m[1], +m[2], n + 1);
  });
  setV(h + "</div>", "nar");
}

/* ---- eredmények ---- */
function awards() {
  REV = false;
  scrollTo(0, 0);
  var solved = cnt(one), total = 0, li = lvInfo(), d = dayState(), g = goalN();
  GR.forEach(function (y) { topics(y).forEach(function (e) { total += e.t.length; }); });
  var n = BADGES.filter(function (b) { return S.b[b.id]; }).length;
  /* a legközelebbi jelvények: a legnagyobb haladású, még meg nem szerzettek */
  var nxt = BADGES.filter(function (b) { return !S.b[b.id] && bm(b) > 1 && b.v() > 0; })
    .sort(function (a, b) { return b.v() / bm(b) - a.v() / bm(a); }).slice(0, 3);
  var badge = function (b) {
    var got = S.b[b.id], v = Math.min(b.v(), bm(b)), pc = Math.round(v / bm(b) * 100);
    return '<div class="bg t' + b.t + (got ? " got" : "") + '"><i aria-hidden="true">' + b.i + "</i><b>" + b.n + "</b><span>" + b.d + (got ? " <em>(" + got + ")</em>" : "") + "</span>" +
      (!got && bm(b) > 1 ? '<div class="bp" role="img" aria-label="' + v + " a(z) " + bm(b) + '-ból"><i style="width:' + pc + '%"></i></div><small>' + v + " / " + bm(b) + "</small>" : "") + "</div>";
  };
  setV('<div class="card">' + pgHead("🏅 Eredmények", "home()", "Összes téma") +
    '<div class="lvcard"><div class="lvn" aria-hidden="true">' + li.L + '</div><div class="lvt"><b>' + li.L + ". szint · " + esc(li.name) + '</b><div class="bar"><i style="width:' + li.pct + '%"></i></div>' +
    "<span>" + li.cur + " / " + li.need + " XP a(z) " + (li.L + 1) + ". szintig</span></div></div>" +
    '<div class="goal"><span><b>Napi cél:</b> ' + Math.min(d.n, g) + " / " + g + " feladat" + (d.got ? " ✓" : "") + '</span><span class="gchips" role="group" aria-label="Napi cél beállítása">' +
    [3, 5, 10].map(function (x) { return '<button class="chip' + (g === x ? " on" : "") + '" aria-pressed="' + (g === x) + '" onclick="setGoal(' + x + ')">' + x + "</button>"; }).join("") + "</span></div>" +
    '<div class="stats">' +
    '<div><b>' + S.xp + '</b><span>XP</span></div><div><b>' + streak() + '</b><span>napos sorozat</span></div><div><b>' + S.best + '</b><span>leghosszabb sorozat</span></div>' +
    '<div><b>' + solved + "/" + total + '</b><span>megoldott feladat</span></div><div><b>' + Object.keys(S.done).length + '</b><span>kész téma</span></div><div><b>' + Object.keys(S.ft || {}).length + '</b><span>elsőre megoldva</span></div>' +
    '<div><b>' + (S.cbm || 0) + '</b><span>legjobb kombó</span></div><div><b>' + (S.gc || 0) + '</b><span>teljesített napi cél</span></div><div><b>' + Object.keys(S.pt || {}).length + '</b><span>hibátlan téma</span></div></div>' +
    (nxt.length ? '<h3>Ezek vannak legközelebb</h3><div class="bdg">' + nxt.map(badge).join("") + "</div>" : "") +
    '<h3>Jelvények (' + n + "/" + BADGES.length + ')</h3><div class="bdg">' + BADGES.map(badge).join("") +
    '</div>' + exSummary() + '</div>', "nar");
}

/* ---- kódszerkesztő (szabad programozás) ---- */
function play(code, sin, shared) {
  REV = false;
  scrollTo(0, 0);
  S.pl = 1; checkBadges(); save();
  var dflt = code == null;
  setV('<div class="card">' + pgHead("⌨️ Kódszerkesztő", "home()", "Összes téma") +
    (shared ? '<p class="fb shr">🔗 Ezt a programot linken kaptad. Futtasd, nézd meg lépésenként, és próbálj módosítani rajta. A saját példányod, a küldőét nem írod át.</p>' : "") +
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
function bad(p, j) {
  if (p === "0-0") return lapBad(j);
  var k = fid(p, j);
  S.w[k] = (S.w[k] || 0) + 1; S.cb = 0; save();
  var b = $("f_" + k);
  if (b) fxTask(b.parentNode, "shk");
}

/* Helyes válasz: XP (elsőre-, kombó-, napi és téma-bónuszokkal), sorozat, jelvények, téma kész-e. */
function rok(p, j) {
  if (p === "0-0") return lapOk(j);
  var e = R[p], q = e.t[j], k = fid(p, j), m = "Helyes! 🎉", bonus = { xp: 0, t: [] }, base = 0;
  var box = $("f_" + k), host = box && box.parentNode, hour = new Date().getHours();
  if (!S.t[k]) {
    S.t[k] = 1; base = q.k ? 15 : 10;
    if (!S.w[k] && !(S.hu && S.hu[k])) {
      /* elsőre helyes (megoldás-részlet megnézése nélkül): bónusz és kombó */
      S.ft[k] = 1; S.cb++;
      if (S.cb > S.cbm) S.cbm = S.cb;
      var fb = 5 + (S.cb % 5 === 0 ? 10 : 0);
      bonus.xp += fb; bonus.t.push("⚡ elsőre +" + fb + (S.cb >= 3 ? " (kombó ×" + S.cb + ")" : ""));
    }
    dayTick(bonus);
    if (hour >= 22 || hour < 5) S.ow = 1;
    if (hour >= 5 && hour < 7) S.ea = 1;
  }
  if (REV && S.w[k]) { delete S.w[k]; bonus.xp += 5; S.rc++; bonus.t.push("🔁 ismétlés +5"); }
  touch();
  /* a kódolós feladatok nem kötelezők a téma teljesítéséhez */
  var was = S.done[p];
  if (e.t.every(function (t, x) { return t.k || S.t[fid(p, x)]; })) S.done[p] = 1;
  if (S.done[p] && !was) {
    bonus.xp += 25; bonus.t.push("✅ téma kész +25");
    var req = e.t.map(function (t, x) { return t.k ? null : fid(p, x); }).filter(Boolean);
    var perfect = req.length >= 3 && req.every(function (x) { return S.ft[x]; });
    if (perfect) { S.pt[p] = 1; bonus.xp += 15; bonus.t.push("💎 hibátlan +15"); }
    var gd = gradeDone(+p.split("-")[0]);
    if (gd) { bonus.xp += 100; bonus.t.push("🎓 évfolyam kész +100"); }
    celebrate({ i: gd ? "🎓" : perfect ? "💎" : "✅", t: gd ? GL[+p.split("-")[0]] + " kész!" : perfect ? "Hibátlan téma!" : "A téma kész!", s: e.n, big: gd ? 2 : true });
  }
  var tot = base + bonus.xp;
  var parts = (base ? ["+" + base + " XP"] : []).concat(bonus.t);
  if (parts.length) m += " " + parts.join(" · ");
  gain(tot);
  checkBadges();
  save(); hdr();
  if (box) {
    if (q.k) box.textContent = m;
    else box.innerHTML = m + (q.e ? '<br><span style="font-weight:400">' + q.e + "</span>" : "");
    if (tot) floatTxt(box, "+" + tot + " XP");
    fxTask(host, "win");
  }
  if (S.done[p] && $("fb")) $("fb").innerHTML = '🏆 A téma kész! <button class="btn" onclick="home()">Vissza a témákhoz</button>';
}

function rans(p, j, k, b) {
  if (p === "0-0" && LAP && LAP.nf) return lapSel(j, k, b);
  if (k !== R[p].t[j].a) { b.classList.add("bad"); b.disabled = true; bad(p, j); $("f_" + fid(p, j)).textContent = "Nem egészen, gondold át újra!"; return; }
  b.classList.add("ok");
  b.parentNode.querySelectorAll(".o").forEach(function (x) { x.disabled = true; });
  rok(p, j);
}

/* Beírt válasz: kis-nagybetű és a szóközök száma nem számít. */
function rin(p, j) {
  if (p === "0-0" && LAP && LAP.nf) return;
  var nz = function (x) { return x.trim().toLowerCase().replace(/\s+/g, " "); };
  var q = R[p].t[j], v = nz($("in_" + fid(p, j)).value);
  if (q.i.some(function (a) { return nz(a) === v; })) rok(p, j);
  else { bad(p, j); $("f_" + fid(p, j)).innerHTML = "Még nem az. " + (q.h || "Nézd át újra a példát!"); }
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
var MENU = [["🏅", "Eredmények", "awards()"], ["📖", "Szószedet és hibakártyák", "gloss()"], ["📝", "Feladatlap generátor", "sheet()"], ["ℹ️", "Információ", "info()", "inf"]];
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
      return '<button type="button"' + (m[3] ? ' data-i="' + m[3] + '"' : "") + ' onclick="menu(false);' + m[2] + '"><span aria-hidden="true">' + m[0] + "</span> " + m[1] + "</button>";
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
  return '<button class="btn gh" id="offb" onclick="offlinePrep()"' + (on ? " disabled" : "") + ">" + (on ? "✓ Offline is használható" : "📥 Offline használat") + "</button>";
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
if (!route()) home();
