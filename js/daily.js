/*
 * Napi rejtvény: minden nap egy feladat évfolyamonként, a dátumból sorsolva. Szerver nélkül is mindenkinek ugyanaz jut
 * (ugyanazon a napon, ugyanabban az évfolyamban), így az osztályban közös téma lehet. Naponta egy rejtvény oldható meg.
 * A feladat a virtuális TOPICS["0-1"] témában él (mint a digitális feladatlap a "0-0"-ban), így a lecke-feladatok
 * megjelenítői és ellenőrzői működnek; az onCorrect() / bad() ennél a témánál a dzOk() / dzBad() függvényre ágazik.
 * Állapot: State.dz = {d: az utolsó megoldás napja, n: megoldott rejtvények, st: sorozat, best: leghosszabb sorozat,
 *   wd: a nap, amikor ma már rontott, y: az évfolyam, amelyet ma választott}.
 */
var DZQ = "0-1";
function dzState() { if (!State.dz) State.dz = { d: "", n: 0, st: 0, best: 0, wd: "", y: 0 }; return State.dz; }
function dzSolvedToday() { return dzState().d === today(); }
function dzStreak() { var z = dzState(); return (z.d === today() || z.d === yday()) ? z.st : 0; }
/* a napi rejtvénynek alkalmas feladatok: nem kódolós (gyorsan megoldható, Python-betöltés nélkül) */
function dzPool(y) {
  var L = [];
  topics(y).forEach(function (e, i) { e.t.forEach(function (q, j) { if (!q.k) L.push([y + "-" + i, j]); }); });
  return L;
}
/* a dátum és az évfolyam alapján sorsol (egyszerű hasítás: minden böngészőben ugyanaz) */
function dzPick(y, d) {
  var s = (d || today()) + "|" + y, h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  var P = dzPool(y);
  return P[h % P.length];
}
function dzGrade() { var z = dzState(); return z.d === today() && z.y ? z.y : (GRADES.indexOf(curGrade) >= 0 ? curGrade : 9); }

function daily(y) {
  reviewMode = false;
  scrollTo(0, 0);
  var z = dzState(), done = dzSolvedToday();
  if (y && !done) curGrade = y;
  y = done ? z.y : (y || dzGrade());
  var pk = dzPick(y), src = TOPICS[pk[0]], q = src.t[pk[1]];
  TOPICS[DZQ] = { n: "Napi rejtvény", t: [q], id: "napi" };
  var k = dzStreak();
  setV(pgCard("", "🧠 Napi rejtvény", "home()", "Összes téma") +
    "<p>Minden nap új rejtvény! Ugyanazon a napon az évfolyamod minden tanulója ugyanazt kapja: kérdezd meg az osztálytársaidat, nekik sikerült-e. " +
    "A megoldás <b>20 XP</b>, ha elsőre sikerül, még <b>+10</b>; egymást követő napokon sorozatot építhetsz.</p>" +
    '<div class="dzst"><span>📅 ' + today().replace(/-/g, ". ") + ".</span><span>🔥 Rejtvénysorozat: " + k + " nap</span><span>✅ Megoldva eddig: " + (z.n || 0) + "</span></div>" +
    (done ? "" : '<div class="tabs dzg" role="group" aria-label="Melyik évfolyam rejtvénye?">' + GRADES.map(function (g) {
      return '<button class="' + (g === y ? "on" : "") + '" aria-pressed="' + (g === y) + '" aria-label="' + GRADE_NAME[g] + '" onclick="daily(' + g + ')">' + GRADE_SHORT[g] + "</button>"; }).join("") + "</div>") +
    '<p class="mut dzsrc">' + GRADE_NAME[y] + " · " + esc(src.n) + "</p>" +
    '<div class="dzq">' + taskHtml(q, DZQ, 0, 1).replace(/<b>1\. /, "<b>") + "</div>" +
    '<p class="mut dznext" id="dznext">' + (done ? "Ma már megoldottad. Holnap új rejtvény jön!" : "") + "</p></div>", "nar");
  if (done) lockTask(DZQ, 0);
}
function dzOk() {
  var z = dzState();
  if (z.d === today()) return;
  z.st = z.d === yday() ? z.st + 1 : 1;
  z.best = Math.max(z.best || 0, z.st);
  z.d = today(); z.n = (z.n || 0) + 1; z.y = dzGrade();
  var first = z.wd !== today(), xp = 20 + (first ? 10 : 0);
  gain(xp); touch(); checkBadges(); save(); updateHeader(); sfx("ok");
  var box = $("f_" + elemId(DZQ, 0)), q = TOPICS[DZQ].t[0];
  if (box) {
    box.innerHTML = "Helyes! 🎉 +" + xp + " XP" + (first ? " (elsőre +10)" : "") + (q.e ? '<br><span style="font-weight:400">' + q.e + "</span>" : "");
    floatTxt(box, "+" + xp + " XP"); fxTask(box.parentNode, "win");
  }
  lockTask(DZQ, 0, true);
  var n = $("dznext"); if (n) n.textContent = "Holnap új rejtvény jön!";
  celebrate({ i: "🧠", t: "Napi rejtvény megoldva!", s: z.st > 1 ? z.st + " napos rejtvénysorozat" : "Holnap újra!", big: true });
}
function dzBad() {
  var z = dzState();
  z.y = dzGrade(); z.wd = today(); save();
  sfx("bad");
  var b = $("f_" + elemId(DZQ, 0));
  if (b) fxTask(b.parentNode, "shk");
}
