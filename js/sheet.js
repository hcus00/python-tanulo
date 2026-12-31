/*
 * Feladatlap generátor (tanároknak): a leckék feladataiból és a feladatlap-bankból (js/data/lapbank.js, forrás: tananyag/feladatlap/)
 * nyomtatható feladatlapot és megoldókulcsot állít össze. A PDF a böngésző nyomtatási ablakából készül („Mentés PDF-ként”),
 * így a szöveg kijelölhető, a kód szép, és semmi nem megy ki a gépedről.
 *
 * A lap a beállításokból és egy azonosítóból (seed) áll elő, ugyanazzal a kettővel ugyanaz a lap jön ki (amíg a feladatbank nem bővül).
 * Feladatlap-bank: a fájlok nevei megegyeznek a leckékével; a „valtozatok:” listás sablonok külön feladatokat adnak, ezekből egy lapra egy kerül,
 * a B csoport lapján pedig ugyanannak a sablonnak egy másik változata (párhuzamos feladat, más számokkal).
 */
var SHEET_TYPES = [   /* feladattípusok: kulcs, név, alapértelmezett darabszám és pont, rövid leírás */
  { k: "teszt", n: "Tesztkérdés", c: 4, p: 1, d: "egy jó válaszos kérdés" },
  { k: "rovid", n: "Rövid válasz", c: 2, p: 1, d: "kérdésre egy szót vagy számot kell írni" },
  { k: "kimenet", n: "Kódolvasás", c: 3, p: 2, d: "mit ír ki, mi az eredménye a programnak" },
  { k: "nyomk", n: "Nyomkövetés", c: 1, p: 3, d: "táblázat kitöltése a program lépésenként" },
  { k: "sorrend", n: "Sorbarendezés", c: 0, p: 2, d: "a program sorainak helyes sorrendje" },
  { k: "hiba", n: "Hibakeresés", c: 1, p: 3, d: "hibás program javítása" },
  { k: "program", n: "Programírás", c: 2, p: 5, d: "programot kell írni papíron" }
];
var sheetCfg = null;      /* az aktuális beállítások */
var sheetDoc = null;      /* az utolsó összeállított lap */
var sheetLoaded = false;     /* a bank be van-e töltve */

