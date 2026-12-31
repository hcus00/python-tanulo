/*
 * Kivetítős kvíz (elsősorban tanároknak, órai közös játékhoz): a tananyag teszt- és beírós feladataiból véletlen kérdéssor, nagy betűkkel, projektorra.
 * A diákok kézfeltartással, papíron vagy szóban válaszolnak; a tanár mutatja meg a megoldást (és a magyarázatot).
 * Billentyűk: Szóköz / Enter / → : megoldás, majd a következő kérdés; ← : előző kérdés; F: teljes képernyő; Esc: vissza a beállításokhoz.
 * A beállítások a böngészőben maradnak (pyt-qz). Pontot, eredményt az oldal nem tárol.
 */
var QZ = { L: [], i: 0, rev: false, t: 0, left: 0, tick: 0 };
var QZ_COL = ["qa", "qb", "qc", "qd", "qe", "qf"];
function qzCfg() {
  var c = null;
  try { c = JSON.parse(localStorage.getItem("pyt-qz")); } catch (e) {}
  c = c || {};
  return { y: c.y || 9, tp: c.tp || null, n: c.n || 10, sec: c.sec != null ? c.sec : 30, o: c.o !== false, i: c.i !== false };
}
function qzSave(c) { try { localStorage.setItem("pyt-qz", JSON.stringify(c)); } catch (e) {} }
/* kivetíthető feladat: teszt (válaszlehetőségekkel) vagy rövid beírós / „Mit ír ki?” (egysoros válasz) */
function qzOk(q, c) {
  if (q.k || q.pz || q.tr) return false;
  if (q.o) return c.o;
  return c.i && q.i && q.i[0].length <= 40 && q.i[0].indexOf("\n") < 0;
}

