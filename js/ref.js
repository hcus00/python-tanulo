/*
 * Segédletek: Szószedet, Hibakártyák (a leckék „Gyakori hiba” dobozaiból) és a nyomtatható Puska.
 * Az adatok a leckékből (TOPICS[...].s[k][4]: {k: kulcsgondolatok, h: hibakártyák}) és a js/data/szotar.js-ből (GLOS) jönnek.
 */
function goTopic(k) {
  var m = /^(\d+)-(\d+)$/.exec(k);
  if (!m || !TOPICS[k]) return;
  curGrade = +m[1];
  lesson(+m[2]);
}
function refTitle(k) { return (TOPICS[k] ? (+k.split("-")[1] + 1) + ". " + TOPICS[k].n : k); }
function refLink(k) { return '<button class="lnk" onclick="goTopic(\'' + k + '\')">→ ' + esc(refTitle(k)) + "</button>"; }
function refCards() {
  var L = [];
  GRADES.forEach(function (y) {
    topics(y).forEach(function (e, i) {
      e.s.forEach(function (s) { if (s[4]) s[4].h.forEach(function (h) { L.push({ k: y + "-" + i, h: h }); }); });
    });
  });
  return L;
}

var REFT = [["sz", "📖 Szószedet"], ["hk", "⚠️ Hibakártyák"]];
/* Segédletek: a szószedet, a hibakártyák és a puska közös kiindulópontja (a ☰ menüből) */
function refs() {
  reviewMode = false;
  scrollTo(0, 0);
  var C = [["📖", "Szószedet", "A Python és a programozás fogalmai röviden, példákkal, kereshetően.", "gloss('sz')"],
    ["🃏", "Hibakártyák", "A gyakori hibaüzenetek jelentése, okai és javítása.", "gloss('hk')"],
    ["🧾", "Puska", "A leckék kulcsgondolatai évfolyamonként, nyomtatható formában.", "cheat()"]];
  setV(pgCard("", "📚 Segédletek", "home()", "Összes téma") +
    '<p class="mut">Ha elakadsz, vagy ismételni szeretnél, itt mindent egy helyen megtalálsz.</p><div class="rfc">' +
    C.map(function (c) {
      return '<button class="rfi" onclick="' + c[3] + '"><span class="rfe" aria-hidden="true">' + c[0] + '</span><span><b>' + c[1] + "</b><br><span class=\"mut\">" + c[2] + "</span></span></button>";
    }).join("") + "</div></div>", "nar");
}
function gloss(tab) {
  reviewMode = false;
  scrollTo(0, 0);
  var cur = tab || "sz";
  setV(pgCard("info", "📖 Szószedet és hibakártyák", "refs()", "Segédletek") +
    '<div class="tabs itabs" role="group" aria-label="A szószedet lapjai">' + REFT.map(function (t) {
      return '<button id="rt_' + t[0] + '" class="' + (t[0] === cur ? "on" : "") + '" aria-pressed="' + (t[0] === cur) +
          '" onclick="glTab(\'' + t[0] + '\')">' + t[1] + "</button>";
    }).join("") + "</div>" +
    '<div class="rfl"><input id="glq" class="o shin" type="search" aria-label="Keresés" placeholder="Keresés…" oninput="glFilter()" autocomplete="off">' +
    '<select id="gly" class="o" aria-label="Évfolyam szűrése" onchange="glFilter()"><option value="">Minden évfolyam</option>' +
      GRADES.map(function (y) { return '<option value="' + y + '">' + GRADE_NAME[y] + "</option>"; }).join("") + "</select></div>" +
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
      return '<div class="gli"><b>' + esc(g[0]) + "</b><p>" + esc(dblQuotes(g[1])) + "</p>" + refLink(g[2]) + "</div>";
    }).join("");
    $("glc").textContent = n + " szó" + (T.length || y ? " a szűrésnek megfelelően" : "");
  } else {
    var C = refCards().filter(function (c) { return ok(c.h.join(" ") + " " + TOPICS[c.k].n, c.k); });
    n = C.length;
    h = C.map(function (c) { return hbox(c.h) + '<p class="gll">' + refLink(c.k) + "</p>"; }).join("");
    $("glc").textContent = n + " hibakártya" + (T.length || y ? " a szűrésnek megfelelően" : "") + ". A kártyák a leckék „Gyakori hiba” dobozaiból jönnek.";
  }
  $("rp_" + tab).innerHTML = h || '<p class="mut">Nincs találat.</p>';
}