/* ---- kis segédek ---- */
function shRng(str) {
  var h = 1779033703 ^ str.length, i;
  for (i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  var a = h >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shShuf(L, rnd) {
  L = L.slice();
  for (var a = L.length - 1; a > 0; a--) { var b = Math.floor(rnd() * (a + 1)), x = L[a]; L[a] = L[b]; L[b] = x; }
  return L;
}
function shSeed() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }
function shKind(q) {
  if (q.k) return q.bug ? "hiba" : "program";
  if (q.pz) return "sorrend";
  if (q.tr) return "nyomk";
  if (q.o) return "teszt";
  return q.c ? "kimenet" : "rovid";
}
function shKeyOrd(k) { var m = k.split("-"); return +m[0] * 100 + +m[1]; }
function shTopicName(k) { var m = k.split("-"), g = (GRADE_TAG[m[0]] || m[0]).replace(/\.$/, ""); return g + "." + (+m[1] + 1) + " " + TOPICS[k].n; }
/* papíron nem értelmezhető vagy véletlentől függő feladatok kimaradnak */
function shOk(q) {
  /* a lecke korábbi példaprogramjára hivatkozó, önmagában nem értelmezhető kérdések */
  if (!q.c && !q.g && /(szökőéves|összegző|osztós|átlagos) program|A feladat szerint/i.test(q.q)) return false;
  if (/Játszótér|Lépésenként|kattints|Kódszerkesztő|szerkesztőben|gombra/.test(q.q + " " + (q.h || ""))) return false;
  if (q.ts && q.ts.some(function (t) { return t[3] !== undefined && t[3] !== null && t[3] !== ""; })) return false;
  if (q.dr) return false;   /* teknőcös rajzfeladat: csak a képernyőn ellenőrizhető */
  return true;
}
function shClean(t) {
  return codeQuotes(t).replace(/\s*\([^()]*írd be[^()]*\)/g, "").replace(/\s*Segít a[^.]*Játszótér[^.]*\./, "").replace(/\s*\(Az első sor példa\.\)/, " Az első sor példa.");
}
function shPt(p) { return p + " pont"; }
var shEsc = esc;
/* A programírós feladat adott kódja (például „javítsd ki”, „az első sort ne módosítsd”); a puszta beolvasó sorokat nem mutatjuk. */
function shGiven(q) {
  var L = (q.st || "").split("\n").filter(function (l) { return l.trim() && l.trim().charAt(0) !== "#"; });
  var real = L.filter(function (l) { return !/^\s*\w+\s*=\s*(int|float|str)?\(?\s*input\(\s*\)\s*\)?\s*$/.test(l); });
  return real.length ? q.st.replace(/\n+$/, "") : "";
}
function shCode(c) { return "<pre>" + highlight(dblQuotes(c.replace(/\n+$/, ""))) + "</pre>"; }
/* nyomkövetési feladat kódja: sorszámokkal, a figyelt sor megjelölve */
function shTraceCode(q) {
  var at = q.tr && q.tr.at;
  if (!at) return shCode(q.c);
  return '<pre class="shtrc">' + dblQuotes(q.c.replace(/\n+$/, "")).split("\n").map(function (s, i) {
    return '<span class="shl' + (i + 1 === at ? " on" : i + 1 > at && i + 1 <= (q.tr.to || at) ? " lp" : "") + '"><i>' + (i +
        1) + "</i>" + (highlight(s) || "&#8203;") + "</span>";
  }).join("") + "</pre>";
}

/* ---- beállítások ---- */
function shDefault() {
  var g = [];
  for (var i = 0; TOPICS[curGrade + "-" + i]; i++) g.push(curGrade + "-" + i);
  var n = {}, p = {};
  SHEET_TYPES.forEach(function (t) { n[t.k] = t.c; p[t.k] = t.p; });
  return { title: "Python gyakorló feladatlap", sub: "", g: g, n: n, p: p, name: true, tag: false, pts: true, bands: true, band: [40, 55, 70, 85],
    grp: 1, order: "tipus", key: "sep", space: "m", size: "m", bw: false, nofb: false, fcap: true, fc: "any", rr: {}, seed: shSeed() };
}
function shLoadCfg() {
  var d = shDefault(), s = null;
  try { s = JSON.parse(localStorage.getItem("pyt-lap") || "null"); } catch (e) {}
  if (s && typeof s === "object") {
    Object.keys(d).forEach(function (k) {
      if (s[k] === undefined) return;
      if (k === "n" || k === "p") { Object.keys(d[k]).forEach(function (t) { if (typeof s[k][t] === "number") d[k][t] = s[k][t]; }); }
      else d[k] = s[k];
    });
    d.g = (d.g || []).filter(function (k) { return TOPICS[k]; });
    if (!Array.isArray(d.band) || d.band.length !== 4) d.band = [40, 55, 70, 85];
    d.rr = shRrClean(d.rr);
    if (["any", "min", "none"].indexOf(d.fc) < 0) d.fc = "any";
  }
  return d;
}
/* egy-egy feladat cseréje: rr = {"típus:sorszám": hányszor cserélték}; csak kis egész értékeket fogadunk el (a linkből is jöhet) */
function shRrClean(o) {
  var r = {};
  if (o && typeof o === "object") Object.keys(o).forEach(function (k) { var n = +o[k]; if (/^[a-z]+:\d{1,2}$/.test(k) && n >= 1 && n <= 99) r[k] = Math.floor(n); });
  return r;
}
/* folyamatábrás feladat: az ábrája a folyamatábrák közül való */
function shIsFc(q) { return !!(q.g && FLOWCHARTS[q.g]); }
function shSave() { try { localStorage.setItem("pyt-lap", JSON.stringify(sheetCfg)); } catch (e) {} }

/* ---- feladatok összegyűjtése és kiválasztása ---- */
function shPool(keys, c) {
  var P = [], noFc = c && c.fc === "none";
  keys.slice().sort(function (a, b) { return shKeyOrd(a) - shKeyOrd(b); }).forEach(function (k) {
    var add = function (q, id) { if (shOk(q) && !(noFc && shIsFc(q))) P.push({ id: id, q: q, kind: shKind(q), topic: k, sb: q.sb || "" }); };
    if (TOPICS[k]) TOPICS[k].t.forEach(function (q, j) { add(q, "L" + k + "-" + j); });
    if (typeof WB !== "undefined" && WB[k]) WB[k].forEach(function (q, j) { add(q, "W" + k + "-" + j); });
  });
  return P;
}
/* hány különböző „hely” van egy típusból (az azonos sablonú változatok egy helynek számítanak) */
function shAvail(pool) {
  var A = {}, seen = {};
  SHEET_TYPES.forEach(function (t) { A[t.k] = 0; });
  pool.forEach(function (it) { var s = it.kind + "|" + (it.sb || it.id); if (!seen[s]) { seen[s] = 1; A[it.kind]++; } });
  return A;
}
function shPrep(it, rnd) {
  var q = it.q, x = { it: it };
  if (it.kind === "teszt") {
    var L = q.o.map(function (_, i) { return i; });
    if (!q.o.some(function (o) { return /^(mind|az összes|egyik sem|a fenti|egyik se|a másik)/i.test(o.replace(/<[^>]*>/g, "").trim()); })) L = shShuf(L, rnd);
    x.ord = L;
  } else if (it.kind === "sorrend") {
    var P = q.pz.map(function (s, i) { return { s: s, i: i }; }), S2 = P, t = 0;
    do { S2 = shShuf(P, rnd); } while (S2.length > 1 && S2.every(function (o, i) { return o.i === i; }) && ++t < 20);
    x.sh = S2;
  }
  return x;
}
/* Egy csoport (A, B, …) összeállítása. A „prev” az előző csoport kiválasztása: a B csoport ugyanazt a szerkezetet kapja más változatokkal. */
function shPick(pool, c, prev, used, warn) {
  var byKind = {}, chosen = [], gid = {};
  SHEET_TYPES.forEach(function (t) { byKind[t.k] = []; });
  pool.forEach(function (it) { byKind[it.kind].push(it); });
  var sbUsed = {};
  if (prev) {
    /* párhuzamos feladatok: az A csoport feladatai helyett azonos sablonú más változat, vagy azonos típusú és témájú másik feladat */
    prev.forEach(function (x) {
      var it = x.it, cand = pool.filter(function (o) { return o.kind === it.kind && !used[o.id] && !sbUsed[o.sb || o.id] && o.id !== it.id && (it.sb ? o.sb === it.sb : !o.sb); });
      var same = cand.filter(function (o) { return o.topic === it.topic; });
      if (!cand.length && it.sb) { warn.push("A(z) „" + shTopicName(it.topic) +
          "” egyik sablonjának nincs több változata, ezért a feladat mindkét csoportban ugyanaz."); }
      var p = same.length ? same : cand, rb = shRng(c.seed + "|B|" + it.id);
      var o = p.length ? p[Math.floor(rb() * p.length)] : it;
      if (o === it && !(it.sb && !cand.length)) warn.push("Nincs elég különböző „" +
          SHEET_TYPES.filter(function (t) { return t.k === it.kind; })[0].n.toLowerCase() + "” feladat, ezért az egyik feladat mindkét csoportban ugyanaz.");
      used[o.id] = 1; sbUsed[o.sb || o.id] = 1;
      var xb = shPrep(o, rb); xb.slot = x.slot; chosen.push(xb);
    });
    return chosen;
  }
  SHEET_TYPES.forEach(function (t) {
    var n = c.n[t.k] || 0;
    if (!n) return;
    var rnd = shRng(c.seed + "|" + t.k + "|" + c.g.join(",")), cand = shShuf(byKind[t.k], rnd), got = [];
    /* témák szerinti körbejárás, hogy ne egy témából jöjjön minden */
    var buckets = {}, order = [];
    cand.forEach(function (it) { if (!buckets[it.topic]) { buckets[it.topic] = []; order.push(it.topic); } buckets[it.topic].push(it); });
    order = shShuf(order, rnd);
    var guard = 0;
    while (got.length < n && guard++ < 5000) {
      var any = false;
      for (var k = 0; k < order.length && got.length < n; k++) {
        var b = buckets[order[k]];
        while (b.length) {
          var it = b.shift();
          if (used[it.id] || sbUsed[it.sb || it.id]) continue;
          got.push(it); used[it.id] = 1; sbUsed[it.sb || it.id] = 1; any = true; break;
        }
      }
      if (!any) break;
    }
    if (got.length < n) warn.push(t.n + ": csak " + got.length + " feladat érhető el a választott témákból (" + n + " kellett volna).");
    /* a tanár által lecserélt feladatok: a hely új feladatot kap (a régi nem jön vissza) */
    var tko = got.map(function (it) { return shKeyOrd(it.topic); });
    got.forEach(function (it, i) {
      var r = (c.rr || {})[t.k + ":" + i];
      if (!r) return;
      var rest = byKind[t.k].filter(function (o) { return !used[o.id] && !sbUsed[o.sb || o.id]; });
      if (!rest.length) { warn.push(t.n + ": a(z) " + (i + 1) + ". feladat helyett nincs másik a választott témákban."); return; }
      var rr = shRng(c.seed + "|csere|" + t.k + "|" + i + "|" + r), o = rest[Math.floor(rr() * rest.length)];
      used[o.id] = 1; sbUsed[o.sb || o.id] = 1; got[i] = o;
    });
    /* tk: a sorrendhez használt témaszám az eredeti feladaté, így a lecserélt feladat a helyén marad */
    got.forEach(function (it, i) { var x = shPrep(it, shRng(c.seed + "|P|" + it.id)); x.slot = t.k + ":" + i; x.tk = tko[i]; chosen.push(x); });
  });
  /* legalább egy folyamatábrás feladat: ha nem jött, egy ábrás feladat kerül egy azonos típusú helyére */
  if (c.fc === "min" && chosen.length && !chosen.some(function (x) { return shIsFc(x.it.q); })) {
    var fcs = pool.filter(function (o) { return shIsFc(o.q) && !used[o.id] && !sbUsed[o.sb || o.id] && chosen.some(function (x) { return x.it.kind === o.kind; }); });
    if (fcs.length) {
      var o = fcs[Math.floor(shRng(c.seed + "|abra")() * fcs.length)], j = -1;
      chosen.forEach(function (x, k) { if (x.it.kind === o.kind) j = k; });
      used[o.id] = 1;
      var x2 = shPrep(o, shRng(c.seed + "|P|" + o.id)); x2.slot = chosen[j].slot; x2.tk = chosen[j].tk; chosen[j] = x2;
    } else warn.push("A választott témákban és típusokban nincs folyamatábrás feladat.");
  }
  return chosen;
}
function shSort(L, c) {
  if (c.order === "veletlen") return shShuf(L, shRng(c.seed + "|sorrend|" + c.g.join(",")));
  var ko = {};
  SHEET_TYPES.forEach(function (t, i) { ko[t.k] = i; });
  return L.slice().sort(function (a, b) {
    var ta = a.tk != null ? a.tk : shKeyOrd(a.it.topic), tb = b.tk != null ? b.tk : shKeyOrd(b.it.topic);
    if (c.order === "tema") return ta - tb || ko[a.it.kind] - ko[b.it.kind];
    return ko[a.it.kind] - ko[b.it.kind] || ta - tb;
  });
}
/* A teljes lap: csoportok, pontok, figyelmeztetések. A B csoport sorrendje az A csoportéhoz igazodik, így az i. feladat az i. feladatnak felel meg. */
function shBuild(c) {
  var pool = shPool(c.g, c), warn = [], used = {}, groups = [];
  var A = shSort(shPick(pool, c, null, used, warn), c);
  groups.push({ n: c.grp > 1 ? "A" : "", L: A });
  if (c.grp > 1) {
    var B = shPick(pool, c, A, used, warn);
    groups.push({ n: "B", L: B });
  }
  var uniq = {};
  warn = warn.filter(function (w) { return !uniq[w] && (uniq[w] = 1); });
  var total = 0;
  A.forEach(function (x) { total += c.p[x.it.kind] || 0; });
  return { groups: groups, total: total, warn: warn, avail: shAvail(pool), pool: pool };
}

/* ---- megjelenítés: a feladatlap ---- */
function shLetter(i) { return String.fromCharCode(97 + i); }
function shLines(n) { return '<div class="shln" style="--n:' + n + '"></div>'; }
function shSp(c, base) { return Math.max(3, Math.round(base * (c.space === "s" ? 0.7 : c.space === "l" ? 1.5 : 1))); }
function shFiles(q) {
  return q.fl ? q.fl.map(function (f) { return '<div class="shfl"><b>A(z) <code>' + shEsc(f[0]) + "</code> fájl tartalma:</b>" +
      "<pre>" + shEsc(f[1].replace(/\n+$/, "")) + "</pre></div>"; }).join("") : "";
}
function shExample(q) {
  var t0 = q.ts && q.ts[0];
  if (!t0) return "";
  return '<div class="shex">' + (t0[0] !== "" ? "<div><b>Példa bemenet</b><pre>" + shEsc(t0[0]) + "</pre></div>" : "") +
    "<div><b>Példa kimenet</b><pre>" + shEsc(t0[1]) + "</pre></div></div>";
}
function shTable(q, key) {
  var T = q.tr, hid = {};
  T.hid.forEach(function (h) { hid[h[0] + "," + h[1]] = 1; });
  return '<table class="shtr"><tr><th>' + shEsc(T.h || "") + "</th>" + T.cols.map(function (cc) { return "<th>" + shEsc(cc) + "</th>"; }).join("") + "</tr>" +
    T.rows.map(function (r, ri) {
      return "<tr><th>" + trLabel(ri) + "</th>" + r.map(function (v, ci) { return hid[ri + "," +
          ci] && !key ? "<td></td>" : "<td>" + shEsc(dblQuotes(v)) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</table>";
}
function shTask(x, num, c) {
  var q = x.it.q, kind = x.it.kind, pt = c.p[kind] || 0, h = "", body = "";
  if (q.g) h += '<div class="shfig">' + flowFig(q.g) + "</div>";
  if (kind === "kimenet" || kind === "teszt" || kind === "nyomk") { if (q.c) h += kind === "nyomk" ? shTraceCode(q) : shCode(q.c); }
  if (kind === "kimenet") {
    if (q.bm !== undefined) h += "<div><b>Bemenet</b> (a billentyűzetről, soronként):<pre>" + shEsc(q.bm) + "</pre></div>";
    var lines = (q.i[0].match(/\n/g) || []).length + 1;
    body = /\n/.test(q.i[0]) || q.i[0].length > 24 ? '<div class="sha"><b>Kimenet:</b>' + shLines(Math.max(2, shSp(c, lines +
        1))) + "</div>" : '<div class="sha"><b>Válasz:</b> <span class="shul"></span></div>';
  } else if (kind === "rovid") {
    body = '<div class="sha"><b>Válasz:</b> <span class="shul"></span></div>';
  } else if (kind === "teszt") {
    body = '<div class="shop' + (q.oc ? " oc" : "") + '">' + x.ord.map(function (k, i) {
      return '<div class="sho"><span class="shlt">' + shLetter(i) + ")</span>" + (q.oc ? shCode(q.o[k]) : "<span>" + optHtml(q.o[k]) + "</span>") + "</div>";
    }).join("") + "</div>";
  } else if (kind === "nyomk") {
    body = shTable(q, false);
  } else if (kind === "sorrend") {
    h += shFiles(q);
    body = '<div class="shpz">' + x.sh.map(function (o, i) { return '<div class="shpl"><span class="shlt">' +
        String.fromCharCode(65 + i) + "</span><code>" + highlight(dblQuotes(o.s)) + "</code></div>"; }).join("") + "</div>" +
      '<div class="sha"><b>A helyes sorrend betűi:</b> ' + x.sh.map(function () { return '<span class="shbx"></span>'; }).join("") + "</div>";
  } else if (kind === "hiba") {
    h += shFiles(q) + "<pre>" + highlight(dblQuotes(q.st.replace(/\n+$/, ""))) + "</pre>" + shExample(q);
    body = '<div class="sha"><b>A hiba helye és a javítás:</b>' + shLines(shSp(c, 5)) + "</div>";
  } else {   /* program */
    var gv = shGiven(q);
    h += shFiles(q) + (gv ? '<div class="shgv"><b>Adott kód:</b><pre>' + highlight(dblQuotes(gv)) + "</pre></div>" : "") + shExample(q);
    body = '<div class="sha">' + shLines(shSp(c, Math.min(22, Math.max(8, q.m.split("\n").length + 5)))) + "</div>";
  }
  return '<div class="sht"><div class="shq"><b class="shn">' + num + ".</b> <span>" + shClean(q.q) + "</span>" +
    (c.tag ? ' <em class="shtg">' + shEsc(shTopicName(x.it.topic)) + "</em>" : "") +
    (c.pts && pt ? ' <span class="shpt">(' + shPt(pt) + ")</span>" : "") + "</div>" + h + body + "</div>";
}
function shBands(c, total) {
  if (!c.bands || !total) return "";
  var m = c.band.map(function (p) { return Math.ceil(total * p / 100 - 1e-9); }), N = ["Elégtelen (1)", "Elégséges (2)", "Közepes (3)", "Jó (4)", "Jeles (5)"];
  var lo = [0, m[0], m[1], m[2], m[3]], hi = [m[0] - 1, m[1] - 1, m[2] - 1, m[3] - 1, total];
  return '<table class="shbd"><tr><th>Érdemjegy</th>' + N.map(function (n) { return "<th>" + n + "</th>"; }).join("") + "</tr><tr><th>Pont</th>" +
    N.map(function (_, i) { return "<td>" + (hi[i] < lo[i] ? "–" : lo[i] === hi[i] ? lo[i] : lo[i] + "–" + hi[i]) + "</td>"; }).join("") + "</tr></table>";
}
function shHead(c, g, total, key) {
  return '<div class="shh"><div class="shht"><h2>' + shEsc(c.title || "Feladatlap") + (key ? " – megoldókulcs" : "") +
      (g.n ? ' <span class="shgr">' + g.n + " csoport</span>" : "") + "</h2>" +
    (c.sub ? '<div class="shsub">' + shEsc(c.sub) + "</div>" : "") + "</div>" +
    '<div class="shsc">' + (key ? "Összesen: <b>" + shPt(total) + "</b>" : "Pont: <span class=\"shul s\"></span> / <b>" + total + "</b>") + "</div></div>" +
    (c.name && !key ? '<div class="shnm"><span>Név: <i class="shul"></i></span><span>Osztály: <i class="shul ' +
        's"></i></span><span>Dátum: <i class="shul s"></i></span></div>' : "");
}
function shSheet(c, g, total) {
  var n = 0;
  return '<section class="shp">' + shHead(c, g, total, false) + g.L.map(function (x) {
    var h = shTask(x, ++n, c);
    /* csere gomb csak az előnézetben (nyomtatáskor nem látszik), az A csoportnál; a B csoport párhuzamos feladata vele együtt változik */
    return g.n === "B" || !x.slot ? h : '<div class="shtw">' + h + '<button class="shrr noprint" onclick="shReroll(\'' + x.slot +
        '\')" title="Csak ezt a feladatot cseréli le egy másikra" aria-label="A(z) ' + n + '. feladat cseréje">' + ico("refresh-cw") + "</button></div>";
  }).join("") +
    '<div class="shfoot">' + (c.bands ? shBands(c, total) : "") + '<div class="shid">Azonosító: ' + shEsc(c.seed) + (g.n ? "-" +
        g.n : "") + " · PyTanuló</div></div></section>";
}
/* ---- megjelenítés: a megoldókulcs ---- */
function shKeyItem(x, num, c) {
  var q = x.it.q, kind = x.it.kind, pt = c.p[kind] || 0, a = "";
  if (kind === "teszt") {
    var pos = x.ord.indexOf(q.a);
    a = "<b>" + shLetter(pos) + ")</b> " + (q.oc ? "" : optHtml(q.o[q.a])) + (q.oc ? shCode(q.o[q.a]) : "") + (q.e ? '<div class="shex2">' + codeQuotes(q.e) + "</div>" : "");
  } else if (kind === "rovid" || kind === "kimenet") {
    a = /\n/.test(q.i[0]) ? "<pre>" + shEsc(q.i[0]) + "</pre>" : "<b>" + shEsc(q.i[0]) + "</b>";
    if (q.i.length > 1) a += '<div class="shex2">Elfogadható még: ' + q.i.slice(1, 4).map(function (s) { return "<code>" + shEsc(s) + "</code>"; }).join(", ") + "</div>";
  } else if (kind === "nyomk") {
    a = shTable(q, true);
  } else if (kind === "sorrend") {
    var seq = [];
    for (var p = 0; p < q.pz.length; p++) for (var i = 0; i < x.sh.length; i++) if (x.sh[i].i === p) seq.push(String.fromCharCode(65 + i));
    a = "<b>" + seq.join(" – ") + "</b>" + shCode(q.pz.join("\n")) +
        (q.ts ? '<div class="shex2">Más helyes sorrend is elfogadható, ha ugyanazt a kimenetet adja.</div>' : "");
  } else if (kind === "hiba") {
    var loc = (q.hs || []).filter(function (h) { return h[0] === "l"; })[0];
    a = (loc ? '<div class="shex2">' + shEsc(loc[1]) + "</div>" : "") + "<div>Javított program:</div>" + shCode(q.m);
  } else {
    a = shCode(q.m) + shScheme(q, pt);
  }
  return '<div class="shk"><div class="shq"><b class="shn">' + num + ".</b> " + '<span class="shtg2">' + shEsc(shTopicName(x.it.topic)) + "</span>" +
    (pt ? ' <span class="shpt">(' + shPt(pt) + ")</span>" : "") + '</div><div class="shka">' + a + "</div></div>";
}
/* pontozási javaslat programozós feladatokhoz: a javítási útmutatók logikájára, logikai egységenként */
function shScheme(q, pt) {
  if (pt < 3) return "";
  var m = q.m, parts = [];
  if (/input\(/.test(m)) parts.push(["az adatok beolvasása és átalakítása", 1]);
  if (/print\(|\.write\(/.test(m)) parts.push(["az eredmény kiírása a kért formában", 1]);
  var core = pt - parts.reduce(function (s, p) { return s + p[1]; }, 0);
  if (core < 1) return "";
  parts.splice(1, 0, [/for |while /.test(m) ? "a feldolgozás (ciklus, feltételek) helyes logikája" : "a számítás vagy a döntés helyes logikája", core]);
  return '<div class="shex2"><b>Pontozási javaslat</b> (logikai egységenként, részpontok adhatók): ' +
      parts.map(function (p) { return p[0] + ": " + shPt(p[1]); }).join("; ") + ". Más, a teszteken helyes megoldás is elfogadható.</div>";
}
function shKeyPage(c, g, total) {
  var n = 0;
  return '<section class="shp shkey">' + shHead(c, g, total, true) + g.L.map(function (x) { return shKeyItem(x, ++n, c); }).join("") +
    '<div class="shfoot"><div class="shid">Azonosító: ' + shEsc(c.seed) + (g.n ? "-" + g.n : "") + " · PyTanuló</div></div></section>";
}
function shDoc(D, c) {
  var h = "";
  if (c.key !== "only") D.groups.forEach(function (g) { h += shSheet(c, g, D.total); });
  if (c.key !== "none") D.groups.forEach(function (g) { h += shKeyPage(c, g, D.total); });
  return h;
}

/* ---- a felület ---- */
function sheet() {
  reviewMode = false; scrollTo(0, 0);
  if (!sheetCfg) sheetCfg = shLoadCfg();
  if (!sheetLoaded) {
    setV(pgCard("", "📝 Feladatlap generátor", "home()", "Összes téma") + '<p class="mut" id="shld">A feladatbank betöltése…</p></div>', "nar");
    var done = function () { sheetLoaded = true; shUi(); };
    if (typeof WB !== "undefined") return done();
    var s = document.createElement("script");
    s.src = "js/data/lapbank.js";
    s.onload = done;
    s.onerror = function () { var e = $("shld"); if (e) e.textContent = "A feladatbank nem tölthető be (nincs kapcsolat?). Próbáld újra később."; };
    document.head.appendChild(s);
    return;
  }
  shUi();
}
function shTopicCount(k) {
  var a = TOPICS[k].t.filter(shOk).length, b = (typeof WB !== "undefined" && WB[k] ? WB[k] : []).filter(shOk).length;
  return a + b;
}
/* beállítás-vezérlők: szegmentált választó (rádiógombok) és kapcsoló (jelölőnégyzet), a témalista és az Információ lapjaival egységes megjelenéssel */
function shSeg(name, cur, opts) {
  return '<div class="seg" role="radiogroup" aria-labelledby="shl_' + name + '">' + opts.map(function (o) {
    return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(cur) === o[0] ? " checked" : "") +
        ' onchange="shUpd()"><span>' + o[1] + "</span></label>";
  }).join("") + "</div>";
}
function shRow(name, title, hint, ctl) {
  return '<div class="shrow"><div class="shrl"><b id="shl_' + name + '">' + title + "</b>" + (hint ? "<small>" + hint + "</small>" : "") + "</div>" + ctl + "</div>";
}
function shSw(id, v, t, hint) {
  return '<label class="shsw" for="' + id + '"><span>' + t + (hint ? "<small>" + hint + "</small>" : "") +
      '</span><input type="checkbox" role="switch" id="' + id + '"' + (v ? " checked" : "") + ' onchange="shUpd()"></label>';
}
function shUi() {
  var c = sheetCfg, h = pgCard("shui", "📝 Feladatlap generátor", "home()", "Összes téma") +
    '<p class="mut">Válassz témákat és feladattípusokat, add meg a darabszámot: a lap és a megoldókulcs azonnal megjelenik. A <b>Nyomtatás</b> gombbal a böngésző nyomtatási ablakában a <b>Mentés PDF-ként</b> célt is választhatod.</p>' +
    '<p class="shact">' + btnHtml("🖨 Nyomtatás / mentés PDF-ként", "shPrint()") +
      '<button class="btn gh" id="shnew" onclick="shNew()"><span class="shdice" aria-hidden="true">🎲</span> <span id="shnewt">Új sorsolás</span></button>' +
    btnHtml("↓ Az előnézethez", "shJump()", "gh shjump") + '<span id="shlk" class="shlk"></span></p>' +
    (window.top !== window ? '<p class="mut"><small>Ez a beágyazott megjelenítés a nyomtatást letilthatja. Ha a gomb nem csinál ' +
        'semmit, nyisd meg az oldalt külön böngészőlapon, ott működik.</small></p>' : "") + "</div>";
  h += '<div class="shgrid"><div class="shui">';
  /* 1. cím */
  h += '<section class="card shset" aria-labelledby="shh1"><h3 class="shh3" id="shh1"><span class="shnb">1</span> Cím</h3>' +
    '<div class="shrow"><label class="shrl" for="shti"><b>A lap címe</b></label><input id="shti" class="o shin" maxlength="80" value="' +
      shEsc(c.title) + '" oninput="shUpd()"></div>' +
    '<div class="shrow"><label class="shrl" for="shsu"><b>Alcím</b><small>például az osztály vagy a témazáró jele, elhagyható</small></label><input id="shsu" class="o shin" maxlength="80" value="' +
        shEsc(c.sub) + '" oninput="shUpd()"></div></section>';
  /* 2. témák */
  h += '<section class="card shset" aria-labelledby="shh2"><h3 class="shh3" id="shh2"><span class="shnb">2</span> Témák</h3><p ' +
      'class="mut shnote">A bejelölt témák feladataiból válogat a program. A zárójeles szám a használható feladatok száma.</p>';
  GRADES.forEach(function (y) {
    var ks = [];
    for (var i = 0; TOPICS[y + "-" + i]; i++) ks.push(y + "-" + i);
    var sel = ks.filter(function (k) { return c.g.indexOf(k) >= 0; }).length;
    h += '<div class="shgd" id="shgd' + y + '"><div class="shgh"><label class="chk"><input type="checkbox" data-y="' + y +
        '" onchange="shGrade(' + y + ',this.checked)"' + (sel === ks.length ? " checked" : "") + '> <b>' + GRADE_NAME[y] +
        '</b></label> <span class="mut" id="shgc' + y + '">' + sel + "/" + ks.length + '</span>' +
      '<button class="shgt" aria-expanded="' + (sel > 0) + '" aria-controls="shgl' + y + '" aria-label="' + GRADE_NAME[y] +
        ' témáinak mutatása vagy elrejtése" onclick="shTog(' + y + ')">▾</button></div>' +
      '<div class="shgl" id="shgl' + y + '"' + (sel ? "" : " hidden") + ">" +
      ks.map(function (k) {
        return '<label class="chk shtp"><input type="checkbox" data-k="' + k + '" onchange="shUpd()"' +
            (c.g.indexOf(k) >= 0 ? " checked" : "") + "> <span>" + (+k.split("-")[1] + 1) + ". " + shEsc(TOPICS[k].n) +
            ' <span class="mut">(' + shTopicCount(k) + ")</span></span></label>";
      }).join("") + "</div></div>";
  });
  h += "</section>";
  /* 3. típusok */
  h += '<section class="card shset" aria-labelledby="shh3"><h3 class="shh3" id="shh3"><span class="shnb">3</span> ' +
      'Feladattípusok</h3><div class="shty"><div class="shth" aria-hidden="true"><span></span><span>darab</span><span>pont</span></div>' +
    SHEET_TYPES.map(function (t) {
      return '<div class="shtr2"><label for="shn_' + t.k + '"><b>' + t.n + '</b><small>' + t.d + ' · <span id="sha_' + t.k + '"></span></small></label>' +
        '<input id="shn_' + t.k + '" class="o shnum" type="number" min="0" max="30" value="' + c.n[t.k] + '" oninput="shUpd()" aria-label="' + t.n + ' darabszáma">' +
        '<input id="shp_' + t.k + '" class="o shnum" type="number" min="0" max="50" value="' + c.p[t.k] +
            '" oninput="shUpd()" aria-label="' + t.n + ' pontszáma feladatonként"></div>';
    }).join("") + '</div><p class="shsum" id="shsum"></p></section>';
  /* 4. beállítások */
  var S3 = [["s", "Kisebb"], ["m", "Közepes"], ["l", "Nagyobb"]];
  h += '<section class="card shset" aria-labelledby="shh4"><h3 class="shh3" id="shh4"><span class="shnb">4</span> Beállítások</h3>' +
    shRow("shgrp", "Csoportok", "az A és B lap párhuzamos feladatokból áll, más számokkal", shSeg("shgrp", c.grp, [["1", "Egy változat"], ["2", "A és B csoport"]])) +
    shRow("shord", "A feladatok sorrendje", "", shSeg("shord", c.order, [["tipus", "Típusonként"], ["tema", "Témánként"], ["veletlen", "Véletlen"]])) +
    shRow("shfcm", "Folyamatábrás feladat", "a folyamatábrát értelmező vagy kiegészítő feladatok", shSeg("shfcm", c.fc, [["any", "Mindegy"], ["min", "Legalább egy"], ["none", "Ne legyen"]])) +
    shRow("shkey", "Megoldókulcs", "", shSeg("shkey", c.key, [["sep", "A lap után"], ["none", "Nem kell"], ["only", "Csak a kulcs"]])) +
    shRow("shsp", "Írásterület", "programírásnál és hibakeresésnél", shSeg("shsp", c.space, S3)) +
    shRow("shsz", "Betűméret", "", shSeg("shsz", c.size, S3)) +
    '<div class="shsws">' + shSw("shnm", c.name, "Név, osztály, dátum sor") + shSw("shpts", c.pts, "Pontszám a feladatok mellett") +
    shSw("shtg", c.tag, "Téma neve a feladat mellett", "a tanulók látnák, így tippet adhat") +
        shSw("shbw", c.bw, "Fekete-fehér kód", "színek nélkül, fekete-fehér nyomtatóhoz") +
    shSw("shbd", c.bands, "Érdemjegy-táblázat a lap alján") +
    shSw("shfc", c.fcap, "Magyarázó feliratok az ábrákon", "típusnevek, jelmagyarázatok; kikapcsolva kevesebb segítséget adnak") +
    shSw("shnf", c.nofb, "Digitális változat: az eredmény csak a beadás után látszik", "a tanuló nem látja azonnal, jó-e a " +
        "válasza; módosíthat, a Beadom gombra kap értékelést") + "</div>" +
    shRow("shband", "Érdemjegy-határok", "a pontok százaléka, ettől kezdve", '<div class="shbands">' + ["2", "3", "4", "5"].map(function (g, i) {
      return '<label><span>' + g + '-es</span><input class="o shnum" type="number" min="1" max="100" id="shb' + i + '" value="' +
          c.band[i] + '" oninput="shUpd()" aria-label="Az ' + g + '-es alsó határa százalékban"><i>%</i></label>';
    }).join("") + "</div>") +
    '<div class="shrow"><label class="shrl" for="shsd"><b>Azonosító</b><small>ugyanazzal az azonosítóval és beállításokkal ugyanaz a lap jön ki</small></label><input id="shsd" class="o shin shid2" maxlength="12" value="' +
        shEsc(c.seed) + '" oninput="shUpd()"></div></section>';
  h += "</div>";
  /* előnézet */
  h += '<div class="shpv" id="shpv" tabindex="0" role="region" aria-label="A feladatlap előnézete"><div id="shwarn" ' +
      'aria-live="polite"></div><div id="shdoc" class="shdoc"></div></div></div>';
  setV(h, "");
  var v = $("v"); v.classList.add("shwide");
  shUpd();
}
function shRv(name, d) { var e = document.querySelector('input[name="' + name + '"]:checked'); return e ? e.value : d; }
function shRead() {
  var c = sheetCfg, g = [];
  document.querySelectorAll("input[data-k]").forEach(function (e) { if (e.checked) g.push(e.dataset.k); });
  var num = function (id, d, lo, hi) { var e = $(id), n = e ? parseInt(e.value, 10) : NaN; return isNaN(n) ? d : Math.min(hi, Math.max(lo, n)); };
  c.g = g;
  c.title = $("shti").value; c.sub = $("shsu").value;
  SHEET_TYPES.forEach(function (t) { c.n[t.k] = num("shn_" + t.k, 0, 0, 30); c.p[t.k] = num("shp_" + t.k, 0, 0, 50); });
  c.grp = +shRv("shgrp", "1"); c.order = shRv("shord", "tipus"); c.key = shRv("shkey", "sep"); c.space = shRv("shsp", "m"); c.size = shRv("shsz", "m");
  c.name = $("shnm").checked; c.pts = $("shpts").checked; c.tag = $("shtg").checked; c.bw = $("shbw").checked; c.bands = $("shbd").checked; c.nofb = $("shnf").checked; c.fcap = $("shfc").checked;
  c.band = [0, 1, 2, 3].map(function (i) { return num("shb" + i, c.band[i], 1, 100); });
  c.seed = ($("shsd").value || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase() || c.seed;
  c.fc = shRv("shfcm", "any");
  /* ha a témák, a darabszámok vagy az azonosító megváltozik, a korábbi cserék érvényüket vesztik */
  var sig = c.seed + "|" + c.g.join(",") + "|" + JSON.stringify(c.n) + "|" + c.fc;
  if (c.rrs !== undefined && c.rrs !== sig) c.rr = {};
  c.rrs = sig;
}
function shReroll(slot) {
  sheetCfg.rr = sheetCfg.rr || {};
  sheetCfg.rr[slot] = (sheetCfg.rr[slot] || 0) + 1;
  shSave(); shUpd();
  toast("A feladat lecserélve. A többi feladat nem változott.");
}
function shUpd() {
  shRead();
  shSave();
  var c = sheetCfg, D = shBuild(c);
  sheetDoc = D;
  SHEET_TYPES.forEach(function (t) { var e = $("sha_" + t.k); if (e) e.textContent = "elérhető: " + D.avail[t.k]; });
  var perGrade = {};
  GRADES.forEach(function (y) { var n = 0, all = 0; for (var i = 0; TOPICS[y + "-" + i]; i++) { all++; if (c.g.indexOf(y + "-" +
      i) >= 0) n++; } perGrade[y] = [n, all]; var e = $("shgc" + y); if (e) e.textContent = n + "/" + all; });
  document.querySelectorAll("input[data-y]").forEach(function (e) { var y = e.dataset.y; e.checked = perGrade[y][0] === perGrade[y][1]; e.indeterminate = perGrade[y][0] > 0 && perGrade[y][0] < perGrade[y][1]; });
  var nt = D.groups[0].L.length, W = D.warn.slice();
  if (!c.g.length) W = ["Jelölj be legalább egy témát."];
  else if (!nt) W.unshift("A választott témákból és típusokból nem jön ki feladat: növeld a darabszámot, vagy jelölj be több témát.");
  $("shsum").innerHTML = "Összesen <b>" + nt + " feladat</b>, <b>" + D.total + " pont</b>" + (D.groups.length > 1 ? " csoportonként." : ".");
  $("shwarn").innerHTML = W.length ? '<div class="card shwn" role="status"><b>Figyelem</b><ul>' +
      W.map(function (w) { return "<li>" + shEsc(w) + "</li>"; }).join("") + "</ul></div>" : "";
  var d = $("shdoc");
  d.className = "shdoc sz" + c.size + (c.bw ? " bw" : "");
  FC_NOCAP = !c.fcap;
  try { d.innerHTML = nt ? shDoc(D, c) : ""; } finally { FC_NOCAP = false; }
  if (window.lapLinks) lapLinks();
}
function shTog(y) {
  var l = $("shgl" + y), b = document.querySelector("#shgd" + y + " .shgt");
  l.hidden = !l.hidden; b.setAttribute("aria-expanded", String(!l.hidden));
}
function shGrade(y, on) {
  document.querySelectorAll("input[data-k^='" + y + "-']").forEach(function (e) { e.checked = on; });
  var l = $("shgl" + y); if (on && l.hidden) shTog(y);
  shUpd();
}
function shNew() {
  sheetCfg.seed = shSeed();
  var e = $("shsd"); if (e) e.value = sheetCfg.seed;
  shUpd();
  /* látható visszajelzés: forgó kocka, a gomb felirata, felvillanó előnézet és üzenet (kis ablakban az előnézet nem látszik) */
  var b = $("shnew"), t = $("shnewt"), d = $("shdoc"), n = sheetDoc ? sheetDoc.groups[0].L.length : 0;
  if (b) { b.classList.remove("rolled"); void b.offsetWidth; b.classList.add("rolled"); }
  if (t) t.textContent = "Kész: új lap!";
  if (d) { d.classList.remove("shflash"); void d.offsetWidth; d.classList.add("shflash"); }
  clearTimeout(shNew.tm);
  shNew.tm = setTimeout(function () { var b2 = $("shnew"), t2 = $("shnewt"); if (b2) b2.classList.remove("rolled"); if (t2) t2.textContent = "Új sorsolás"; }, 1500);
  toast(n ? "Új feladatlap készült (" + sheetCfg.seed + "): " + n + " feladat, " + sheetDoc.total + " pont" : "Nincs mit sorsolni: jelölj be témákat és növeld a darabszámot.");
}
function shJump() {
  var p = $("shpv"); if (p) { p.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); p.focus({ preventScroll: true }); }
}
function shPrint() {
  if (!sheetDoc || !sheetDoc.groups[0].L.length) { toast("Előbb jelölj be témákat és feladatokat."); return; }
  try { window.print(); } catch (e) { toast("A nyomtatás ebben a nézetben nem érhető el. Nyisd meg az oldalt külön böngészőlapon."); }
}
