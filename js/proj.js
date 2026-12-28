/*
 * Mini-projektek: kész, működő kis programok, amelyeket a diák átírhat, bővíthet és megoszthat.
 * Egy projekt: {id, ic (jel), t (cím), k (fajta), lv (ajánlott előtte: a téma stabil azonosítója, például "9/szamlalos-ciklus"), d (leírás), code, sin (minta-bemenet), draw (turtle),
 *   steps (próbáld ki), plus (bővítsd)}. A kódokban kettős idézőjel van, lambda nincs. Az építés (tests/run.js) minden projektet lefuttat.
 */
var PROJECTS = [
  { id: "kocka", ic: "🎲", t: "Dobókocka-kísérlet", k: "Szimuláció", lv: "10/lista-elemei-elemek-lekerese-indexszel",
    d: "Dobj fel 600-szor egy kockát, és nézd meg, hányszor jön ki az egyes számok. Vajon tényleg mindegyik egyformán gyakori?",
    code: "import random\n\ndb = 600\nszamlalo = [0, 0, 0, 0, 0, 0]\nfor i in range(db):\n    dobas = random.randint(1, 6)\n    szamlalo[dobas - 1] += 1\n\nfor lap in range(1, 7):\n    print(lap, \":\", szamlalo[lap - 1], \"#\" * (szamlalo[lap - 1] // 5))\n", sin: "",
    steps: ["Futtasd többször egymás után. Mindig ugyanaz jön ki? Mit gondolsz, miért nem?", "Írd át a dobások számát (<code>db</code>) 60-ra, majd 60000-re. Melyiknél lesznek egyenletesebbek az oszlopok?", "Nézd meg a 🔍 Lépésenként gombbal, hogyan változik a <code>szamlalo</code> lista."],
    plus: ["Dobj két kockával, és számold az összegeket (2–12). Melyik összeg a leggyakoribb, és miért?", "Írd ki a leggyakoribb és a legritkább lapot is.", "Egy cinkelt kocka: a 6-os essen ki kétszer olyan gyakran."] },
  { id: "ko", ic: "✂️", t: "Kő-papír-olló bajnokság", k: "Szimuláció", lv: "9/szamlalos-ciklus",
    d: "Két gép játszik egymás ellen 1000 kört kő-papír-olló játékot. Ki nyer többet? Van-e értelme okos stratégiának?",
    code: "import random\n\nelso = 0\nmasodik = 0\ndontetlen = 0\nfor kor in range(1000):\n    a = random.randint(1, 3)   # 1: kő, 2: papír, 3: olló\n    b = random.randint(1, 3)\n    if a == b:\n        dontetlen += 1\n    elif (a == 1 and b == 3) or (a == 2 and b == 1) or (a == 3 and b == 2):\n        elso += 1\n    else:\n        masodik += 1\n\nprint(\"Első játékos:\", elso)\nprint(\"Második játékos:\", masodik)\nprint(\"Döntetlen:\", dontetlen)\n", sin: "",
    steps: ["Futtasd többször. Körülbelül mekkora a három szám aránya?", "Ellenőrizd a nyerési feltételeket: miért nyer a kő az olló ellen?", "Futtasd lépésenként 1000 kör helyett 3 körrel (írd át a <code>range(1000)</code> értékét)."],
    plus: ["Az első játékos mindig követ választ. Mi változik az eredményben?", "Írd ki százalékban is az arányokat.", "Játszanak 'a legjobb 5 győzelemig': hányadik körben ér véget a játék?"] },
  { id: "kassza", ic: "🛒", t: "Pénztárgép", k: "Eszköz", lv: "9/felteteles-ciklus",
    d: "A program beolvassa a termékek árát 0-ig, kiírja a végösszeget, és 5000 Ft felett 10% kedvezményt ad. Az árakat a Bemenet mezőbe írd, soronként egyet.",
    code: "osszeg = 0\ndb = 0\nar = int(input())\nwhile ar != 0:\n    osszeg += ar\n    db += 1\n    ar = int(input())\n\nprint(\"Tételek száma:\", db)\nprint(\"Végösszeg:\", osszeg, \"Ft\")\nif osszeg >= 5000:\n    kedvezmeny = osszeg // 10\n    print(\"10% kedvezmény:\", kedvezmeny, \"Ft\")\n    osszeg -= kedvezmeny\nprint(\"Fizetendő:\", osszeg, \"Ft\")\n", sin: "2400\n1350\n1990\n0",
    steps: ["Írd át a Bemenet mezőt úgy, hogy a végösszeg 5000 Ft alatt legyen. Eltűnik a kedvezmény?", "Mi történik, ha rögtön 0-t adsz meg?", "Nézd meg lépésenként, hogyan nő az <code>osszeg</code> és a <code>db</code>."],
    plus: ["Kerekítsd a fizetendő összeget 5 forintra (a készpénzfizetés szabálya szerint).", "Írd ki a legdrágább tételt is.", "Háromféle kedvezmény: 5000 felett 10%, 10000 felett 15%, 20000 felett 20%."] },
  { id: "prim", ic: "🔢", t: "Prímvadász", k: "Matek", lv: "9/ciklusok-egymasba-agyazasa",
    d: "Írd ki az összes prímszámot egy megadott határig. A prím olyan szám, amelynek csak két osztója van: az 1 és önmaga.",
    code: "n = int(input())\nfor szam in range(2, n + 1):\n    prim = True\n    for oszto in range(2, szam):\n        if szam % oszto == 0:\n            prim = False\n    if prim:\n        print(szam, end=\" \")\nprint()\n", sin: "60",
    steps: ["Futtasd különböző határokkal. Hány prím van 100 alatt?", "Nézd meg lépésenként, mi történik a <code>prim</code> változóval a 9-es számnál.", "Miért kezdődik a <code>range</code> 2-nél, és miért nem 1-nél?"],
    plus: ["Írd ki, hány prímszámot találtál.", "Gyorsítsd fel: elég a szám négyzetgyökéig keresni osztót.", "Keresd meg az ikerprímeket (a különbségük 2: 11 és 13, 17 és 19)."] },
  { id: "jegy", ic: "📊", t: "Jegyátlag-elemző", k: "Eszköz", lv: "11/listakezelo-fuggvenyek",
    d: "Olvasd be a jegyeket 0-ig, és a program kiírja az átlagot, a legjobbat, a legrosszabbat és az ötösök számát.",
    code: "jegyek = []\nj = int(input())\nwhile j != 0:\n    jegyek.append(j)\n    j = int(input())\n\nosszeg = 0\notos = 0\nfor x in jegyek:\n    osszeg += x\n    if x == 5:\n        otos += 1\n\nprint(\"Jegyek száma:\", len(jegyek))\nprint(\"Átlag:\", round(osszeg / len(jegyek), 2))\nprint(\"Legjobb:\", max(jegyek))\nprint(\"Legrosszabb:\", min(jegyek))\nprint(\"Ötösök:\", otos)\n", sin: "5\n4\n5\n3\n5\n2\n0",
    steps: ["Írd be a saját jegyeidet a Bemenet mezőbe.", "Mi történik, ha rögtön 0-t írsz? Miért omlik össze a program?", "Keresd meg, melyik programozási tételek vannak a kódban."],
    plus: ["Védd ki az üres lista hibát egy elágazással.", "Számold meg az elégtelen (1-es) jegyeket is.", "Írd ki, hányadik jegy volt a legjobb (a helye)."] },
  { id: "caesar", ic: "🔐", t: "Titkosírás (Caesar)", k: "Szöveg", lv: "11/szovegkezelo-fuggvenyek",
    d: "Julius Caesar minden betűt a háromjegyű távolságú betűre cserélt az ábécében. Írd meg a titkosítót, majd a visszafejtőt!",
    code: "szoveg = input()\neltolas = 3\neredmeny = \"\"\nfor betu in szoveg:\n    if \"a\" <= betu <= \"z\":\n        kod = (ord(betu) - ord(\"a\") + eltolas) % 26\n        eredmeny += chr(ord(\"a\") + kod)\n    else:\n        eredmeny += betu\nprint(eredmeny)\n", sin: "titkos uzenet",
    steps: ["Titkosítsd a saját nevedet. Mit ír ki?", "Add meg az eredményt a Bemenet mezőben, és az eltolást állítsd <code>-3</code>-ra: visszakapod az eredetit?", "Mit csinál a <code>% 26</code>? Próbáld ki nélküle az <code>x</code>, <code>y</code>, <code>z</code> betűkre."],
    plus: ["Kérd be az eltolást is a felhasználótól.", "Kezeld a nagybetűket is.", "Törd fel a titkosítást: próbáld ki mind a 25 eltolást, és nézd meg, melyik ad értelmes szöveget."] },
  { id: "kaland", ic: "🗺️", t: "Szöveges kaland", k: "Játék", lv: "9/tobbagu-elagazas-egymasba-agyazas",
    d: "Egy elágazó történet, ahol a döntéseid határozzák meg a végét. A döntéseidet a Bemenet mezőbe írd, soronként egyet.",
    code: "print(\"Egy sötét erdőben állsz. Balra egy ösvény, jobbra egy folyó vezet.\")\nirany = input(\"Merre mész? (bal/jobb) \")\nif irany == \"bal\":\n    print(\"Az ösvény egy kunyhóhoz vezet.\")\n    ajto = input(\"Bekopogsz vagy bemész? (kopog/bemegy) \")\n    if ajto == \"kopog\":\n        print(\"Egy kedves öreg néni nyit ajtót, és teát kínál.\")\n    else:\n        print(\"A kutya észrevesz, és kergetni kezd!\")\nelse:\n    print(\"A folyóparton egy csónakot találsz.\")\n    print(\"Elevezel a naplementébe.\")\nprint(\"VÉGE\")\n", sin: "bal\nkopog",
    steps: ["Játszd végig mind a három befejezést a Bemenet mező átírásával.", "Mi történik, ha nem <code>bal</code> vagy <code>jobb</code> szót írsz?", "Rajzold fel a történet fáját folyamatábrán."],
    plus: ["Adj hozzá egy harmadik utat és még egy döntést.", "Vezess életerő-pontot: egyes döntések levonnak belőle, és 0-nál vége a játéknak.", "Írj saját történetet, és küldd el egy barátodnak a 🔗 Megosztás linkkel gombbal."] },
  { id: "spiral", ic: "🌀", t: "Színes spirál", k: "Rajz", lv: "9/szamlalos-ciklus", draw: 1,
    d: "A teknős minden lépésben egy kicsit hosszabbat megy, és kicsit elfordul: így lesz belőle spirál. Közben színt vált.",
    code: "import turtle\n\nt = turtle.Turtle()\nszinek = [\"red\", \"orange\", \"gold\", \"green\", \"deepskyblue\", \"purple\"]\nfor i in range(120):\n    t.color(szinek[i % 6])\n    t.forward(i * 3)\n    t.left(59)\nturtle.done()\n", sin: "",
    steps: ["Változtasd a fordulás szögét (<code>59</code>) 60-ra, 90-re, 91-re. Mit látsz?", "Írd át a ciklus számát (<code>120</code>) kisebbre, nagyobbra.", "Add a színek listájához új színeket, és írd át a <code>% 6</code>-ot is."],
    plus: ["Állítsd be a vonal vastagságát (<code>t.pensize(...)</code>) úgy, hogy lassan vastagodjon.", "Rajzolj spirált kifelé és befelé is.", "Találj olyan szöget, amelynél csillag alakzat jön ki."] },
  { id: "virag", ic: "🌸", t: "Négyzetvirág", k: "Rajz", lv: "9/ciklusok-egymasba-agyazasa", draw: 1,
    d: "Rajzolj sok, kissé elforgatott négyzetet, és olyan mintát kapsz, mint egy virág vagy egy mandala. Egymásba ágyazott ciklusokkal készül.",
    code: "import turtle\n\nt = turtle.Turtle()\nszinek = [\"red\", \"orange\", \"gold\", \"green\", \"deepskyblue\", \"purple\"]\nfor kor in range(36):\n    t.color(szinek[kor % 6])\n    for oldal in range(4):\n        t.forward(80)\n        t.left(90)\n    t.left(10)\nturtle.done()\n", sin: "",
    steps: ["Mi történik, ha a belső ciklus 3-szor fut (háromszög) vagy 5-ször (a szög <code>72</code> legyen)?", "Változtasd a <code>t.left(10)</code> értékét 20-ra, 5-re. Hány kör kell a teljes körhöz?", "Rajzolj körökből álló virágot a <code>t.circle(50)</code> utasítással."],
    plus: ["Készíts két, különböző színű réteget egymás fölé.", "Rajzold meg a saját monogramodat vagy egy napocskát.", "Add a program elejére, hogy a felhasználó adja meg a négyzetek számát."] },
  { id: "sakk", ic: "♟️", t: "Sakktábla", k: "Rajz", lv: "9/ciklusok-egymasba-agyazasa", draw: 1,
    d: "Rajzolj sakktáblát: 8 × 8 mező, váltakozó színnel. Itt a ciklus változói határozzák meg a mező helyét és színét.",
    code: "import turtle\n\nt = turtle.Turtle()\nt.penup()\nmeret = 30\nfor sor in range(8):\n    for oszlop in range(8):\n        t.goto(-120 + oszlop * meret, 120 - sor * meret)\n        t.pendown()\n        if (sor + oszlop) % 2 == 0:\n            t.fillcolor(\"black\")\n        else:\n            t.fillcolor(\"white\")\n        t.begin_fill()\n        for oldal in range(4):\n            t.forward(meret)\n            t.right(90)\n        t.end_fill()\n        t.penup()\nturtle.done()\n", sin: "",
    steps: ["Cseréld a két színt, vagy válassz két másikat (például <code>\"tan\"</code> és <code>\"saddlebrown\"</code>).", "Mit csinál a <code>(sor + oszlop) % 2</code>? Írd ki néhány sorra a lépésenkénti nézettel.", "Változtasd a <code>meret</code>-et, és igazítsd a kezdőpontot, hogy a tábla középen maradjon."],
    plus: ["Rajzolj 5 × 5-ös, vagy tetszőleges méretű táblát, amelynek méretét a felhasználó adja meg.", "Tegyél a tábla bal alsó sarkára egy figurát (<code>t.dot(20, \"red\")</code>).", "Rajzolj sakktábla helyett színátmenetes mozaikot."] },
  { id: "fa", ic: "🌲", t: "Fraktálfa", k: "Rajz", lv: "12/fuggvenyek-hasznalata", draw: 1,
    d: "A fa minden ága két kisebb ágra oszlik, azok is kettőre, és így tovább. Ez a rekurzió: a függvény önmagát hívja kisebb feladattal.",
    code: "import turtle\n\nt = turtle.Turtle()\n\ndef fa(hossz, szint):\n    if szint == 0:\n        return\n    t.forward(hossz)\n    t.left(25)\n    fa(hossz * 0.7, szint - 1)\n    t.right(50)\n    fa(hossz * 0.7, szint - 1)\n    t.left(25)\n    t.backward(hossz)\n\nt.penup()\nt.goto(0, -150)\nt.left(90)\nt.pendown()\nt.color(\"darkgreen\")\nfa(80, 7)\nturtle.done()\n", sin: "",
    steps: ["Csökkentsd a szintet 3-ra, majd növeld 9-re. Mi történik a rajzzal és a futásidővel?", "Írd át az ágak szögét (<code>25</code>) 40-re.", "Miért kell az <code>if szint == 0: return</code> sor? Mi történne nélküle?"],
    plus: ["Az ágak színe legyen barna a törzsnél és zöld a leveleknél (a szint szerint).", "Az ágak hossza véletlenszerűen ingadozzon (<code>random.randint</code>).", "Rajzold meg a Koch-pelyhet vagy a Sierpinski-háromszöget."] }
];

