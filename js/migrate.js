/* A mentett haladás átírása a tananyag átrendezései után (az app.js hívja betöltéskor, a tananyag adatai után).
 * A SNAP5 a tananyag elrendezése az 5. lépés idején: "évf-sorszám": [téma neve a fájlnévből, a feladatok jelzése (1: Programozz!, nem kötelező)]
 * (akkor minden feladat azonosítója a sorszáma + 1 volt). A régi lépések is ezt használják, nem a változó R-t. Ezt ne módosítsd, akkor sem, ha a tananyag változik. */
var SNAP5 = {"9-0":["problemamegoldas-algoritmusok","00000"],
  "9-1":["a-python-nyelv-alapjai","0000000010"],
  "9-2":["valtozok-es-tipusok","0000110000"],
  "9-3":["tipusatalakitas-karakterlancok","00001111000"],
  "9-4":["kiiratas-es-adatbekeres","0000111100"],
  "9-5":["matematikai-muveletek","0000011110000000"],
  "9-6":["veletlen-egesz-szamok","000011"],
  "9-7":["elagazasok-logikai-muveletek","000001111100000111"],
  "9-8":["tobbagu-elagazas-egymasba-agyazas","00000111110000111"],
  "9-9":["szamlalos-ciklus","00000111110000000111"],
  "9-10":["felteteles-ciklus","0000011111000000111"],
  "9-11":["ciklusok-egymasba-agyazasa","00001111100000111"],
  "9-12":["hibauzenetek-es-hibakereses","000000000111100001111"],
  "9-13":["osszetett-feladatok","00001111"],
  "10-0":["ismetles-temankent","000011"],
  "10-1":["osszetartozo-adatok-kezelese","0000110"],
  "10-2":["listak-listak-bejarasa","00000111110000"],
  "10-3":["lista-elemei-elemek-lekerese-indexszel","000011100000011"],
  "10-4":["bejaras-index-segitsegevel","00001111100"],
  "10-5":["programozasi-tetelek-mi-es-mire-jo","0000"],
  "10-6":["osszegzes-tetele","000000011111000111"],
  "10-7":["megszamlalas-tetele","0000001111100111"],
  "10-8":["eldontes-tetele-while","0000001111000"],
  "10-9":["kereses-tetele-while","000000111100"],
  "10-10":["kivalasztas-tetele-while","00000011"],
  "10-11":["tetelek-alkalmazasa-vegyesen","00000111"],
  "10-12":["tetelek-roviditese-pythonban","00000111100"],
  "11-0":["alapok-ismetlese","000001"],
  "11-1":["tetelek-ismetlese","000000111"],
  "11-2":["szelsoertek-kivalasztas-tetele","00000001111100000"],
  "11-3":["listakezelo-fuggvenyek","0000001111100"],
  "11-4":["szovegek-es-listak-kapcsolata","000000111110000"],
  "11-5":["szovegkezelo-fuggvenyek","00000011111100"],
  "11-6":["erettsegi-tipusu-feladatok","000000001111"],
  "12-0":["ketdimenzios-listak","00000000011111000111"],
  "12-1":["szotarak","0000000001111100111"],
  "12-2":["elemi-tetelek-tablakkal-osszegzes","00000001111"],
  "12-3":["eldontes-kereses-break-continue","011110000011111"],
  "12-4":["elemi-tetelek-szotarakkal","0000001111111"],
  "12-5":["fajlkezeles","000000011111111"],
  "12-6":["masolas-kivalogatas-szetvalogatas","0000000111111111"],
  "12-7":["metszet-unio-osszefuttatas","000000011111111000111"],
  "12-8":["rendezesi-algoritmusok","000000111111"],
  "12-9":["rendezes-pythonban","1111000111"],
  "12-10":["tetelek-es-rendezesek-gyakorlatban","0000000111111111"],
  "12-11":["fuggvenyek-es-eljarasok","000001111100111"],
  "12-12":["fuggvenyek-hasznalata","00011111"],
  "12-13":["teszteles-es-hibajavitas","000000011111111"],
  "12-14":["mondatszeru-leiras","000000011111111"],
  "12-15":["rovidites-1-kifejezesek-listak","000000111101"],
  "12-16":["rovidites-2-szotar-halmaz-fajl","0001111"],
  "12-17":["emelt-erettsegi-mintafeladat","0000111111110001"]};

