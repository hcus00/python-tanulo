/*
 * Folyamatábrák (SVG), JavaScriptből előállítva.
 * Miért nem külön .svg fájlok? Az inline SVG a lap CSS-változóit használja,
 * ezért követi a világos / sötét témát és a kézi témaváltót is.
 *
 * Használat: flowFig("kulcs") visszaadja a kész <figure> HTML-t.
 * Új ábra: vegyél fel egy kulcsot a FLOWCHARTS objektumba az fcBuild() segítségével.
 */
var FC_N = 0;
/* Ha igaz, az ábrák magyarázó feliratai (a halvány „mu” szövegek: típusnevek, jelmagyarázatok) elmaradnak. A feladatlap generátor kapcsolja. */
var FC_NOCAP = false;

function fcBuild(H, alt, draw) {
  var id = "fcah" + (++FC_N), el = [];
  var q = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var n1 = function (n) { return Math.round(n * 10) / 10; };

  function txt(x, y, s, cls, anchor) {
    if (FC_NOCAP && /(^|\s)mu(\s|$)/.test(cls || "") && !/^[−-]?\d+$/.test(String(s).trim())) return "";
    var L = String(s).split("\n"), n = L.length;
    var out = '<text x="' + x + '" y="' + y + '" class="' + (cls || "ft") + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + ">";
    for (var i = 0; i < n; i++) {
      out += '<tspan x="' + x + '" dy="' + n1(i === 0 ? -(n - 1) * 0.55 + 0.35 : 1.1) + 'em">' + q(L[i]) + "</tspan>";
    }
    return out + "</text>";
  }
  function anch(x, y, w, h, k) {
    k = k || 0;
    return { t: [x, y - h / 2], b: [x, y + h / 2], l: [x - w / 2 + k / 2, y], r: [x + w / 2 - k / 2, y] };
  }

  var f = {
    /* kezdés / befejezés */
    term: function (x, y, s, w) {
      w = w || 110;
      el.push('<rect class="sh tm" x="' + (x - w / 2) + '" y="' + (y - 17) + '" width="' + w + '" height="34" rx="17"/>' + txt(x, y, s, "ft tw"));
      return anch(x, y, w, 34);
    },
    /* tevékenység */
    proc: function (x, y, s, w, h) {
      w = w || 190; h = h || 36;
      el.push('<rect class="sh" x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="4"/>' + txt(x, y, s));
      return anch(x, y, w, h);
    },
    /* adatbevitel, kiírás (paralelogramma) */
    io: function (x, y, s, w, h) {
      w = w || 180; h = h || 36;
      var k = 12, a = x - w / 2, b = x + w / 2, t = y - h / 2, d = y + h / 2;
      el.push('<polygon class="sh io" points="' + [a + k, t, b, t, b - k, d, a, d].join(",") + '"/>' + txt(x, y, s));
      return anch(x, y, w, h, k);
    },
    /* elágazás (rombusz) */
    dec: function (x, y, s, w, h) {
      w = w || 190; h = h || 72;
      el.push('<polygon class="sh dc" points="' + [x, y - h / 2, x + w / 2, y, x, y + h / 2, x - w / 2, y].join(",") + '"/>' + txt(x, y, s, "ft dt"));
      return anch(x, y, w, h);
    },
    /* nyíl (pontsor); head === false esetén nincs nyílhegy */
    arr: function (pts, head) {
      var d = "M" + pts.map(function (p) { return p[0] + " " + p[1]; }).join(" L");
      el.push('<path class="ar" d="' + d + '"' + (head === false ? "" : ' marker-end="url(#' + id + ')"') + "/>");
    },
    /* igen / nem felirat */
    lab: function (x, y, s) { el.push(txt(x, y, s, "ft lb", "middle")); },
    /* magyarázó szöveg */
    text: function (x, y, s) { el.push(txt(x, y, s, "ft st", "start")); },
    /* igen / nem felirat függőleges nyíl mellett (a nyíltól jobbra) */
    labv: function (x, y, s) { el.push(txt(x - 6, y, s, "ft lb st", "start")); },
    /* cella / doboz (cls: hl, hl2, hl3 = kiemelés; tcls: mn = kódbetű, mu = halvány) */
    box: function (x, y, w, h, s, cls, tcls) {
      el.push('<rect class="sh cl ' + (cls || "") + '" x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="4"/>' + (s === "" ? "" : txt(x, y, s, "ft " + (tcls || ""))));
      return anch(x, y, w, h);
    },
    /* kör, benne szöveggel */
    circ: function (x, y, r, s, cls) {
      el.push('<circle class="sh cl ' + (cls || "") + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' + (s === "" || s == null ? "" : txt(x, y, s, "ft sm")));
    },
    /* szabad szöveg, középre igazítva (cls: sm, mu, bd, mn) */
    t: function (x, y, s, cls) { el.push(txt(x, y, s, "ft " + (cls || ""))); },
    /* balra igazított szöveg (cls: sm, mu, bd, mn) */
    tl: function (x, y, s, cls) { el.push(txt(x, y, s, "ft st " + (cls || ""), "start")); },
    /* nyers SVG */
    raw: function (s) { el.push(s); },
    /* vonal nyílhegy nélkül */
    ln: function (x1, y1, x2, y2, cls) { el.push('<line class="ar ' + (cls || "") + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'); }
  };

  draw(f);
  return '<svg class="fcsvg" viewBox="0 0 360 ' + H + '" role="img" aria-label="' + (FC_NOCAP ? "Ábra" : q(alt)) + '">' +
    '<defs><marker id="' + id + '" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 z" class="ahd"/></marker></defs>' +
    el.join("") + "</svg>";
}

/* ---- közös szerkezetek ---- */

/* START → Be → elágazás → két kimenet → STOP */
function fcIfElse(inT, cond, yesT, noT, alt) {
  return fcBuild(362, alt, function (f) {
    var s = f.term(180, 24, "START");
    var a = f.io(180, 84, inT, 200);
    var d = f.dec(180, 170, cond, 190, 74);
    var y = f.io(292, 250, yesT, 116);
    var n = f.io(68, 250, noT, 116);
    var e = f.term(180, 336, "STOP");
    f.arr([s.b, a.t]); f.arr([a.b, d.t]);
    f.arr([d.r, [292, 170], y.t]); f.arr([d.l, [68, 170], n.t]);
    f.lab(281, 160, "igen"); f.lab(79, 160, "nem");
    f.arr([y.b, [292, 300], [180, 300]], false);
    f.arr([n.b, [68, 300], [180, 300]], false);
    f.arr([[180, 300], e.t]);
  });
}

/* ciklus egy listán: kezdőérték, ciklus, (feltétel), kiírás */
function fcListLoop(init, step, cond, act, out, alt) {
  var H = cond ? 484 : 372;
  return fcBuild(H, alt, function (f) {
    var s = f.term(150, 24, "START");
    var p1 = f.proc(150, 80, init, 200);
    var d1 = f.dec(150, 162, "Van még elem?", 190, 72);
    var p2 = f.proc(150, 246, step, 190);
    var o = f.io(306, 238, out, 96, out.indexOf("\n") >= 0 ? 44 : 36);
    var e = f.term(306, 306, "STOP", 90);
    f.arr([s.b, p1.t]); f.arr([p1.b, d1.t]);
    f.arr([d1.b, p2.t]); f.labv(163, 214, "igen");
    f.arr([d1.r, [306, 162], o.t]); f.lab(268, 152, "nem");
    f.arr([o.b, e.t]);
    if (cond) {
      var d2 = f.dec(150, 334, cond, 190, 80);
      var p3 = f.proc(150, 432, act, 200);
      f.arr([p2.b, d2.t]);
      f.arr([d2.b, p3.t]); f.labv(163, 394, "igen");
      f.arr([p3.l, [14, 432], [14, 162], d1.l]);
      f.arr([d2.l, [14, 334]], false); f.lab(35, 324, "nem");
    } else {
      var p3b = f.proc(150, 302, act, 190);
      f.arr([p2.b, p3b.t]);
      f.arr([p3b.l, [14, 302], [14, 162], d1.l]);
    }
  });
}

/* while + index: eldöntés, keresés, kiválasztás */
function fcWhileIndex(mode, alt) {
  var withEnd = mode !== "kivalasztas";
  return fcBuild(withEnd ? 492 : 372, alt, function (f) {
    var s = f.term(130, 24, "START");
    var p1 = f.proc(130, 84, "index = 0", 170);
    var d1 = f.dec(130, 172, withEnd ? "index < len(l) és\nnem megfelelő elem?" : "nem megfelelő\nelem?", 204, 84);
    var p2 = f.proc(316, 172, "index =\nindex + 1", 80, 44);
    f.arr([s.b, p1.t]); f.arr([p1.b, d1.t]);
    f.arr([d1.r, p2.l]); f.lab(254, 161, "igen");
    f.arr([p2.t, [316, 120], [130, 120]]);
    if (withEnd) {
      var d2 = f.dec(130, 296, "index < len(l) ?", 190, 70);
      var yes = f.proc(316, 296, mode === "eldontes" ? "Ki: van\nilyen elem" : "Ki: index", 80, 44);
      var no = f.proc(130, 396, "Ki: nincs\nilyen elem", 140, 44);
      var e = f.term(130, 462, "STOP");
      f.arr([d1.b, d2.t]); f.labv(144, 236, "nem");
      f.arr([d2.r, yes.l]); f.lab(252, 286, "igen");
      f.arr([d2.b, no.t]); f.labv(144, 348, "nem");
      f.arr([no.b, e.t]);
      f.arr([yes.b, [316, 429], [130, 429]], false);
    } else {
      var o = f.io(130, 282, "Ki: index", 150);
      var e2 = f.term(130, 340, "STOP");
      f.arr([d1.b, o.t]); f.labv(144, 236, "nem");
      f.arr([o.b, e2.t]);
    }
  });
}

/* ---- az ábrák ---- */
var FLOWCHARTS = {};

FLOWCHARTS.jelek = function () {
  return fcBuild(304, "A folyamatábra jelei: kezdés és befejezés, adatbevitel és kiírás, tevékenység, elágazás, nyíl", function (f) {
    f.term(70, 32, "START", 110); f.text(150, 32, "Kezdés és befejezés");
    f.io(70, 92, "Be / Ki", 110, 38); f.text(150, 92, "Adatbevitel, kiírás");
    f.proc(70, 152, "tevékenység", 110, 38); f.text(150, 152, "Tevékenység, számolás");
    f.dec(70, 212, "feltétel?", 110, 54); f.text(150, 212, "Elágazás: igen / nem");
    f.arr([[40, 272], [100, 272]]); f.text(150, 272, "A lépések sorrendje");
  });
};

FLOWCHARTS.nagyobb = function () {
  return fcIfElse("Be: a, b", "a > b ?", "Ki: a", "Ki: b", "Folyamatábra: két szám közül a nagyobbat írja ki");
};

FLOWCHARTS.paros = function () {
  return fcIfElse("Be: szam", "szam % 2 == 0 ?", "Ki: páros", "Ki: páratlan", "Folyamatábra: páros vagy páratlan számot ír ki");
};

FLOWCHARTS.tea = function () {
  return fcBuild(470, "Folyamatábra: teafőzés, a víz forrásáig várakozó ciklussal", function (f) {
    var s = f.term(140, 24, "START");
    var p1 = f.proc(140, 84, "Víz a vízforralóba,\nbekapcsoljuk", 200, 44);
    var d = f.dec(140, 170, "Forr a víz?", 170, 70);
    var w = f.proc(306, 170, "Várunk\n10 másodpercet", 104, 44);
    var p3 = f.proc(140, 252, "Filtert a bögrébe,\nfelöntjük", 200, 44);
    var p4 = f.proc(140, 318, "Várunk 3 percet", 200, 40);
    var p5 = f.proc(140, 380, "Kivesszük a filtert", 200, 40);
    var e = f.term(140, 442, "STOP");
    f.arr([s.b, p1.t]); f.arr([p1.b, d.t]);
    f.arr([d.b, p3.t]); f.labv(152, 217, "igen");
    f.arr([d.r, w.l]); f.lab(238, 158, "nem");
    f.arr([w.t, [306, 116], [140, 116]]);
    f.arr([p3.b, p4.t]); f.arr([p4.b, p5.t]); f.arr([p5.b, e.t]);
  });
};

FLOWCHARTS.jegy = function () {
  return fcBuild(566, "Folyamatábra: a pontszámból jegyet számol többágú elágazással", function (f) {
    var s = f.term(130, 24, "START");
    var a = f.io(130, 80, "Be: pont", 160);
    var d1 = f.dec(130, 160, "pont >= 90 ?", 190, 66);
    var d2 = f.dec(130, 250, "pont >= 75 ?", 190, 66);
    var d3 = f.dec(130, 340, "pont >= 60 ?", 190, 66);
    var j5 = f.proc(300, 160, "jegy = 5", 90, 34);
    var j4 = f.proc(300, 250, "jegy = 4", 90, 34);
    var j3 = f.proc(300, 340, "jegy = 3", 90, 34);
    var j2 = f.proc(130, 420, "jegy = 2", 110, 34);
    var o = f.io(130, 486, "Ki: jegy", 140);
    var e = f.term(130, 540, "STOP");
    f.arr([s.b, a.t]); f.arr([a.b, d1.t]);
    f.arr([d1.b, d2.t]); f.labv(144, 206, "nem");
    f.arr([d2.b, d3.t]); f.labv(144, 296, "nem");
    f.arr([d3.b, j2.t]); f.labv(144, 389, "nem");
    f.arr([d1.r, j5.l]); f.lab(238, 150, "igen");
    f.arr([d2.r, j4.l]); f.lab(238, 240, "igen");
    f.arr([d3.r, j3.l]); f.lab(238, 330, "igen");
    f.arr([j2.b, o.t]);
    f.arr([[345, 160], [352, 160]], false);
    f.arr([[345, 250], [352, 250]], false);
    f.arr([[345, 340], [352, 340]], false);
    f.arr([[352, 160], [352, 486], o.r]);
    f.arr([o.b, e.t]);
  });
};

FLOWCHARTS.for_osszeg = function () {
  return fcBuild(430, "Folyamatábra: az 1-től n-ig terjedő számok összege számlálós ciklussal", function (f) {
    var s = f.term(150, 24, "START");
    var a = f.io(150, 80, "Be: n", 160);
    var p1 = f.proc(150, 134, "osszeg = 0", 170);
    var p2 = f.proc(150, 184, "i = 1", 170);
    var d = f.dec(150, 262, "i <= n ?", 180, 70);
    var p3 = f.proc(150, 346, "osszeg = osszeg + i", 180);
    var p4 = f.proc(150, 398, "i = i + 1", 170);
    var o = f.io(302, 336, "Ki: osszeg", 100);
    var e = f.term(302, 396, "STOP", 90);
    f.arr([s.b, a.t]); f.arr([a.b, p1.t]); f.arr([p1.b, p2.t]); f.arr([p2.b, d.t]);
    f.arr([d.b, p3.t]); f.labv(163, 314, "igen");
    f.arr([p3.b, p4.t]);
    f.arr([p4.l, [16, 398], [16, 262], d.l]);
    f.arr([d.r, [302, 262], o.t]); f.lab(262, 252, "nem");
    f.arr([o.b, e.t]);
  });
};

FLOWCHARTS.while_hiba = function () {
  return fcBuild(360, "Folyamatábra: addig kér új számot, amíg pozitívat nem kap", function (f) {
    var s = f.term(150, 24, "START");
    var a = f.io(150, 84, "Be: szam", 200);
    var d = f.dec(150, 176, "szam <= 0 ?", 170, 76);
    var e1 = f.proc(315, 176, "Ki:\nHibás adat!", 90, 44);
    var ok = f.proc(150, 276, "Ki: Rendben!", 150);
    var e = f.term(150, 336, "STOP");
    f.arr([s.b, a.t]); f.arr([a.b, d.t]);
    f.arr([d.r, e1.l]); f.lab(252, 166, "igen");
    f.arr([e1.t, [315, 84], a.r]);
    f.arr([d.b, ok.t]); f.labv(164, 232, "nem");
    f.arr([ok.b, e.t]);
  });
};

FLOWCHARTS.osszegzes = function () {
  return fcListLoop("osszeg = 0", "elem = következő elem", null, "osszeg = osszeg + elem", "Ki: osszeg", "Folyamatábra: az összegzés tétele");
};

FLOWCHARTS.megszamlalas = function () {
  return fcListLoop("db = 0", "elem = következő elem", "elem megfelel\na feltételnek?", "db = db + 1", "Ki: db", "Folyamatábra: a megszámlálás tétele");
};

FLOWCHARTS.maximum = function () {
  return fcListLoop("legnagyobb = l[0]", "elem = következő elem", "elem >\nlegnagyobb ?", "legnagyobb = elem", "Ki:\nlegnagyobb", "Folyamatábra: a maximum kiválasztása");
};

FLOWCHARTS.eldontes = function () { return fcWhileIndex("eldontes", "Folyamatábra: az eldöntés tétele while ciklussal"); };
FLOWCHARTS.kereses = function () { return fcWhileIndex("kereses", "Folyamatábra: a keresés tétele while ciklussal"); };
FLOWCHARTS.kivalasztas = function () { return fcWhileIndex("kivalasztas", "Folyamatábra: a kiválasztás tétele while ciklussal"); };

FLOWCHARTS.valaszto = function () {
  return fcBuild(630, "Döntési folyamatábra: melyik programozási tételt válaszd a feladat kérdése alapján", function (f) {
    var s = f.term(105, 24, "Feladat");
    var qs = ["Az elemek összegét\nkérik?", "Hány elem felel meg\negy feltételnek?", "A legnagyobb vagy\nlegkisebb elem kell?", "Csak azt kérik,\nvan-e ilyen elem?", "Biztosan van\nilyen elem?"];
    var rs = ["összegzés", "megszámlálás", "szélsőérték", "eldöntés", "kiválasztás"];
    var d = [], r = [];
    for (var i = 0; i < 5; i++) {
      var y = 104 + i * 100;
      d.push(f.dec(105, y, qs[i], 190, 70));
      r.push(f.proc(300, y, rs[i], 104, 34));
    }
    var k = f.proc(105, 604, "keresés", 104, 34);
    f.arr([s.b, d[0].t]);
    for (i = 0; i < 5; i++) {
      f.arr([d[i].r, r[i].l]); f.lab(224, d[i].r[1] - 9, "igen");
      if (i < 4) { f.arr([d[i].b, d[i + 1].t]); f.labv(120, d[i].b[1] + 15, "nem"); }
    }
    f.arr([d[4].b, k.t]); f.labv(120, d[4].b[1] + 14, "nem");
  });
};

FLOWCHARTS.exam = function () {
  return fcBuild(580, "Folyamatábra: egy érettségi programozási feladat megoldásának lépései", function (f) {
    var s = f.term(140, 24, "START");
    var p1 = f.proc(140, 80, "Feladat elolvasása", 200);
    var p2 = f.proc(140, 134, "Adatok tárolása\n(változók, listák)", 200, 44);
    var d1 = f.dec(140, 226, "Van még\nrészfeladat?", 170, 76);
    var fin = f.proc(310, 226, "Végső\nellenőrzés\na mintával", 100, 52);
    var e = f.term(310, 300, "STOP", 90);
    var p3 = f.proc(140, 314, "Tétel kiválasztása", 200);
    var p4 = f.proc(140, 368, "Kód megírása", 200);
    var p5 = f.proc(140, 422, "Kipróbálás", 200);
    var d2 = f.dec(140, 506, "Jó a kimenet?", 170, 70);
    var bad = f.proc(312, 506, "Hibakeresés,\njavítás", 90, 44);
    f.arr([s.b, p1.t]); f.arr([p1.b, p2.t]); f.arr([p2.b, d1.t]);
    f.arr([d1.r, fin.l]); f.lab(237, 215, "nem");
    f.arr([fin.b, e.t]);
    f.arr([d1.b, p3.t]); f.labv(153, 282, "igen");
    f.arr([p3.b, p4.t]); f.arr([p4.b, p5.t]); f.arr([p5.b, d2.t]);
    f.arr([d2.l, [14, 506], [14, 226], d1.l]); f.lab(30, 497, "igen");
    f.arr([d2.r, bad.l]); f.lab(240, 495, "nem");
    f.arr([bad.t, [312, 422], p5.r]);
  });
};

/* ---- szemléltető ábrák (nem folyamatábrák) ---- */

/* cellák: index felül, negatív index alul */
function fcCells(vals, alt, legend) {
  var n = vals.length, w = Math.min(54, Math.floor(300 / n)), x0 = 180 - n * w / 2;
  return fcBuild(legend ? 114 : 96, alt, function (f) {
    for (var i = 0; i < n; i++) {
      var x = x0 + i * w + w / 2;
      f.box(x, 50, w - 4, 38, String(vals[i]), "", "mn");
      f.t(x, 18, String(i), "sm bd");
      f.t(x, 84, String(i - n), "sm mu");
    }
    if (legend) f.t(180, 106, legend, "sm mu");
  });
}
FLOWCHARTS.szo_index = function () { return fcCells(["P", "y", "t", "h", "o", "n"], "A Python szó betűi: felül az index 0-tól 5-ig, alul a negatív index −6-tól −1-ig", "felül: index · alul: negatív index"); };
FLOWCHARTS.lista_index = function () { return fcCells([5, 8, 3, 6, 9], "Egy ötelemű lista elemei, felül az index 0-tól 4-ig, alul a negatív index −5-től −1-ig", "felül: index · alul: negatív index"); };

FLOWCHARTS.valtozo = function () {
  var D = [["kor", "16", "int"], ["nev", "\"Anna\"", "str"], ["ar", "2.5", "float"], ["kesz", "True", "bool"]];
  return fcBuild(112, "Változók dobozként: név, érték és típus", function (f) {
    D.forEach(function (d, i) {
      var x = 50 + i * 86;
      f.t(x, 18, d[0], "bd mn");
      f.box(x, 56, 74, 40, d[1], "hl", "mn");
      f.t(x, 94, d[2], "sm mu");
    });
  });
};

FLOWCHARTS.ertekadas = function () {
  return fcBuild(110, "Az x = x + 5 értékadás: az x értéke 10-ről 15-re változik", function (f) {
    f.t(52, 20, "előtte", "sm mu"); f.t(308, 20, "utána", "sm mu");
    var a = f.box(52, 62, 76, 44, "10", "", "mn");
    f.t(52, 96, "x", "bd mn");
    var b = f.box(308, 62, 76, 44, "15", "hl2", "mn");
    f.t(308, 96, "x", "bd mn");
    f.arr([[96, 62], [262, 62]]);
    f.t(180, 48, "x = x + 5", "bd mn");
  });
};

FLOWCHARTS.maradek = function () {
  return fcBuild(152, "A 17 felosztása 5-ös csoportokra: 3 teljes csoport és 2 maradék", function (f) {
    for (var r = 0; r < 4; r++) {
      var n = r < 3 ? 5 : 2;
      for (var c = 0; c < n; c++) f.box(30 + c * 26, 20 + r * 30, 22, 22, "", r === 3 ? "hl3" : (r % 2 ? "hl2" : "hl"));
      f.text(172, 20 + r * 30, r < 3 ? (r + 1) + ". csoport: 5 db" : "ennyi marad: 2 db");
    }
    f.t(100, 142, "17 // 5 = 3", "bd mn"); f.t(262, 142, "17 % 5 = 2", "bd mn");
  });
};

FLOWCHARTS.range = function () {
  var X = function (u) { return 24 + u * 28; };
  return fcBuild(146, "A range(2, 10, 3) számegyenesen: 2, 5 és 8 kerül bele, a 10 már nem", function (f) {
    f.arr([[10, 74], [350, 74]]);
    for (var u = 0; u <= 11; u++) { f.ln(X(u), 69, X(u), 79); f.t(X(u), 96, String(u), "sm"); }
    [2, 5, 8].forEach(function (u) { f.circ(X(u), 74, 9, "", "hl"); });
    f.circ(X(10), 74, 9, "", "hl3");
    f.arr([[X(2), 58], [X(2), 46], [X(5), 46], [X(5), 58]]);
    f.arr([[X(5), 58], [X(5), 46], [X(8), 46], [X(8), 58]]);
    f.t((X(2) + X(5)) / 2, 36, "+3", "bd"); f.t((X(5) + X(8)) / 2, 36, "+3", "bd");
    f.t(X(2), 118, "start = 2", "sm bd"); f.t(X(10), 118, "stop = 10", "sm bd");
    f.t(X(10), 134, "már nem része", "sm mu");
  });
};

FLOWCHARTS.egymasba = function () {
  return fcBuild(204, "Egymásba ágyazott ciklus: a külső ciklus 3 sora, a belső ciklus 4 oszlopa és a végrehajtás sorrendje", function (f) {
    for (var j = 0; j < 4; j++) f.t(112 + j * 58, 14, "j = " + j, "sm bd");
    for (var i = 0; i < 3; i++) {
      f.text(8, 54 + i * 52, "i = " + i);
      for (j = 0; j < 4; j++) f.circ(112 + j * 58, 54 + i * 52, 19, String(i * 4 + j + 1), i % 2 ? "hl2" : "hl");
    }
    f.t(180, 192, "a számok a végrehajtás sorrendjét mutatják", "sm mu");
  });
};

FLOWCHARTS.bejaras = function () {
  var v = [4, 9, 2, 7];
  return fcBuild(222, "A lista bejárása: minden körben az x a következő elem értékét veszi fel", function (f) {
    for (var r = 0; r < 4; r++) {
      var y = 26 + r * 50;
      for (var c = 0; c < 4; c++) f.box(40 + c * 50, y, 44, 34, String(v[c]), r === c ? "hl" : "", "mn");
      f.text(236, y, (r + 1) + ". kör: x = " + v[r]);
    }
  });
};

FLOWCHARTS.index_sorszam = function () {
  var v = [4, 7, -2, 3];
  return fcBuild(176, "Ugyanaz az elem három szemmel: értéke −2, indexe 2, sorszáma 3", function (f) {
    var rows = [["érték", 34, 0], ["index", 90, 1], ["sorszám", 146, 2]];
    rows.forEach(function (r) {
      f.text(6, r[1], r[0]);
      for (var c = 0; c < 4; c++) f.box(120 + c * 62, r[1], 56, 38, String(r[2] === 0 ? v[c] : r[2] === 1 ? c : c + 1), c === 2 ? "hl" : "", "mn");
    });
  });
};

FLOWCHARTS.szelet = function () {
  return fcBuild(134, "A szo[1:4] szelet a Python szó 1. és 4. határa között: yth", function (f) {
    var w = 46, x0 = 42, ch = "Python";
    for (var i = 0; i < 6; i++) f.box(x0 + i * w + w / 2, 36, w - 4, 38, ch[i], i >= 1 && i < 4 ? "hl" : "", "mn");
    for (i = 0; i <= 6; i++) f.t(x0 + i * w, 70, String(i), "sm bd");
    f.arr([[x0 + w, 86], [x0 + w, 94], [x0 + 4 * w, 94], [x0 + 4 * w, 86]], false);
    f.t(x0 + 2.5 * w, 112, "szo[1:4] = \"yth\"", "bd mn");
  });
};

FLOWCHARTS.maximum_nyom = function () {
  var v = [4, 9, 2, 7, 12, 5], mx = [], m = -1, i;
  for (i = 0; i < v.length; i++) { if (v[i] > m) m = v[i]; mx.push(m); }
  return fcBuild(214, "Maximumkiválasztás: az oszlopok magassága az elem értéke, a kiemelt oszlopok új legnagyobb elemet jelentenek", function (f) {
    for (i = 0; i < v.length; i++) {
      var x = 40 + i * 56, h = v[i] * 9;
      f.box(x, 134 - h / 2, 40, h, "", v[i] === mx[i] && (i === 0 || v[i] > mx[i - 1]) ? "hl" : "");
      f.t(x, 134 - h - 9, String(v[i]), "bd mn");
      f.box(x, 176, 40, 26, String(mx[i]), "", "mn");
    }
    f.t(180, 150, "eddigi legnagyobb", "sm mu");
    f.t(180, 204, "a kiemelt oszlopoknál cserélődik a legnagyobb", "sm mu");
  });
};


/* ---- további szemléltető ábrák ---- */

/* négyelemes sorok (rendezés lépései): rows = [{l: címke, v: [értékek], c: [osztályok], n: megjegyzés}] */
function fcRows(alt, rows, caption) {
  var H = 26 + (rows.length - 1) * 46 + 24 + (caption ? 24 : 0);
  return fcBuild(H, alt, function (f) {
    rows.forEach(function (r, i) {
      var y = 26 + i * 46;
      f.tl(6, y, r.l, "sm bd");
      for (var k = 0; k < r.v.length; k++) f.box(118 + k * 50, y, 44, 34, String(r.v[k]), r.c[k] || "", "mn");
      if (r.n) f.tl(296, y, r.n, "sm mu");
    });
    if (caption) f.t(180, H - 10, caption, "sm mu");
  });
}

FLOWCHARTS.py_futas = function () {
  return fcBuild(152, "A program futása: a program.py fájlt a Python értelmező sorról sorra végrehajtja, az eredmény a kimenet, hiba esetén hibaüzenet", function (f) {
    f.t(52, 22, "te írod", "sm mu"); f.t(180, 20, "sorról sorra\nvégrehajtja", "sm mu"); f.t(308, 22, "képernyő", "sm mu");
    f.box(50, 66, 92, 44, "program.py", "", "sm mn");
    f.box(180, 66, 100, 44, "Python\nértelmező", "hl");
    f.box(308, 66, 84, 44, "kimenet", "hl2");
    f.arr([[96, 66], [128, 66]]); f.arr([[230, 66], [264, 66]]);
    f.arr([[180, 88], [180, 114]]);
    f.box(180, 130, 170, 26, "hiba: hibaüzenet", "hl3", "sm");
  });
};

FLOWCHARTS.adatfolyam = function () {
  return fcBuild(112, "Szám beolvasása: a billentyűzeten beírt 12 az input() után szöveg, az int() után egész szám", function (f) {
    var X = [30, 102, 174, 246, 318];
    f.t(X[0], 20, "beírod", "sm bd"); f.t(X[2], 20, "str", "sm bd"); f.t(X[4], 20, "int", "sm bd");
    f.box(X[0], 52, 54, 36, "12", "", "mn");
    f.box(X[1], 52, 54, 36, "input()", "hl", "sm mn");
    f.box(X[2], 52, 54, 36, "\"12\"", "", "mn");
    f.box(X[3], 52, 54, 36, "int()", "hl", "sm mn");
    f.box(X[4], 52, 54, 36, "12", "hl2", "mn");
    for (var i = 0; i < 4; i++) f.arr([[X[i] + 28, 52], [X[i + 1] - 28, 52]]);
    f.t(X[0], 86, "billentyűzet", "sm mu"); f.t(X[2], 86, "szöveg", "sm mu"); f.t(X[4], 86, "egész szám", "sm mu");
  });
};

FLOWCHARTS.randint = function () {
  return fcBuild(182, "A randint(1, 6) a határokat is tartalmazza, a range(1, 6) viszont a 6-ot már nem", function (f) {
    f.t(180, 14, "randint(1, 6)", "bd mn");
    f.t(180, 102, "range(1, 6)", "bd mn");
    for (var i = 0; i < 6; i++) {
      f.circ(40 + i * 56, 46, 17, String(i + 1), "hl");
      f.circ(40 + i * 56, 134, 17, String(i + 1), i < 5 ? "hl" : "hl3");
    }
    f.t(180, 76, "mindkét határ benne van", "sm mu");
    f.t(180, 166, "a felső határ (6) már nem tartozik bele", "sm mu");
  });
};

FLOWCHARTS.traceback = function () {
  return fcBuild(212, "Egy hibaüzenet részei: 1. hol történt, 2. melyik sor okozta, 3. a hiba fajtája és magyarázata", function (f) {
    f.box(180, 62, 340, 92, "", "");
    f.tl(22, 34, "Traceback (most recent call last):", "sm mn mu");
    f.tl(44, 54, "File \"program.py\", line 2", "sm mn");
    f.tl(62, 74, "szam = int(input())", "sm mn");
    f.tl(44, 94, "ValueError: invalid literal for int()...", "sm mn");
    f.circ(26, 54, 9, "1", "hl"); f.circ(26, 74, 9, "2", "hl"); f.circ(26, 94, 9, "3", "hl");
    var L = ["hol történt: melyik fájlban, melyik sorban", "a hibát okozó sor", "a hiba fajtája és magyarázata"];
    for (var i = 0; i < 3; i++) { f.circ(26, 142 + i * 26, 9, String(i + 1), "hl"); f.tl(44, 142 + i * 26, L[i], ""); }
  });
};

FLOWCHARTS.lista_egyben = function () {
  var J = [4, 5, 3, 5, 4], i;
  return fcBuild(206, "Öt külön változó helyett egyetlen lista: egy név, öt egymás melletti hely", function (f) {
    f.t(180, 14, "külön változók", "bd");
    for (i = 0; i < 5; i++) {
      f.t(36 + i * 72, 36, "j" + (i + 1), "sm mn mu");
      f.box(36 + i * 72, 62, 54, 34, String(J[i]), "", "mn");
    }
    f.t(180, 94, "5 név, 5 külön doboz", "sm mu");
    f.t(180, 124, "egy lista", "bd");
    f.tl(6, 154, "jegyek", "sm bd mn");
    for (i = 0; i < 5; i++) f.box(84 + i * 48, 154, 48, 34, String(J[i]), "hl", "mn");
    f.t(180, 190, "1 név, 5 egymás melletti hely", "sm mu");
  });
};

FLOWCHARTS.parhuzamos = function () {
  var N = ["Anna", "Bence", "Cili", "Dani"], P = [12, 9, 15, 7];
  return fcBuild(146, "Két párhuzamos lista: az azonos indexű név és pont összetartozik", function (f) {
    f.tl(6, 48, "nevek", "sm bd mn"); f.tl(6, 100, "pontok", "sm bd mn");
    for (var i = 0; i < 4; i++) {
      var x = 118 + i * 62;
      f.t(x, 18, String(i), "sm bd");
      f.box(x, 48, 56, 34, N[i], i === 2 ? "hl" : "", "sm mn");
      f.box(x, 100, 56, 34, String(P[i]), i === 2 ? "hl" : "", "mn");
      f.ln(x, 65, x, 83, i === 2 ? "" : "mu");
    }
    f.t(180, 134, "az i. név és az i. pont összetartozik", "sm mu");
  });
};

FLOWCHARTS.lista_muveletek = function () {
  var rows = [["l", [4, 8, 15], []], ["append(16)", [4, 8, 15, 16], ["", "", "", "hl2"]], ["insert(1, 99)", [4, 99, 8, 15], ["", "hl2", "", ""]], ["pop()", [4, 8, 15], ["", "", "hl3"]]];
  return fcBuild(198, "Listaműveletek: az append a végére teszi, az insert a megadott helyre szúrja az elemet, a pop a legutolsót kiveszi", function (f) {
    rows.forEach(function (r, i) {
      var y = 28 + i * 48;
      f.tl(6, y, r[0], "sm bd mn");
      for (var k = 0; k < r[1].length; k++) f.box(150 + k * 50, y, 46, 34, String(r[1][k]), r[2][k] || "", "mn");
    });
    f.tl(278, 172, "kikerül", "sm mu");
  });
};

FLOWCHARTS.split_join = function () {
  return fcBuild(224, "A split a szöveget szavak listájává bontja, a join a lista elemeit egy szöveggé fűzi", function (f) {
    f.tl(6, 34, "szöveg", "sm mu"); f.tl(6, 112, "lista", "sm mu"); f.tl(6, 194, "szöveg", "sm mu");
    f.box(190, 34, 260, 36, "alma körte szilva", "", "mn");
    f.arr([[190, 52], [190, 94]]); f.labv(212, 73, "split()");
    var W = ["\"alma\"", "\"körte\"", "\"szilva\""];
    for (var i = 0; i < 3; i++) f.box(110 + i * 90, 112, 84, 34, W[i], "hl", "sm mn");
    f.arr([[190, 130], [190, 176]]); f.labv(212, 153, "\"-\".join(lista)");
    f.box(190, 194, 260, 36, "\"alma-körte-szilva\"", "hl2", "mn");
  });
};

FLOWCHARTS.tabla_index = function () {
  var V = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
  return fcBuild(208, "Kétdimenziós lista: a tabla[1][2] az 1. sor 2. oszlopának eleme, a 7", function (f) {
    for (var j = 0; j < 4; j++) f.t(100 + j * 56, 20, "j = " + j, "sm bd");
    for (var i = 0; i < 3; i++) {
      f.t(40, 56 + i * 40, "i = " + i, "sm bd");
      for (j = 0; j < 4; j++) f.box(100 + j * 56, 56 + i * 40, 52, 34, String(V[i][j]), i === 1 ? (j === 2 ? "hl" : "hl2") : "", "mn");
    }
    f.t(180, 168, "tabla[1][2]  →  7", "bd mn");
    f.t(180, 190, "előbb a sor, utána az oszlop indexe", "sm mu");
  });
};

FLOWCHARTS.tabla_ref = function () {
  return fcBuild(194, "Két módszer a 3 soros tábla létrehozására: a szorzás három hivatkozást ad ugyanarra a sorra, a listaértelmezés három külön sort", function (f) {
    f.t(86, 22, "rossz:\n[[0] * 3] * 3", "sm bd mn"); f.t(262, 22, "jó:\nlistaértelmezéssel", "sm bd");
    for (var i = 0; i < 3; i++) {
      var y = 72 + i * 38;
      f.box(26, y, 34, 26, "[" + i + "]", "", "sm mn");
      f.arr([[44, y], [92, 110]]);
      f.box(206, y, 34, 26, "[" + i + "]", "", "sm mn");
      f.box(306, y, 76, 28, "[0, 0, 0]", "hl2", "sm mn");
      f.arr([[224, y], [266, y]]);
    }
    f.box(130, 110, 76, 34, "[0, 0, 0]", "hl3", "sm mn");
    f.t(86, 174, "egyetlen közös sor", "sm mu"); f.t(262, 174, "három külön sor", "sm mu");
  });
};

FLOWCHARTS.szotar = function () {
  var K = ["\"Anna\"", "\"Bence\"", "\"Cili\""], V = [12, 9, 15];
  return fcBuild(208, "Szótár: a kulcs alapján találjuk meg az értéket, a tanulo[\"Cili\"] értéke 15", function (f) {
    f.t(96, 18, "kulcs", "bd"); f.t(262, 18, "érték", "bd");
    for (var i = 0; i < 3; i++) {
      var y = 50 + i * 40;
      f.box(96, y, 110, 30, K[i], i === 2 ? "hl" : "", "mn");
      f.arr([[154, y], [224, y]]);
      f.box(262, y, 70, 30, String(V[i]), i === 2 ? "hl" : "", "mn");
    }
    f.t(180, 174, "tanulo[\"Cili\"]  →  15", "bd mn");
    f.t(180, 194, "az indexet a kulcs helyettesíti", "sm mu");
  });
};

FLOWCHARTS.fajl_olvasas = function () {
  return fcBuild(292, "Egy CSV fájl egy sorának feldolgozása: a sorvég levágása, szétvágás pontosvesszőnél, számmá alakítás", function (f) {
    f.tl(8, 14, "verseny.csv", "sm bd mn");
    var L = ["nev;pont", "Anna;12", "Bence;9", "Cili;15"];
    for (var i = 0; i < 4; i++) f.box(66, 44 + i * 32, 116, 28, L[i], i === 1 ? "hl" : "", i === 0 ? "sm mn mu" : "sm mn");
    f.tl(8, 180, "a fejléc első sor,\nkülön olvassuk el", "sm mu");
    var lines = ["\"Anna;12\\n\"", "\"Anna;12\"", "[\"Anna\", \"12\"]", "12"];
    for (i = 0; i < 4; i++) f.box(262, 76 + i * 60, 170, 32, lines[i], i === 3 ? "hl2" : "hl", "sm mn");
    f.arr([[124, 76], [177, 76]]);
    var A = ["strip()", "split(\";\")", "int(m[1])"];
    for (i = 0; i < 3; i++) { f.arr([[262, 92 + i * 60], [262, 120 + i * 60]]); f.labv(282, 106 + i * 60, A[i]); }
  });
};

FLOWCHARTS.szetvalogatas = function () {
  var V = [3, 8, 5, 12, 7, 10], i;
  return fcBuild(178, "Szétválogatás: a számok egyszer végigjárva két listába kerülnek, a páros és a páratlan számok külön", function (f) {
    for (i = 0; i < 6; i++) f.box(60 + i * 48, 32, 42, 34, String(V[i]), V[i] % 2 ? "hl2" : "hl", "mn");
    f.arr([[160, 52], [96, 106]]); f.arr([[200, 52], [264, 106]]);
    [8, 12, 10].forEach(function (v, k) { f.box(44 + k * 46, 134, 42, 34, String(v), "hl", "mn"); });
    [3, 5, 7].forEach(function (v, k) { f.box(224 + k * 46, 134, 42, 34, String(v), "hl2", "mn"); });
    f.t(90, 164, "páros", "sm bd"); f.t(270, 164, "páratlan", "sm bd");
  });
};

FLOWCHARTS.venn = function () {
  return fcBuild(200, "Két halmaz: az A = {1, 2, 3, 4} és a B = {3, 4, 5, 6} metszete a 3 és 4, uniója az 1-től 6-ig minden szám", function (f) {
    f.raw('<circle class="sh cl hl" cx="140" cy="68" r="56" fill-opacity="0.55"/><circle class="sh cl hl2" cx="220" cy="68" r="56" fill-opacity="0.55"/>');
    f.t(108, 38, "A", "bd"); f.t(252, 38, "B", "bd");
    f.t(114, 68, "1  2", "bd mn"); f.t(180, 68, "3\n4", "bd mn"); f.t(246, 68, "5  6", "bd mn");
    f.t(180, 146, "metszet: 3, 4 (mindkettőben benne van)", "sm");
    f.t(180, 166, "unió: 1, 2, 3, 4, 5, 6 (bármelyikben)", "sm");
    f.t(180, 186, "különbség (A − B): 1, 2", "sm");
  });
};

FLOWCHARTS.osszefuttatas = function () {
  var A = [2, 5, 9], B = [3, 4, 10], C = [2, 3, 4, 5];
  return fcBuild(264, "Összefuttatás: két rendezett listából mindig a kisebbik aktuális elem kerül át az eredménybe", function (f) {
    var X = function (i) { return 84 + i * 48; }, i;
    f.tl(8, 36, "A", "bd mn"); f.tl(8, 124, "B", "bd mn"); f.tl(8, 212, "C", "bd mn");
    for (i = 0; i < 3; i++) {
      f.box(X(i), 36, 42, 34, String(A[i]), i === 2 ? "hl" : "", i === 2 ? "mn" : "mn mu");
      f.box(X(i), 124, 42, 34, String(B[i]), i === 2 ? "hl" : "", i === 2 ? "mn" : "mn mu");
    }
    f.arr([[X(2), 78], [X(2), 56]]); f.t(X(2), 90, "i", "bd mn");
    f.arr([[X(2), 166], [X(2), 144]]); f.t(X(2), 178, "j", "bd mn");
    for (i = 0; i < 6; i++) f.box(X(i), 212, 42, 34, i < 4 ? String(C[i]) : (i === 4 ? "9" : ""), i < 4 ? "hl2" : (i === 4 ? "hl3" : ""), "mn");
    f.t(180, 252, "9 < 10: a kisebbik kerül át (szaggatott: a következő)", "sm mu");
  });
};

FLOWCHARTS.rendezes_min = function () {
  return fcRows("Minimumkiválasztásos rendezés az 5, 3, 8, 1 számokon: minden körben a hátralévő legkisebb elem kerül előre", [
    { l: "kezdet", v: [5, 3, 8, 1], c: [] },
    { l: "1. kör", v: [1, 3, 8, 5], c: ["hl2", "", "", "hl"], n: "5 ↔ 1" },
    { l: "2. kör", v: [1, 3, 8, 5], c: ["hl2", "hl2", "", ""], n: "marad" },
    { l: "3. kör", v: [1, 3, 5, 8], c: ["hl2", "hl2", "hl2", "hl2"], n: "8 ↔ 5" }
  ], "zöld: már a végleges helyén áll");
};

FLOWCHARTS.buborek = function () {
  return fcRows("Buborékrendezés első menete az 5, 3, 8, 1 számokon: a szomszédos párokat összehasonlítjuk, a legnagyobb elem a végére kerül", [
    { l: "kezdet", v: [5, 3, 8, 1], c: [] },
    { l: "1. pár", v: [3, 5, 8, 1], c: ["hl", "hl", "", ""], n: "csere" },
    { l: "2. pár", v: [3, 5, 8, 1], c: ["", "hl", "hl", ""], n: "marad" },
    { l: "3. pár", v: [3, 5, 1, 8], c: ["", "", "hl", "hl2"], n: "csere" }
  ], "kék: éppen összehasonlított pár · zöld: a helyére került");
};

FLOWCHARTS.fuggveny = function () {
  return fcBuild(152, "A függvény bemenetet kap, abból eredményt számol: a negyzet(5) értéke 25", function (f) {
    f.t(44, 34, "bemenet", "sm mu"); f.t(180, 26, "függvény", "sm mu"); f.t(316, 34, "eredmény", "sm mu");
    f.box(44, 68, 62, 36, "5", "hl", "mn");
    f.box(180, 68, 134, 56, "negyzet(x)\nreturn x * x", "", "sm mn");
    f.box(316, 68, 62, 36, "25", "hl2", "mn");
    f.arr([[75, 68], [112, 68]]); f.arr([[248, 68], [284, 68]]);
    f.t(44, 98, "x = 5", "sm mn mu");
    f.t(180, 130, "print(negyzet(5))  →  25", "bd mn");
  });
};

FLOWCHARTS.teszt_esetek = function () {
  var rows = [["[3, 9, 2]", "9", "9", 1], ["[5]", "5", "5", 1], ["[-4, -1, -7]", "-1", "0", 0], ["[0]", "0", "0", 1]];
  return fcBuild(212, "Tesztesetek táblázata a maximum függvényhez: a negatív számokat tartalmazó eset hibát mutat", function (f) {
    f.t(66, 18, "bemenet", "sm bd"); f.t(156, 18, "várt", "sm bd"); f.t(222, 18, "kapott", "sm bd"); f.t(300, 18, "jó?", "sm bd");
    rows.forEach(function (r, i) {
      var y = 50 + i * 38, c = r[3] ? "" : "hl3";
      f.box(66, y, 116, 30, r[0], "", "sm mn");
      f.box(156, y, 56, 30, r[1], "", "mn");
      f.box(222, y, 56, 30, r[2], c, "mn");
      f.box(300, y, 60, 30, r[3] ? "OK" : "HIBA", r[3] ? "hl2" : "hl3", "sm bd");
    });
    f.t(180, 200, "a 3. eset leleplezi: a kezdőérték 0 volt", "sm mu");
  });
};

FLOWCHARTS.mondat_python = function () {
  var rows = [["Be: n", "n = int(input())"], ["S := 0", "s = 0"], ["Ciklus i := 1..n", "for i in range(1, n + 1):"], ["Ha i mod 2 = 0 akkor", "if i % 2 == 0:"], ["S := S + i", "s = s + i"], ["Ki: S", "print(s)"]];
  return fcBuild(252, "Mondatszerű leírás és a Python megfelelője soronként", function (f) {
    f.t(82, 16, "mondatszerű leírás", "sm bd"); f.t(266, 16, "Python", "sm bd");
    rows.forEach(function (r, i) {
      var y = 44 + i * 36;
      f.box(82, y, 150, 28, r[0], "", "sm mn");
      f.arr([[160, y], [173, y]]);
      f.box(266, y, 184, 28, r[1], "hl", "sm mn");
    });
  });
};

FLOWCHARTS.munkafolyamat = function () {
  var steps = ["1. Olvasd el az egész feladatot", "2. Olvasd be az adatokat", "3. Oldd meg részfeladatonként", "4. Írd ki a kért formában", "5. Próbáld ki kis adatsorral"];
  var N = ["", "rekordok\nlistája", "tételek,\nfüggvények", "szöveg,\nfájl", "szélső\nesetek"];
  return fcBuild(292, "A hosszabb gyakorlati feladat megoldásának menete öt lépésben", function (f) {
    steps.forEach(function (t, i) {
      var y = 30 + i * 58;
      f.box(130, y, 224, 36, t, i === 4 ? "hl2" : "hl", "");
      if (i) f.arr([[130, y - 40], [130, y - 18]]);
      if (N[i]) f.tl(260, y, N[i], "sm mu");
    });
  });
};

FLOWCHARTS.comprehension = function () {
  var x0 = 47, cw = 8.7;
  return fcBuild(188, "A listaértelmezés részei: kifejezés, forrás és az elhagyható szűrő; a [3, -1, 4] listából a pozitív elemek négyzete: [9, 16]", function (f) {
    var c1 = x0 + 1 * cw + 5 * cw / 2, c2 = x0 + 7 * cw + 14 * cw / 2, c3 = x0 + 22 * cw + 8 * cw / 2;
    f.box(c1, 40, 5 * cw + 2, 28, "x * x", "hl", "mn");
    f.box(c2, 40, 14 * cw + 2, 28, "for x in lista", "hl2", "mn");
    f.box(c3, 40, 8 * cw + 2, 28, "if x > 0", "", "mn");
    f.t(x0 - 4, 40, "[", "bd mn"); f.t(x0 + 31 * cw + 4, 40, "]", "bd mn");
    f.ln(c1, 56, 70, 78); f.ln(c2, 56, 172, 78); f.ln(c3, 56, 270, 78);
    f.t(70, 100, "kifejezés:\nmi kerül\naz új listába", "sm");
    f.t(172, 100, "forrás:\nmelyik listából,\nmilyen néven", "sm");
    f.t(270, 100, "szűrő:\nelhagyható", "sm");
    f.t(180, 152, "[3, -1, 4]  →  [9, 16]", "bd mn");
    f.t(180, 172, "csak a pozitív elemek négyzete", "sm mu");
  });
};


FLOWCHARTS.tuple_lista = function () {
  return fcBuild(188, "A lista elemét felül lehet írni, az n-esét nem: a t[0] = 9 TypeError hibát ad", function (f) {
    f.t(90, 16, "lista  [ ]", "bd mn"); f.t(270, 16, "n-es  ( )", "bd mn");
    f.box(60, 56, 56, 36, "3", "", "mn"); f.box(120, 56, 56, 36, "4", "", "mn");
    f.box(240, 56, 56, 36, "3", "", "mn"); f.box(300, 56, 56, 36, "4", "", "mn");
    f.arr([[90, 78], [90, 108]]); f.labv(108, 94, "l[0] = 9");
    f.arr([[270, 78], [270, 108]]); f.labv(288, 94, "t[0] = 9");
    f.box(60, 130, 56, 36, "9", "hl2", "mn"); f.box(120, 130, 56, 36, "4", "", "mn");
    f.box(270, 130, 124, 36, "TypeError", "hl3", "sm mn");
    f.t(90, 174, "módosítható", "sm mu"); f.t(270, 174, "nem módosítható", "sm mu");
  });
};

FLOWCHARTS.enumerate_par = function () {
  var N = ["Anna", "Bence", "Cili"];
  return fcBuild(176, "Az enumerate minden elemhez az indexét is megadja: (0, Anna), (1, Bence), (2, Cili)", function (f) {
    f.t(180, 14, "nevek", "sm mu");
    for (var i = 0; i < 3; i++) {
      var x = 66 + i * 114;
      f.box(x, 42, 96, 32, "\"" + N[i] + "\"", "", "sm mn");
      f.arr([[x, 60], [x, 90]]);
      f.box(x, 108, 104, 32, "(" + i + ", \"" + N[i] + "\")", "hl", "sm mn");
    }
    f.t(180, 152, "for i, nev in enumerate(nevek):", "bd mn sm");
    f.t(180, 170, "az i az index, a nev az elem", "sm mu");
  });
};

FLOWCHARTS.kicsomagolas = function () {
  var N = ["Anna", "Bence", "Csilla"], V = ["elso", "masodik", "harmadik"];
  return fcBuild(180, "A kicsomagolás a lista elemeit sorban külön változókba teszi: az első elem az elso, a második a masodik, a harmadik a harmadik változóba kerül", function (f) {
    f.t(180, 14, "nevek", "sm mu");
    for (var i = 0; i < 3; i++) {
      var x = 66 + i * 114;
      f.box(x, 42, 96, 32, "\"" + N[i] + "\"", "", "sm mn");
      f.arr([[x, 60], [x, 90]]);
      f.box(x, 108, 96, 32, V[i], "hl2", "sm mn");
    }
    f.t(180, 152, "elso, masodik, harmadik = nevek", "bd mn sm");
    f.t(180, 170, "minden elem a saját változójába kerül", "sm mu");
  });
};

FLOWCHARTS.break_continue = function () {
  var V = [4, 8, -3, 15, 7];
  return fcBuild(214, "A break a negatív elemnél leállítja a ciklust, a continue csak az adott elemet hagyja ki", function (f) {
    var x = function (i) { return 52 + i * 64; }, i;
    f.t(180, 16, "break", "bd mn");
    f.t(180, 108, "continue", "bd mn");
    var A = ["hl2", "hl2", "hl", "hl3", "hl3"], B = ["hl2", "hl2", "hl3", "hl2", "hl2"];
    for (i = 0; i < 5; i++) {
      f.box(x(i), 46, 52, 34, String(V[i]), A[i], "mn");
      f.box(x(i), 138, 52, 34, String(V[i]), B[i], "mn");
    }
    f.t(180, 78, "a ciklus itt véget ér", "sm mu");
    f.t(180, 170, "csak ez az elem marad ki, a ciklus megy tovább", "sm mu");
    f.t(180, 200, "zöld: feldolgozva · kék: itt lép ki · szaggatott: kimarad", "sm mu");
  });
};

FLOWCHARTS.for_else = function () {
  return fcBuild(180, "A for-else: ha a ciklus break miatt áll le, az else ág kimarad; ha végigér, az else lefut", function (f) {
    f.tl(8, 14, "1. van negatív elem", "sm bd"); f.tl(8, 98, "2. nincs negatív elem", "sm bd");
    var A = [4, 8, -3, 15], B = [4, 8, 15, 16], i;
    for (i = 0; i < 4; i++) {
      f.box(36 + i * 46, 46, 40, 34, String(A[i]), ["hl2", "hl2", "hl", "hl3"][i], "mn");
      f.box(36 + i * 46, 130, 40, 34, String(B[i]), "hl2", "mn");
    }
    f.tl(206, 46, "break: kilép,\nelse nem fut le", "sm bd");
    f.arr([[200, 130], [224, 130]]);
    f.box(254, 130, 58, 30, "else", "hl", "mn");
    f.tl(290, 130, "lefut", "sm bd");
  });
};

FLOWCHARTS.match_case = function () {
  return fcBuild(194, "A match az értéket sorban összeveti az ágakkal, az első egyező ág fut le: a 3-as jegy a case 2 | 3 ágra illik", function (f) {
    f.box(46, 88, 70, 44, "jegy\n= 3", "hl", "sm mn");
    var C = [["case 4 | 5:", "\"jó\"", ""], ["case 2 | 3:", "\"közepes\"", "hl"], ["case _:", "\"érvénytelen\"", ""]];
    C.forEach(function (c, i) {
      var y = 36 + i * 52;
      f.arr([[84, 88], [120, y]]);
      f.box(170, y, 100, 34, c[0], c[2], "sm mn");
      f.arr([[222, y], [254, y]]);
      f.box(308, y, 96, 40, c[1], c[2] === "hl" ? "hl2" : "", "sm mn");
    });
    f.t(180, 178, "az első egyező ág fut le, a többit kihagyja", "sm mu");
  });
};

FLOWCHARTS.shuffle_choice = function () {
  var X = function (i) { return 60 + i * 60; }, i, A = [1, 2, 3, 4, 5], B = [3, 5, 1, 4, 2];
  return fcBuild(214, "A shuffle megkeveri a lista sorrendjét, a choice véletlenszerűen kiválaszt belőle egy elemet", function (f) {
    for (i = 0; i < 5; i++) {
      f.box(X(i), 30, 48, 32, String(A[i]), "", "mn");
      f.box(X(i), 112, 48, 32, String(B[i]), i === 3 ? "hl" : "hl2", "mn");
    }
    f.arr([[180, 50], [180, 94]]); f.labv(198, 72, "random.shuffle(lista)");
    f.arr([[X(3), 132], [X(3), 164]]); f.lab(X(3) - 76, 148, "random.choice(lista)");
    f.box(X(3), 184, 48, 30, "4", "hl", "mn");
    f.tl(8, 184, "egy véletlen\nelem", "sm mu");
  });
};

FLOWCHARTS.halmaz_egyedi = function () {
  var V = [3, 1, 3, 2, 1], C = ["hl", "hl", "hl3", "hl", "hl3"];
  return fcBuild(178, "A set az ismétlődéseket eldobja: a [3, 1, 3, 2, 1] listából a {1, 2, 3} halmaz lesz", function (f) {
    for (var i = 0; i < 5; i++) f.box(60 + i * 60, 30, 48, 32, String(V[i]), C[i], "mn");
    f.arr([[180, 50], [180, 94]]); f.labv(198, 72, "set(lista)");
    f.box(180, 112, 130, 34, "{1, 2, 3}", "hl2", "mn");
    f.t(180, 152, "len(set(lista))  →  3", "bd mn sm");
    f.t(180, 170, "szaggatott: ismétlődés, kiesik", "sm mu");
  });
};

/* a kész <figure> HTML-je; minden hívás új SVG-t (új marker-azonosítót) készít */
function flowFig(key, cap) {
  if (!FLOWCHARTS[key]) return "";
  return '<figure class="fc">' + FLOWCHARTS[key]() + (cap ? "<figcaption>" + cap + "</figcaption>" : "") + "</figure>";
}