/* ---- Puska: a leckék Összefoglalás-szakaszaiból és Kulcsgondolat-dobozaiból, nyomtatható ---- */
var cheatGrade = 9;
function cheat(y) {
  reviewMode = false;
  scrollTo(0, 0);
  if (y) cheatGrade = y;
  var h = pgCard("cheat", "🧾 Puska", "refs()", "Segédletek", hdBtn("🖨", "Nyomtatás", "cheatPrint()", "Nyomtatás vagy mentés PDF-ként")) +
      '<p class="mut noprint">A leckék kulcsgondolataiból és összefoglalásaiból készül, évfolyamonként. A <b>Nyomtatás</b> gombbal papírra vagy PDF-be mentheted.</p>' +
    '<div class="tabs itabs noprint" role="group" aria-label="Évfolyam">' + GRADES.map(function (g) {
      return '<button class="' + (g == cheatGrade ? "on" : "") + '" aria-label="' + GRADE_NAME[g] + '" aria-pressed="' + (g == cheatGrade) + '" onclick="cheat(' + g + ')">' + GRADE_SHORT[g] + "</button>";
    }).join("") + '</div><h3 class="chh">' + GRADE_NAME[cheatGrade] + '</h3><div class="chg">';
  topics(cheatGrade).forEach(function (e, i) {
    var K = [], S2 = null;
    e.s.forEach(function (s) {
      if (s[4]) s[4].k.forEach(function (x) { K.push(x); });
      if (!S2 && /^(Összefoglal|Ellenőrzőlista)/.test(s[0])) S2 = s;
    });
    if (!K.length && !S2) return;
    h += '<section class="chs"><h4>' + (i + 1) + ". " + esc(e.n) + "</h4>" +
      (K.length ? "<ul class=\"chkl\">" + K.map(function (x) { return "<li>" + textHtml(x).replace(/^<p>/, "<p>💡 ") + "</li>"; }).join("") + "</ul>" : "") +
      (S2 ? '<div class="tx">' + textHtml(S2[1]) + "</div>" : "") + "</section>";
  });
  h += '</div><div id="chp" class="chpw" aria-hidden="true"></div></div>';
  setV(h, "nar");
}
/* Nyomtatás: a blokkokat mi osztjuk A4-es oldalakra, oldalanként két hasábba. A böngészők a hasábos (column) elrendezést
   nyomtatáskor különbözően tördelik, és némelyik (Safari, Firefox) egy blokkot két oldalra vág; a kézzel összerakott oldalakon
   minden blokk egészben marad. A méreteket egy láthatatlan, nyomtatási méretű tárolóban mérjük le (lásd .chpw a CSS-ben). */
var CH_PAGE_MM = 297 - 28, CH_MM = 96 / 25.4;
function cheatLayout() {
  var out = $("chp"), src = document.querySelector(".cheat .chg");
  if (!out || !src) return;
  var secs = [].slice.call(src.querySelectorAll(".chs"));
  var m = document.createElement("div");
  m.className = "chpw chm";
  m.innerHTML = '<div class="chpp"><h2 class="chpt">🧾 Puska · ' + esc(GRADE_NAME[cheatGrade]) + '</h2><div class="chpcs"><div class="chpc"></div></div></div>';
  document.body.appendChild(m);
  var col = m.querySelector(".chpc"), title = m.querySelector(".chpt");
  var H = CH_PAGE_MM * CH_MM * 0.97, first = H - title.getBoundingClientRect().height - 8;
  var hs = secs.map(function (s) { col.innerHTML = s.outerHTML; return col.firstChild.getBoundingClientRect().height + 8; });
  m.remove();
  /* mohó kitöltés: oldalanként előbb a bal, aztán a jobb hasáb */
  var pages = [], cur = null, avail = first;
  var newCol = function () {
    if (!cur || cur.length === 2) { cur = []; pages.push(cur); avail = pages.length === 1 ? first : H; }
    cur.push({ h: 0, s: [] });
  };
  newCol();
  secs.forEach(function (s, i) {
    var c = cur[cur.length - 1];
    if (c.s.length && c.h + hs[i] > avail) { newCol(); c = cur[cur.length - 1]; }
    c.s.push(s.outerHTML); c.h += hs[i];
  });
  out.innerHTML = pages.map(function (p, i) {
    return '<div class="chpp">' + (i ? "" : '<h2 class="chpt">🧾 Puska · ' + esc(GRADE_NAME[cheatGrade]) + "</h2>") + '<div class="chpcs">' +
        p.map(function (c) { return '<div class="chpc">' + c.s.join("") + "</div>"; }).join("") + "</div></div>";
  }).join("");
}
function cheatPrint() { cheatLayout(); print(); }
/* a böngésző saját nyomtatás parancsánál (Ctrl+P) is */
window.addEventListener("beforeprint", function () { if ($("chp")) cheatLayout(); });