function quiz() {
  reviewMode = false;
  scrollTo(0, 0);
  QZ.on = false; clearInterval(QZ.tick);
  qzExitFull();
  var c = qzCfg(), L = topics(c.y);
  setV(pgCard("", "📽️ Kivetítős kvíz", "home()", "Összes téma") +
    "<p>Óra eleji bemelegítéshez vagy ismétléshez: a kiválasztott témák feladataiból véletlen kérdéssor, nagy betűkkel, kivetítőre. " +
    "A diákok kézfeltartással vagy papíron válaszolnak, te mutatod meg a megoldást. Billentyűzettel is vezérelhető: " +
    "<b>Szóköz</b> vagy <b>→</b>: megoldás, majd a következő kérdés; <b>←</b>: vissza; <b>F</b>: teljes képernyő; <b>Esc</b>: kilépés.</p>" +
    '<div class="tabs qzg" role="group" aria-label="Évfolyam">' + GRADES.map(function (g) {
      return '<button class="' + (g === c.y ? "on" : "") + '" aria-pressed="' + (g === c.y) + '" aria-label="' + GRADE_NAME[g] + '" onclick="qzGrade(' + g + ')">' + GRADE_SHORT[g] + "</button>"; }).join("") + "</div>" +
    '<fieldset class="qzt"><legend>Témák (' + GRADE_NAME[c.y] + ')</legend><p class="acts"><button class="btn gh" type="button" onclick="qzAll(true)">Mind</button><button class="btn gh" type="button" onclick="qzAll(false)">Egyik sem</button></p>' +
      L.map(function (e, i) {
        var n = e.t.filter(function (q) { return qzOk(q, c); }).length;
        return '<label><input type="checkbox" class="qzc" value="' + i + '"' + ((!c.tp || c.tp.indexOf(i) >= 0) && n ? " checked" : "") + (n ? "" : " disabled") + "> " +
          (i + 1) + ". " + esc(e.n) + ' <span class="mut">(' + n + ")</span></label>";
      }).join("") + "</fieldset>" +
    '<div class="qzo"><label>Kérdések száma <select id="qzn" class="o">' + [5, 10, 15, 20].map(function (n) { return "<option" + (n === c.n ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" +
      '<label>Idő kérdésenként <select id="qzs" class="o">' + [[0, "nincs időkorlát"], [20, "20 mp"], [30, "30 mp"], [45, "45 mp"], [60, "60 mp"]].map(function (s) {
        return '<option value="' + s[0] + '"' + (s[0] === c.sec ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></label>" +
      '<label><input type="checkbox" id="qzo1"' + (c.o ? " checked" : "") + "> feleletválasztós</label>" +
      '<label><input type="checkbox" id="qzo2"' + (c.i ? " checked" : "") + "> beírós / „Mit ír ki?”</label></div>" +
    '<p class="acts"><button class="btn" onclick="qzStart()">▶ Indítás</button></p><p class="bd" id="qzerr" aria-live="polite"></p></div>', "nar");
}
function qzRead() {
  var c = qzCfg();
  c.tp = [].map.call(document.querySelectorAll(".qzc:checked"), function (x) { return +x.value; });
  c.n = +$("qzn").value; c.sec = +$("qzs").value; c.o = $("qzo1").checked; c.i = $("qzo2").checked;
  qzSave(c);
  return c;
}
function qzGrade(y) { var c = qzRead(); c.y = y; c.tp = null; qzSave(c); quiz(); }
function qzAll(on) { document.querySelectorAll(".qzc:not(:disabled)").forEach(function (x) { x.checked = on; }); }
function qzStart() {
  var c = qzRead(), P = [];
  c.tp.forEach(function (i) { var p = c.y + "-" + i; TOPICS[p].t.forEach(function (q) { if (qzOk(q, c)) P.push({ q: q, n: TOPICS[p].n }); }); });
  if (!P.length) { $("qzerr").textContent = "Válassz ki legalább egy témát és egy feladattípust, amelyben van kivetíthető kérdés."; return; }
  for (var i = P.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = P[i]; P[i] = P[j]; P[j] = x; }
  QZ.L = P.slice(0, c.n); QZ.i = 0; QZ.sec = c.sec; QZ.on = true;
  qzShow();
}
function qzShow() {
  var it = QZ.L[QZ.i], q = it.q, N = QZ.L.length;
  QZ.rev = false;
  clearInterval(QZ.tick);
  var opts = q.o ? optOrder(q).map(function (k, n) {
    return '<div class="qzop ' + QZ_COL[n % 6] + '" data-i="' + k + '"><b>' + "ABCDEF"[n] + "</b><span>" +
        (q.oc ? '<span class="pl">' + highlight(dblQuotes(q.o[k])) + "</span>" : optHtml(q.o[k])) + "</span></div>";
  }).join("") : '<div class="qzans" id="qzans" hidden><span>Megoldás:</span> <code>' + esc(dblQuotes(q.i[0])) + "</code></div>";
  setV('<div class="qzv" id="qzv">' +
    '<div class="qzhd"><span class="qznum">' + (QZ.i + 1) + " / " + N + '</span><span class="qztp">' + esc(it.n) + "</span>" +
      (QZ.sec ? '<span class="qztm" id="qztm" role="timer" aria-label="Hátralévő idő"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="qzar" id="qzar" cx="22" cy="22" r="19"/></svg><b id="qzsec">' + QZ.sec + "</b></span>" : "") +
      '<span class="qzbt"><button class="btn gh" onclick="qzFull()" title="Teljes képernyő (F)">⛶ Teljes képernyő</button><button class="btn gh" onclick="quiz()" title="Kilépés (Esc)">✕ Kilépés</button></span></div>' +
    '<div class="qzq">' + q.q + "</div>" +
    (q.g ? '<div class="task-fig qzfig">' + flowFig(q.g) + "</div>" : "") +
    (q.c ? '<pre class="qzc">' + highlight(dblQuotes(q.c)) + "</pre>" : "") +
    '<div class="qzos' + (q.o ? "" : " qzin") + '">' + opts + "</div>" +
    '<div class="qzex" id="qzex" hidden>' + (q.e ? q.e : "") + "</div>" +
    '<div class="qzft"><button class="btn gh" onclick="qzPrev()"' + (QZ.i ? "" : " disabled") + '>← Előző</button>' +
      '<button class="btn" id="qzgo" onclick="qzNext()">Megoldás</button></div></div>', "qzm");
  if (QZ.sec) {
    QZ.left = QZ.sec * 10;
    QZ.tick = setInterval(function () {
      QZ.left--;
      var s = $("qzsec"), a = $("qzar");
      if (!s) { clearInterval(QZ.tick); return; }
      s.textContent = Math.ceil(QZ.left / 10);
      a.style.strokeDashoffset = (119.4 * (1 - QZ.left / (QZ.sec * 10))).toFixed(1);
      if (QZ.left <= 50 && QZ.left % 10 === 0 && QZ.left > 0) sfx("tick");
      if (QZ.left <= 0) { clearInterval(QZ.tick); qzReveal(); }
    }, 100);
  }
}
function qzReveal() {
  if (QZ.rev) return;
  QZ.rev = true;
  clearInterval(QZ.tick);
  var q = QZ.L[QZ.i].q, v = $("qzv");
  if (!v) return;
  if (q.o) v.querySelectorAll(".qzop").forEach(function (x) { x.classList.add(+x.dataset.i === q.a ? "ok" : "no"); });
  else $("qzans").hidden = false;
  if (q.e) $("qzex").hidden = false;
  var t = $("qztm"); if (t) t.classList.add("end");
  $("qzgo").textContent = QZ.i + 1 < QZ.L.length ? "Következő →" : "Vége";
  sfx("win");
}
function qzNext() {
  if (!QZ.rev) return qzReveal();
  if (QZ.i + 1 < QZ.L.length) { QZ.i++; return qzShow(); }
  clearInterval(QZ.tick);
  setV('<div class="qzv qzend" id="qzv"><div class="qzq">🎉 Vége a kvíznek!</div><p>' + QZ.L.length + " kérdés volt. Remek munka, osztály!</p>" +
    '<p class="acts"><button class="btn" onclick="qzStart()">🔁 Új kérdéssor ugyanezekből a témákból</button><button class="btn gh" onclick="quiz()">Beállítások</button></p></div>', "qzm");
  confetti(120);
}
function qzPrev() { if (QZ.i > 0) { QZ.i--; qzShow(); } }
/* teljes képernyő: csak a tartalomterület (#v) kerül teljes képernyőre, így a fejléc és a lábléc nem látszik.
   A #v elem a kérdések váltásakor is megmarad (csak a tartalma cserélődik), ezért a teljes képernyő nem szakad meg. */
function qzFull() {
  var d = $("v");
  if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
  else if (d.requestFullscreen) d.requestFullscreen().catch(function () {});
  else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
}
function qzExitFull() { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); }
addEventListener("keydown", function (e) {
  var tg = e.target && e.target.closest ? e.target : null;
  if (!$("qzv") || (tg && tg.closest("input,select,textarea")) || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
    if (e.key !== "ArrowRight" && tg && tg.closest("button")) return;   /* a fókuszált gomb maga kezeli */
    e.preventDefault(); if ($("qzgo")) qzNext();
  }
  else if (e.key === "ArrowLeft") { e.preventDefault(); qzPrev(); }
  else if (e.key === "f" || e.key === "F") qzFull();
  else if (e.key === "Escape") quiz();
});
