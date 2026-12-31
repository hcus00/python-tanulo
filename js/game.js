/* Játékosítás: szintek, XP-szerzés (bónuszokkal), napi cél, jelvények és az ünneplő animációk.
   Az állapotot a State objektum (js/app.js) tárolja. A függvények a State-et csak híváskor olvassák. */

/* ---- szintek ---- */
/* A(z) L. szint eléréséhez szükséges összes XP: 25·L·(L−1) (2. szint: 50, 5.: 500, 10.: 2250). */
var LEVEL_NAMES = ["Újonc", "Kíváncsi", "Felfedező", "Kódoló", "Hibavadász", "Ciklusbarát", "Algoritmusépítő", "Tételbajnok",
  "Függvénymester", "Adatszakértő", "Programozó", "Problémamegoldó", "Szakértő", "Nagymester", "Mesterprogramozó", "Python-guru"];
function lvXp(L) { return 25 * L * (L - 1); }
function level(xp) { var L = 1; while (xp >= lvXp(L + 1)) L++; return L; }
function lvName(L) { return LEVEL_NAMES[L - 1] || "Python-legenda"; }
function lvInfo() {
  var L = level(State.xp), a = lvXp(L), b = lvXp(L + 1);
  return { L: L, name: lvName(L), cur: State.xp - a, need: b - a, pct: Math.round((State.xp - a) / (b - a) * 100) };
}

/* XP hozzáadása; ha szintet lépsz, ünnepel. */
function gain(x) {
  var L0 = level(State.xp);
  State.xp += x;
  var L1 = level(State.xp);
  if (L1 > L0) celebrate({ i: "🆙", t: "Szintet léptél: " + L1 + ". szint", s: lvName(L1), big: true });
  return x;
}

/* ---- napi cél ---- */
function dayState() {
  var t = today();
  if (!State.dg || State.dg.d !== t) State.dg = { d: t, n: 0, got: 0 };
  return State.dg;
}
function goalN() { return State.gl || 3; }
/* Egy új feladat megoldása után hívjuk: számol, és ha elérted a napi célt, jutalmaz. Visszaadja a bónusz szövegeit. */
function dayTick(bonus) {
  var d = dayState();
  d.n++;
  if (d.n > (State.dmx || 0)) State.dmx = d.n;
  if (d.n === 1) {
    var k = streak();
    if (k >= 2) { var b = 2 * Math.min(k, 10); bonus.xp += b; bonus.t.push("🔥 " + k + " napos sorozat +" + b); }
  }
  if (!d.got && d.n >= goalN()) {
    d.got = 1; State.gc = (State.gc || 0) + 1;
    bonus.xp += 20; bonus.t.push("🎯 napi cél +20");
    celebrate({ i: "🎯", t: "Napi cél teljesítve!", s: d.n + " feladat ma. +20 XP", big: true });
  }
}
function setGoal(n) { State.gl = n; dayState(); save(); awards(); }

