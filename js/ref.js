/*
 * Segédletek: Szószedet, Hibakártyák (a leckék „Gyakori hiba” dobozaiból) és a nyomtatható Puska.
 * Az adatok a leckékből (R[...].s[k][4]: {k: kulcsgondolatok, h: hibakártyák}) és a js/data/szotar.js-ből (GLOS) jönnek.
 */
function goTopic(k) {
  var m = /^(\d+)-(\d+)$/.exec(k);
  if (!m || !R[k]) return;
  Y = +m[1];
  lesson(+m[2]);
}
function refTitle(k) { return (R[k] ? (+k.split("-")[1] + 1) + ". " + R[k].n : k); }
function refLink(k) { return '<button class="lnk" onclick="goTopic(\'' + k + '\')">→ ' + esc(refTitle(k)) + "</button>"; }
function refCards() {
  var L = [];
  GR.forEach(function (y) {
    topics(y).forEach(function (e, i) {
      e.s.forEach(function (s) { if (s[4]) s[4].h.forEach(function (h) { L.push({ k: y + "-" + i, h: h }); }); });
    });
  });
  return L;
}

var REFT = [["sz", "📖 Szószedet"], ["hk", "⚠️ Hibakártyák"]];
function gloss(tab) {
  REV = false;
  scrollTo(0, 0);
  var cur = tab || "sz";
  setV('<div class="card info">' + pgHead("📖 Szószedet és hibakártyák", "home()", "Összes téma") +
    '<div class="tabs itabs" role="group" aria-label="A szószedet lapjai">' + REFT.map(function (t) {
      return '<button id="rt_' + t[0] + '" class="' + (t[0] === cur ? "on" : "") + '" aria-pressed="' + (t[0] === cur) + '" onclick="glTab(\'' + t[0] + '\')">' + t[1] + "</button>";
    }).join("") + "</div>" +
    '<div class="rfl"><input id="glq" class="o shin" type="search" aria-label="Keresés" placeholder="🔎 Keresés…" oninput="glFilter()" autocomplete="off">' +
    '<select id="gly" class="o" aria-label="Évfolyam szűrése" onchange="glFilter()"><option value="">Minden évfolyam</option>' + GR.map(function (y) { return '<option value="' + y + '">' + GL[y] + "</option>"; }).join("") + "</select></div>" +
    '<p class="mut" id="glc" aria-live="polite"></p>' +
    '<div id="rp_sz"' + (cur === "sz" ? "" : " hidden") + '></div><div id="rp_hk"' + (cur === "hk" ? "" : " hidden") + "></div>" +
    '</div>', "nar");
  glFilter();
}
function glTab(id) {
  REFT.forEach(function (t) {
    $("rp_" + t[0]).hidden = t[0] !== id;
    var b = $("rt_" + t[0]); b.classList.toggle("on", t[0] === id); b.setAttribute("aria-pressed", t[0] === id);
  });
  glFilter();
}
function glFilter() {
  var tab = $("rt_hk").classList.contains("on") ? "hk" : "sz";
  var T = fold($("glq").value).split(/\s+/).filter(Boolean), y = $("gly").value;
  var ok = function (txt, k) { return (!y || k.split("-")[0] === y) && T.every(function (t) { return fold(txt).indexOf(t) >= 0; }); };
  var h, n;
  if (tab === "sz") {
    var L = (window.GLOS || []).filter(function (g) { return ok(g[0] + " " + g[1], g[2]); });
    L.sort(function (a, b) { return a[0].localeCompare(b[0], "hu"); });
    n = L.length;
    h = L.map(function (g) {
      return '<div class="gli"><b>' + esc(g[0]) + "</b><p>" + esc(dq(g[1])) + "</p>" + refLink(g[2]) + "</div>";
    }).join("");
    $("glc").textContent = n + " szó" + (T.length || y ? " a szűrésnek megfelelően" : "");
  } else {
    var C = refCards().filter(function (c) { return ok(c.h.join(" ") + " " + R[c.k].n, c.k); });
    n = C.length;
    h = C.map(function (c) { return hbox(c.h) + '<p class="gll">' + refLink(c.k) + "</p>"; }).join("");
    $("glc").textContent = n + " hibakártya" + (T.length || y ? " a szűrésnek megfelelően" : "") + ". A kártyák a leckék „Gyakori hiba” dobozaiból jönnek.";
  }
  $("rp_" + tab).innerHTML = h || '<p class="mut">Nincs találat.</p>';
}

/* ---- Puska: a leckék Összefoglalás-szakaszaiból és Kulcsgondolat-dobozaiból, nyomtatható ---- */
var CHY = 9;
function cheat(y) {
  REV = false;
  scrollTo(0, 0);
  if (y) CHY = y;
  var h = '<div class="card cheat">' + pgHead("🧾 Puska", "home()", "Összes téma") + '<p class="mut noprint">A leckék kulcsgondolataiból és összefoglalásaiból készül, évfolyamonként. A <b>Nyomtatás</b> gombbal papírra vagy PDF-be mentheted.</p>' +
    '<div class="tabs itabs noprint" role="group" aria-label="Évfolyam">' + GR.map(function (g) {
      return '<button class="' + (g == CHY ? "on" : "") + '" aria-pressed="' + (g == CHY) + '" onclick="cheat(' + g + ')">' + GN[g] + "</button>";
    }).join("") + '</div><p class="noprint"><button class="btn" onclick="print()">🖨 Nyomtatás / mentés PDF-ként</button></p><h3 class="chh">' + GL[CHY] + '</h3><div class="chg">';
  topics(CHY).forEach(function (e, i) {
    var K = [], S2 = null;
    e.s.forEach(function (s) {
      if (s[4]) s[4].k.forEach(function (x) { K.push(x); });
      if (!S2 && /^(Összefoglal|Ellenőrzőlista)/.test(s[0])) S2 = s;
    });
    if (!K.length && !S2) return;
    h += '<section class="chs"><h4>' + (i + 1) + ". " + esc(e.n) + "</h4>" +
      (K.length ? "<ul class=\"chk\">" + K.map(function (x) { return "<li>💡 " + dl(x) + "</li>"; }).join("") + "</ul>" : "") +
      (S2 ? '<div class="tx">' + dl(S2[1]) + "</div>" : "") + "</section>";
  });
  h += '</div></div>';
  setV(h, "nar");
}