/* Tananyag-átrendezések: a mentett haladás (State.done, State.t, State.w) kulcsait átírjuk, hogy a megoldott feladatok megoldottak maradjanak.
   State.mv a már elvégzett átírások száma. Ha újra átrendezed a tananyagot, adj hozzá új lépést (a régieket ne töröld).
   1. lépés: a 9. évfolyam 2. fejezetéből kivált a „Hibaüzenetek és hibakeresés” fejezet, a Python alapjai feladatai átrendeződtek.
   2. lépés: a hibaüzenetes fejezet a 9. évfolyam végére (12. fejezet, a vegyes gyakorlók elé) került.
   3. lépés: az emelt szint új 12. fejezete (Rövidítések) a mintafeladat elé került.
   4. lépés: az emelt szint négy hosszú fejezete kettébomlott (táblás tételek, rendezés, függvények, rövidítések), a fejezetek száma 14-ről 18-ra nőtt.
   5. lépés: a sorszámos kulcsok („9-3”, „9-3-5”) helyett stabil kulcsok: a téma azonosítója („9/szamlalos-ciklus”, a fájlnév a sorszám nélkül)
      és a feladat „id” mezője („9/szamlalos-ciklus/6”). Ettől kezdve a fejezetek és a feladatok átrendezéséhez NEM kell új lépés:
      új lépés csak akkor kell, ha egy téma fájlnevét (a sorszám utáni részt) vagy egy feladat azonosítóját megváltoztatod. */
function migrate() {
  var v = State.mv || 0;
  if (v >= 5) return;
  if (v < 4) migrateOld(v);
  /* 5. lépés: a 4. lépés utáni sorszámos kulcsok -> stabil kulcsok, a SNAP5 pillanatkép szerint (a tananyag akkori elrendezése) */
  var tk = function (k) { var m = /^(\d+)-(\d+)$/.exec(k), e = SNAP5[k]; return e ? m[1] + "/" + e[0] : null; };
  var qk = function (k) { var m = /^(\d+-\d+)-(\d+)$/.exec(k), e = m && SNAP5[m[1]]; return e && +m[2] < e[1].length ? tk(m[1]) + "/" + (+m[2] + 1) : null; };
  var conv = function (o, f) { var r = {}; for (var k in o || {}) r[f(k) || k] = o[k]; return r; };
  State.t = conv(State.t, qk); State.w = conv(State.w, qk); State.ft = conv(State.ft, qk);
  if (State.hu) State.hu = conv(State.hu, qk);
  State.done = conv(State.done, tk); State.pt = conv(State.pt, tk);
  State.mv = 5;
  save();
}

/* Az 1–4. lépés (a sorszámos kulcsok korából): a régi kulcsokat a 4. lépés utáni sorszámos kulcsokra írja át. */
function migrateOld(v) {
  /* a régi lépések a tananyag akkori elrendezésével dolgoznak: {t: [{k}]} a SNAP5-ből */
  var OLDR = function (p) { var e = SNAP5[p]; return e ? { t: e[1].split("").map(function (c) { return { k: c === "1" }; }) } : undefined; };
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
  var had = State.done["9-1"];
  var old12 = {};
  if (v < 4) for (var dk in State.done) if (/^12-\d+$/.test(dk)) old12[v < 3 && dk === "12-12" ? "12-13" : dk] = 1;   /* a 3. lépés előtt a mintafeladat még a 12. volt */
  State.t = mk(State.t); State.w = mk(State.w); State.done = mk(State.done);
  if (v < 4) {
    /* kész fejezetek: a nem bontottak új sorszámot kapnak, a kettébontottak két részre oszlanak (mindkettő kész, ha a régi kész volt) */
    for (dk in old12) delete State.done[dk];
    for (dk in old12) {
      var oc = +dk.slice(3);
      if (CH4[oc] != null) State.done["12-" + CH4[oc]] = 1;
      else if (oc < 2) State.done[dk] = 1;
      else [[2, 2, 3], [7, 8, 9], [9, 11, 12], [12, 15, 16]].forEach(function (g) { if (g[0] === oc) { State.done["12-" + g[1]] = 1; State.done["12-" + g[2]] = 1; } });
    }
    /* a régi állapotból nem kész, de most teljesen megoldott fejezetek */
    for (var ci = 0; OLDR("12-" + ci); ci++) {
      var ce = OLDR("12-" + ci), cn = ce.t.filter(function (t) { return !t.k; });
      if (!State.done["12-" + ci] && cn.length && ce.t.every(function (t, x) { return t.k || State.t["12-" + ci + "-" + x]; }) && Object.keys(State.t).some(function (k) { return k.indexOf("12-" + ci + "-") === 0; })) State.done["12-" + ci] = 1;
    }
  }
  if (v < 1) [1, 12].forEach(function (c) {
    var e = OLDR("9-" + c);
    if (e && (c === 1 ? had : e.t.some(function (t, x) { return State.t["9-" + c + "-" + x]; })))
      State.done["9-" + c] = e.t.every(function (t, x) { return t.k || State.t["9-" + c + "-" + x]; }) ? 1 : 0;
    if (!State.done["9-" + c]) delete State.done["9-" + c];
  });
}