/* ---- jelvények ---- */
/* t: szint (1 bronz, 2 ezüst, 3 arany), v(): az aktuális érték, m: a jelvényhez szükséges érték */
var one = function () { return 1; };
var nSolved = function () { return countSolved(one); };
var nDone = function () { return Object.keys(State.done).length; };
var nFirst = function () { return Object.keys(State.ft || {}).length; };
var nPerf = function () { return Object.keys(State.pt || {}).length; };
var gDone = function (y) { return function () { return topics(y).filter(function (_, i) { return isDone(y + "-" + i); }).length; }; };
var gTot = function (y) { return function () { return topics(y).length; }; };
var BADGES = [
  { id: "elso", i: "🌱", n: "Első lépés", d: "Oldd meg az első feladatot.", t: 1, m: 1, v: nSolved },
  { id: "tiz", i: "🔟", n: "Tízes", d: "10 megoldott feladat.", t: 1, m: 10, v: nSolved },
  { id: "otven", i: "🎯", n: "Félszáz", d: "50 megoldott feladat.", t: 1, m: 50, v: nSolved },
  { id: "szaz", i: "💯", n: "Százas", d: "100 megoldott feladat.", t: 2, m: 100, v: nSolved },
  { id: "k250", i: "🚀", n: "Kétszázötven", d: "250 megoldott feladat.", t: 2, m: 250, v: nSolved },
  { id: "k500", i: "🌟", n: "Ötszázas", d: "500 megoldott feladat.", t: 3, m: 500, v: nSolved },
  { id: "tema", i: "✅", n: "Első téma kész", d: "Teljesíts egy témát.", t: 1, m: 1, v: nDone },
  { id: "t10", i: "📚", n: "Tíz téma", d: "10 kész téma.", t: 2, m: 10, v: nDone },
  { id: "t25", i: "🏛️", n: "Huszonöt téma", d: "25 kész téma.", t: 3, m: 25, v: nDone },
  { id: "prog", i: "💻", n: "Programozó", d: "Oldj meg egy Programozz! feladatot.", t: 1, m: 1, v: function () { return countSolved(function (q) { return q.k; }); } },
  { id: "kodolo", i: "⌨️", n: "Kódoló", d: "10 megoldott Programozz! feladat.", t: 2, m: 10, v: function () { return countSolved(function (q) { return q.k; }); } },
  { id: "kmester", i: "🧑‍💻", n: "Kódmester", d: "50 megoldott Programozz! feladat.", t: 3, m: 50, v: function () { return countSolved(function (q) { return q.k; }); } },
  { id: "bug", i: "🐞", n: "Hibavadász", d: "Javíts ki 3 hibás programot.", t: 1, m: 3, v: function () { return countSolved(function (q) { return q.bug; }); } },
  { id: "bug2", i: "🕷️", n: "Főhibavadász", d: "Javíts ki 15 hibás programot.", t: 3, m: 15, v: function () { return countSolved(function (q) { return q.bug; }); } },
  { id: "abra", i: "🔀", n: "Ábraolvasó", d: "5 folyamatábrás vagy ábrás feladat.", t: 1, m: 5, v: function () { return countSolved(function (q) { return q.g; }); } },
  { id: "nyom", i: "🔍", n: "Nyomkövető", d: "3 nyomkövetési táblázat kitöltése.", t: 1, m: 3, v: function () { return countSolved(function (q) { return q.tr; }); } },
  { id: "sor", i: "🧩", n: "Sorrendmester", d: "3 sorbarendezős feladat.", t: 1, m: 3, v: function () { return countSolved(function (q) { return q.pz; }); } },
  { id: "fo1", i: "⚔️", n: "Bajnok", d: "Teljesíts egy témazáró főfeladatot.", t: 1, m: 1, v: function () { return countSolved(function (q) { return q.fo; }); } },
  { id: "fo5", i: "🛡️", n: "Hős", d: "Teljesíts 5 témazáró főfeladatot.", t: 2, m: 5, v: function () { return countSolved(function (q) { return q.fo; }); } },
  { id: "fo15", i: "🐉", n: "Legendás hős", d: "Teljesíts 15 témazáró főfeladatot.", t: 3, m: 15, v: function () { return countSolved(function (q) { return q.fo; }); } },
  { id: "rb1", i: "🤖", n: "Robotpilóta", d: "Teljesíts egy pályát a Robot-labirintusban.", t: 1, m: 1, v: function () { return rbDoneN(); } },
  { id: "rbx", i: "🏁", n: "Labirintusmester", d: "Teljesítsd a Robot-labirintus összes pályáját.", t: 2, m: function () { return ROBOT_LEVELS.length; }, v: function () { return rbDoneN(); } },
  { id: "rb3", i: "🌟", n: "Tökéletes robot", d: "Szerezz meg minden csillagot a Robot-labirintusban.", t: 3, m: function () { return ROBOT_LEVELS.length * 3; }, v: function () { return rbTotal(); } },
  { id: "dz1", i: "🧠", n: "Fejtörő", d: "Oldd meg az első napi rejtvényt.", t: 1, m: 1, v: function () { return dzState().n || 0; } },
  { id: "dz7", i: "🧩", n: "Rejtvényfejtő", d: "Oldd meg a napi rejtvényt 7 egymást követő napon.", t: 2, m: 7, v: function () { return dzState().best || 0; } },
  { id: "dz30", i: "🦄", n: "Rejtvénymester", d: "Oldj meg 30 napi rejtvényt.", t: 3, m: 30, v: function () { return dzState().n || 0; } },
  { id: "ism", i: "🔁", n: "Kitartó", d: "Javíts ki 5 korábban elrontott feladatot az Ismétlőben.", t: 2, m: 5, v: function () { return State.rc || 0; } },
  { id: "pl", i: "🧪", n: "Kísérletező", d: "Próbáld ki a Kódszerkesztőt.", t: 1, m: 1, v: function () { return State.pl || 0; } },
  { id: "sv", i: "💾", n: "Mentő", d: "Mentsd el egy programodat .py fájlba.", t: 1, m: 1, v: function () { return State.sv || 0; } },
  { id: "jos", i: "🔮", n: "Jós", d: "Találd el 5 példa kimenetét futtatás előtt (🔮 Előbb tippelek).", t: 1, m: 5, v: function () { return State.pc || 0; } },
  { id: "jos2", i: "🧙", n: "Látnok", d: "Találd el 25 példa kimenetét futtatás előtt.", t: 3, m: 25, v: function () { return State.pc || 0; } },
  { id: "alk", i: "🧩", n: "Alkotó", d: "Bővíts ki egy mini-projektet.", t: 1, m: 1, v: function () { return projCount(); } },
  { id: "alk5", i: "🛠️", n: "Műhelymester", d: "Bővíts ki 5 mini-projektet.", t: 3, m: 5, v: function () { return projCount(); } },
  { id: "lep", i: "🕵️", n: "Nyomozó", d: "Használd 5-ször a 🔍 Lépésenként gombot.", t: 2, m: 5, v: function () { return State.tr || 0; } },
  { id: "f10", i: "⚡", n: "Elsőre jó", d: "10 feladat elsőre helyes megoldása.", t: 1, m: 10, v: nFirst },
  { id: "f50", i: "🎱", n: "Biztos kéz", d: "50 feladat elsőre helyes megoldása.", t: 2, m: 50, v: nFirst },
  { id: "f150", i: "🧠", n: "Tévedhetetlen", d: "150 feladat elsőre helyes megoldása.", t: 3, m: 150, v: nFirst },
  { id: "c5", i: "🔗", n: "Kombó ×5", d: "5 feladat egymás után elsőre helyesen.", t: 1, m: 5, v: function () { return State.cbm || 0; } },
  { id: "c10", i: "⛓️", n: "Kombó ×10", d: "10 feladat egymás után elsőre helyesen.", t: 2, m: 10, v: function () { return State.cbm || 0; } },
  { id: "c20", i: "🌪️", n: "Kombó ×20", d: "20 feladat egymás után elsőre helyesen.", t: 3, m: 20, v: function () { return State.cbm || 0; } },
  { id: "dg1", i: "📅", n: "Napi cél", d: "Teljesítsd egyszer a napi célt.", t: 1, m: 1, v: function () { return State.gc || 0; } },
  { id: "dg7", i: "🗓️", n: "Célbaérő", d: "Teljesítsd 7 különböző napon a napi célt.", t: 2, m: 7, v: function () { return State.gc || 0; } },
  { id: "dg30", i: "🏅", n: "Napi cél bajnok", d: "Teljesítsd 30 különböző napon a napi célt.", t: 3, m: 30, v: function () { return State.gc || 0; } },
  { id: "mar", i: "🏃", n: "Maratoni nap", d: "Oldj meg 10 feladatot egyetlen nap alatt.", t: 2, m: 10, v: function () { return State.dmx || 0; } },
  { id: "bag", i: "🦉", n: "Éjjeli bagoly", d: "Oldj meg egy feladatot este 10 és hajnali 5 óra között.", t: 1, m: 1, v: function () { return State.ow ? 1 : 0; } },
  { id: "kor", i: "🐦", n: "Korán kelő", d: "Oldj meg egy feladatot reggel 5 és 7 óra között.", t: 1, m: 1, v: function () { return State.ea ? 1 : 0; } },
  { id: "s3", i: "🔥", n: "3 napos sorozat", d: "Három egymást követő napon tanulj.", t: 1, m: 3, v: function () { return State.best || 0; } },
  { id: "s7", i: "🏔️", n: "Heti sorozat", d: "Hét egymást követő napon tanulj.", t: 2, m: 7, v: function () { return State.best || 0; } },
  { id: "s14", i: "🌋", n: "Kéthetes sorozat", d: "Tizennégy egymást követő napon tanulj.", t: 3, m: 14, v: function () { return State.best || 0; } },
  { id: "s30", i: "👑", n: "Havi sorozat", d: "Harminc egymást követő napon tanulj.", t: 3, m: 30, v: function () { return State.best || 0; } },
  { id: "x250", i: "⭐", n: "Csillagszedő", d: "Gyűjts 250 XP-t.", t: 1, m: 250, v: function () { return State.xp; } },
  { id: "x1000", i: "🌠", n: "Ezres", d: "Gyűjts 1000 XP-t.", t: 2, m: 1000, v: function () { return State.xp; } },
  { id: "x5000", i: "💫", n: "Ötezres", d: "Gyűjts 5000 XP-t.", t: 3, m: 5000, v: function () { return State.xp; } },
  { id: "l5", i: "🧗", n: "5. szint", d: "Érd el az 5. szintet.", t: 1, m: 5, v: function () { return level(State.xp); } },
  { id: "l10", i: "🪂", n: "10. szint", d: "Érd el a 10. szintet.", t: 3, m: 10, v: function () { return level(State.xp); } },
  { id: "pt1", i: "💎", n: "Hibátlan téma", d: "Oldd meg egy téma összes kötelező feladatát elsőre.", t: 2, m: 1, v: nPerf },
  { id: "pt5", i: "🔮", n: "Ötszörös hibátlan", d: "Öt téma összes kötelező feladatát oldd meg elsőre.", t: 3, m: 5, v: nPerf },
  { id: "g9", i: "🎓", n: "9. évfolyam kész", d: "Teljesítsd az összes 9. évfolyamos témát.", t: 3, m: gTot(9), v: gDone(9) },
  { id: "g10", i: "🎓", n: "10. évfolyam kész", d: "Teljesítsd az összes 10. évfolyamos témát.", t: 3, m: gTot(10), v: gDone(10) },
  { id: "g11", i: "🏆", n: "11. évfolyam kész", d: "Teljesítsd az összes 11. évfolyamos témát.", t: 3, m: gTot(11), v: gDone(11) },
  { id: "e1", i: "🧭", n: "Emelt belépő", d: "Oldj meg egy feladatot az emelt szintű fakultáción.", t: 1, m: 1, v: function () { return Object.keys(State.t).filter(function (k) { return /^12\//.test(k); }).length; } },
  { id: "g12", i: "🚀", n: "Emelt szint kész", d: "Teljesítsd az emelt szintű fakultáció összes témáját.", t: 3, m: gTot(12), v: gDone(12) },
  { id: "dr1", i: "🐢", n: "Teknőstanító", d: "Oldj meg egy teknőcös rajzfeladatot.", t: 1, m: 1, v: function () { return countSolved(function (q) { return q.dr; }); } },
  { id: "dr10", i: "🎨", n: "Teknősművész", d: "Oldj meg 10 teknőcös rajzfeladatot.", t: 2, m: 10, v: function () { return countSolved(function (q) { return q.dr; }); } },
  { id: "g13", i: "🖌️", n: "Teknőcgrafika kész", d: "Teljesítsd a Teknőcgrafika fejezet összes témáját.", t: 3, m: gTot(13), v: gDone(13) },
  { id: "ex1", i: "📝", n: "Érettségiző", d: "Adj be egy érettségi feladatsort.", t: 1, m: 1, v: function () { return exCount(); } },
  { id: "ex80", i: "📈", n: "Jeles érettségi", d: "Érj el legalább 80%-ot egy érettségi feladatsoron.", t: 2, m: 1, v: function () { return exBest(0.8) ? 1 : 0; } },
  { id: "ex100", i: "💎", n: "Hibátlan érettségi", d: "Szerezd meg a teljes pontszámot egy érettségi feladatsoron.", t: 3, m: 1, v: function () { return exBest(1) ? 1 : 0; } },
  { id: "gy", i: "🎖️", n: "Gyűjtő", d: "Szerezz 20 másik jelvényt.", t: 3, m: 20, v: function () { return Object.keys(State.b).filter(function (k) { return k !== "gy"; }).length; } },
  { id: "bolt", i: "🛍️", n: "Vásárló", d: "Vegyél valamit az XP-boltban.", t: 1, m: 1, v: function () { return State.sb || 0; } },
  { id: "bolt2", i: "👑", n: "Stílusos", d: "Legyen 8 tárgyad az XP-boltból.", t: 2, m: 8, v: function () { return shopNOwned(); } }
];
var badgeGoal = function (b) { return typeof b.m === "function" ? b.m() : b.m; };
/* Az új jelvények megkeresése és megünneplése. */
function checkBadges() {
  var nw = BADGES.filter(function (b) {
    if (State.b[b.id] || badgeGoal(b) <= 0 || b.v() < badgeGoal(b)) return false;
    State.b[b.id] = today();
    return true;
  });
  nw.forEach(function (b) { celebrate({ i: b.i, t: "Új jelvény: " + b.n, s: b.d, big: b.t >= 2 }); });
  return nw;
}

/* ---- ünneplő kártyák, lebegő XP, konfetti ---- */
var celQueue = [], celBusy = false;
var reduced = function () { return window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches; };
function celebrate(c) { celQueue.push(c); if (!celBusy) celNext(); }
function celNext() {
  var c = celQueue.shift();
  if (!c) { celBusy = false; return; }
  celBusy = true;
  var box = $("ach");
  if (!box) { box = document.createElement("div"); box.id = "ach"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
  var el = document.createElement("div");
  el.className = "acd" + (c.big ? " big" : "");
  el.innerHTML = '<i aria-hidden="true">' + c.i + "</i><div><b>" + esc(c.t) + "</b><span>" + esc(c.s || "") + "</span></div>";
  box.appendChild(el);
  if (c.big) confetti(c.big === 2 ? 160 : 90);
  sfx(/^Új jelvény/.test(c.t) ? "badge" : c.big ? "win" : "ok");
  setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 450); }, 3800);
  setTimeout(celNext, 900);
}
/* Lebegő felirat egy elem mellett (például „+10 XP”). */
function floatTxt(host, txt, cls) {
  if (!host || reduced()) return;
  var r = host.getBoundingClientRect(), f = document.createElement("span");
  f.className = "xpf " + (cls || "");
  f.textContent = txt; f.setAttribute("aria-hidden", "true");
  f.style.left = Math.round(Math.min(Math.max(r.left + 16, 8), innerWidth - 110)) + "px";
  f.style.top = Math.round(Math.min(Math.max(r.top, 60), innerHeight - 90)) + "px";
  document.body.appendChild(f);
  setTimeout(function () { f.remove(); }, 1500);
}
/* Konfetti: egy ideiglenes vászon, ami mindent átenged. */
function confetti(n) {
  if (reduced()) return;
  var cv = document.createElement("canvas"), W = cv.width = innerWidth, H = cv.height = innerHeight;
  cv.className = "cnf"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var g = cv.getContext("2d"), C = ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6", "#a855f7", "#eab308"], P = [], i;
  for (i = 0; i < n; i++) P.push({ x: W / 2 +
      (Math.random() - .5) * W * .3, y: H * .32, vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 3, s: 5 +
      Math.random() * 6, c: C[i % C.length], r: Math.random() * 6, vr: (Math.random() - .5) * .4 });
  var t0 = Date.now();
  (function step() {
    var el = Date.now() - t0;
    g.clearRect(0, 0, W, H);
    P.forEach(function (p) {
      p.vy += .32; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr;
      g.save(); g.globalAlpha = Math.max(0, 1 - el / 2600); g.translate(p.x, p.y); g.rotate(p.r);
      g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); g.restore();
    });
    if (el < 2600) requestAnimationFrame(step); else cv.remove();
  })();
}
/* Animáció egy feladat köré: helyes (zöld felvillanás) vagy hibás (rázkódás). */
function fxTask(host, cls) {
  if (!host || reduced()) return;
  host.classList.remove("win", "shk"); void host.offsetWidth;
  host.classList.add(cls);
  setTimeout(function () { host.classList.remove(cls); }, 900);
}

/* ---- fejléc: szint (sávval) és a napi cél ---- */
var lastGoal = null;
function updateHeader() {
  var li = lvInfo(), ge = $("xp"), d = dayState(), g = goalN(), n = Math.min(d.n, g);
  /* szint: kör a szint számával, a sáv kitölti a gomb maradék szélességét, mellette a hátralévő XP */
  $("lv").innerHTML = '<b class="lvc" aria-hidden="true">' + li.L + '</b><span class="lvw"><span class="lvl">Szint ' + li.L +
      '</span><span class="lvbar" aria-hidden="true"><i style="width:' + li.pct + '%"></i></span></span><span class="lvx">' +
      li.cur + "/" + li.need + " XP</span>";
  $("lv").title = lvName(li.L) + ": " + State.xp + " XP, " + li.cur + "/" + li.need + " a következő szintig";
  ge.innerHTML = '<b class="sr">Napi cél: </b>' + (d.got ? "✅" : "🎯") + " " + n + "/" + g;
  ge.title = d.got ? "Napi cél teljesítve: ma " + d.n + " feladat" : "Napi cél: ma még " + (g - n) + " feladat hiányzik";
  ge.classList.toggle("ok", !!d.got);
  if (lastGoal !== null && n > lastGoal && !reduced()) { ge.classList.remove("bump"); void ge.offsetWidth; ge.classList.add("bump"); setTimeout(function () { ge.classList.remove("bump"); }, 700); }
  lastGoal = n;
  /* telefonon a fejlécben: a napi rejtvény gombján piros pötty, amíg a mai nincs megoldva */
  var hz = $("hdz");
  if (hz && typeof dzSolvedToday === "function") {
    var zd = dzSolvedToday();
    hz.classList.toggle("nw", !zd);
    hz.setAttribute("aria-label", "Napi rejtvény" + (zd ? " (ma kész)" : " (ma még nincs megoldva)"));
  }
  var k = streak();
  $("sk").textContent = k ? "🔥 " + k : "";
  $("sk").style.display = k ? "" : "none";
}

/* ---- kisebb üzenet (toast) ---- */
function toast(msg) {
  var t = $("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.className = "show";
  clearTimeout(toast.h);
  toast.h = setTimeout(function () { t.className = ""; setTimeout(function () { if (t.className === "") t.textContent = ""; }, 400); }, 4500);
}