function pjDone(id) { return !!(State.pj && State.pj[id]); }
function projCount() { return Object.keys(State.pj || {}).length; }
function pjReq(p) {
  var lp = tpos(p.lv), g = p.lv.split("/")[0];   /* a projekt a téma stabil azonosítójára hivatkozik */
  if (!lp) return "";
  var ok = isDone(lp);
  return '<span class="pjr' + (ok ? " ok" : "") + '">' + (ok ? "✓ " : "") + "Ajánlott előtte: " + esc(refTitle(lp)) + " (" + (g === "12" ? "emelt" : g === "13" ? "Teknőcgrafika" : g + ". évf.") + ")</span>";
}
function projects() {
  reviewMode = false;
  scrollTo(0, 0);
  setV(pgCard("", "🧩 Mini-projektek", "home()", "Összes téma") + '<p>Kész, működő kis programok: <b>futtasd, értsd meg, írd át, bővítsd</b>, és küldd el a barátaidnak. Mindegyiknél ott van, melyik téma után érdemes elővenni (de bármikor kipróbálhatod).</p>' +
    '<p class="mut">' + projCount() + "/" + PROJECTS.length + ' projektet bővítettél ki.</p>' +
    '<div class="pjg">' + PROJECTS.map(function (p) {
      return '<button class="pjc' + (pjDone(p.id) ? " d" : "") + '" onclick="project(\'' + p.id + '\')"><span class="pji" aria-hidden="true">' + p.ic + '</span><b>' + esc(p.t) + "</b><span class=\"pjk\">" + p.k + (pjDone(p.id) ? " · ✓ kész" : "") + "</span><span class=\"pjd\">" + esc(p.d) + "</span>" + pjReq(p) + "</button>";
    }).join("") + '</div></div>', "nar");
}
function project(id) {
  var p = PROJECTS.filter(function (x) { return x.id === id; })[0];
  if (!p) return projects();
  reviewMode = false;
  scrollTo(0, 0);
  setV(pgCard("", p.ic + " " + esc(p.t), "projects()", "Mini-projektek") +
    '<p class="mut">' + p.k + " · " + pjReq(p) + "</p><p>" + esc(p.d) + "</p>" +
    (p.draw ? '<div class="kb"><b>🐢 Hogyan rajzol a teknős?</b><p>A <code>turtle</code> modul egy teknőst ad, amely a vászon közepéről indul, és követi az utasításaidat: <code>t.forward(50)</code> előre megy 50-et, <code>t.left(90)</code> balra fordul 90 fokot, <code>t.penup()</code> és <code>t.pendown()</code> felemeli és leteszi a tollat, <code>t.color("red")</code> színt vált, <code>t.goto(x, y)</code> a megadott helyre megy, a <code>t.begin_fill()</code> és <code>t.end_fill()</code> közötti alakzatot kitölti. A rajzot a futtatás után <b>PNG-ként mentheted</b>.</p></div>' : "") +
    '<h3>A program</h3>' + rnHtml(p.code, { file: true, share: true, input: p.sin !== "" || /input\(/.test(p.code), sin: p.sin }) +
    '<h3>Ezt próbáld ki</h3><ol>' + p.steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" +
    '<h3>Bővítsd!</h3><ul>' + p.plus.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
    '<p class="mut">Ha elkészültél legalább egy bővítéssel, jelöld késznek. Ez csak neked szól, a program nem ellenőrzi.</p>' +
    '<p class="acts"><button class="btn" id="pjb" onclick="pjFinish(\'' + p.id + '\')"' + (pjDone(p.id) ? " disabled" : "") + ">" + (pjDone(p.id) ? "✓ Kész" : "✅ Kibővítettem") + '</button></p></div>', "nar");
  rnInit();
}
function pjFinish(id) {
  var p = PROJECTS.filter(function (x) { return x.id === id; })[0];
  if (!p || pjDone(id)) return;
  State.pj = State.pj || {}; State.pj[id] = 1;
  var xp = gain(30);
  touch(); checkBadges(); save(); updateHeader();
  var b = $("pjb"); if (b) { b.disabled = true; b.textContent = "✓ Kész"; }
  celebrate({ i: p.ic, t: "Mini-projekt kész!", s: p.t + " (+" + xp + " XP)", big: true });
}
