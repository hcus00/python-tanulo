/*
 * Információ oldal: mi ez az oldal, hogyan épül fel, hogyan működik a szerkesztő, a tippek és a kódelemzés, az adatok kezelése, újdonságok.
 * Új újdonság: írj egy új elemet a NEWS tömb ELEJÉRE (v: a verzió, általában a dátum; a legfelső elem verziója jelenik meg a visszajelzésben,
 * és ettől látják a diákok a „új” jelzést az Információ gombon, amíg meg nem nyitják az Újdonságok lapot).
 */
var NEWS = [
  { v: "2026.11.30-2", d: "2026. november 30.", t: "Összecsukható tartalomjegyzék, finomítások", i: [
    "☰ A lecke melletti <b>tartalomjegyzék összecsukható</b> (a « Összecsukás gombbal), a választásod megmarad.",
    "💬 A Visszajelzés gomb kisebb, az oldalhoz illő gombként jelenik meg.",
    "ℹ️ Az Információ oldalon szerepel a készítő iskolája is."] },
  { v: "2026.11.30", d: "2026. november 30.", t: "Tippek, kódelemzés, visszajelzés, Információ", i: [
    "💡 <b>Lépcsőzetes tippek</b> a 💻 Programozz! és a 🐞 hibakereső feladatokhoz: tipp, a megoldás szerkezete, a hiba helye, a megoldás eleje, végül a teljes megoldás. Az utolsó két szint megnyitása után a feladat már nem számít „elsőre” megoldottnak.",
    "🔎 <b>Kódelemzés:</b> a működő megoldásod után az oldal stílus- és hatékonysági megjegyzéseket ad (felesleges összehasonlítás, beépített név felülírása, kiváltható ciklus, ismétlődő kód…). Érettségi módban a beadás után is megjelenik.",
    "💬 <b>Visszajelzés gomb</b> minden feladatnál, leckénél, az érettségi feladatoknál és a láblécben.",
    "🔀 <b>Keveredő válaszlehetőségek</b> a tesztkérdéseknél, hogy a helyes válasz helyéből ne lehessen tippelni. A tananyag lektorálása során kiegyensúlyoztam a feltűnően hosszú helyes válaszokat is.",
    "ℹ️ Új <b>Információ</b> oldal (ez), az újdonságok itt jelennek meg."] },
  { v: "2026.11.29", d: "2026. november", t: "Emelt szint, emelt érettségi, kisebb javítások", i: [
    "🎓 <b>Emelt szintű fakultáció</b> (18 fejezet) és az <b>emelt szintű érettségi feladatok</b> (programozási feladatok bemeneti és kimeneti fájlokkal, a hivatalos javítási útmutatók logikai egységei szerint pontozva; 100 perc, a százalékhatárok: 25, 33, 47, 60).",
    "🦶 Lábléc a készítő nevével; a lebegő léptető gombok a lábléc fölé csúsznak.",
    "🎚 A csúszkák az oldal saját dizájnját követik minden böngészőben.",
    "📚 Új README és részletes dokumentáció a tananyag és az érettségi feladatok bővítéséhez."] }
];

var INFO_TABS = [["uj", "🆕 Újdonságok"], ["rol", "Az oldalról"], ["fel", "Felépítés"], ["sze", "Kódszerkesztő"], ["tip", "Tippek, elemzés"], ["adat", "Adatok"]];

function infoNew() { try { return !!(window.NEWS && NEWS.length && S.nv !== NEWS[0].v); } catch (e) { return false; } }
function infoDot() { var b = $("infob"); if (b) b.classList.toggle("nw", infoNew()); }

function infoPanel(id) {
  var nT = 0, nQ = 0, c = {};
  GR.forEach(function (y) { topics(y).forEach(function (e) { nT++; nQ += e.t.length; }); });
  EX.forEach(function (e) { c[e.g] = (c[e.g] || 0) + 1; });
  if (id === "uj") return NEWS.map(function (n) {
    return '<h3>' + esc(n.t) + ' <small class="mut">· ' + esc(n.d) + "</small></h3><ul>" + n.i.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }).join("");
  if (id === "rol") return "<p>A <b>PyTanuló</b> egy magyar nyelvű, interaktív <b>Python- és algoritmizálás-tanuló oldal</b> középiskolásoknak. A tananyag a 9–11. évfolyam (NAT 2020, középszint) programozási és algoritmizálási részét követi, kiegészítve emelt szintű fakultációval és érettségi móddal.</p>" +
    "<p>Minden témában <b>rövid magyarázat, ábra és kipróbálható példa</b> van, utána <b>gyakorló feladatok</b>, a végén pedig <b>programozós feladatok</b>, amelyeket az oldal több tesztadattal ellenőriz. Összesen <b>" + nT + " témát</b> és <b>több mint " + (Math.floor(nQ / 50) * 50) + " feladatot</b> találsz itt.</p>" +
    "<p>Az oldal <b>statikus</b>: nincs bejelentkezés és nincs szerver. A Python <b>a te böngésződben</b> fut (Pyodide), a haladásod pedig ezen az eszközön, a böngésző tárolójában van.</p>" +
    "<h3>Hogyan érdemes használni?</h3><ol><li>Olvasd át a lecke magyarázatát, és próbáld ki a példákat a <b>▶ Kipróbálom</b> gombbal.</li><li>Oldd meg a gyakorló feladatokat, a hibás válaszra kapott tanács segít.</li><li>A <b>💻 Programozz!</b> blokkban írd meg a programokat, az <b>✔ Ellenőrzés</b> gomb kipróbálja őket.</li><li>Ha elakadsz, kérj <b>tippet</b>: lépésenként egyre többet árul el a megoldásból.</li><li>Az érettségire készülve használd az <b>🎓 Érettségi módot</b>.</li></ol>" +
    "<h3>Készítők</h3><p>Az oldalt <b>Horváth Bence</b>, a Kalocsai Szent István Gimnázium tanára készítette a Claude AI segítségével. A hibákat és az ötleteket a <b>💬 Visszajelzés</b> gombbal jelezheted.</p>";
  if (id === "fel") return "<h3>Évfolyamok és témák</h3><p>A témalistán a <b>9.</b>, <b>10.</b>, <b>11.</b> évfolyam és az <b>Emelt</b> (emelt szintű fakultáció) között válthatsz. Egy téma: magyarázó szakaszok ábrákkal és kódpéldákkal, gyakorló feladatok, majd a <b>💻 Programozz!</b> blokk (ezek nem kötelezők a téma teljesítéséhez, de értékesek). A lecke alján lebegő <b>← Előző / Következő →</b> gombok léptetnek.</p>" +
    "<h3>Feladattípusok</h3><ul><li><b>Teszt:</b> válassz a lehetőségek közül (a sorrend minden megnyitáskor más).</li><li><b>Beírós és „Mit ír ki?”:</b> a választ be kell írnod.</li><li><b>💻 Programozós:</b> megírod a programot, az oldal több tesztadattal futtatja.</li><li><b>🐞 Hibakereső:</b> egy hibás programot kell kijavítanod.</li><li><b>🧩 Sorbarendezős:</b> az összekevert sorokat kell jó sorrendbe tenned.</li><li><b>🔍 Nyomkövetési táblázat:</b> kitöltöd, hogyan változnak a változók.</li><li><b>Ábra–kód párosítás:</b> a folyamatábrához a helyes kódot választod.</li></ul>" +
    "<h3>Érettségi mód</h3><p>Valódi vizsgahelyzetet gyakorolhatsz időmérővel, üres szerkesztővel és a hivatalos javítási útmutató logikája szerinti <b>részpontozással</b>. A feladatsorok <b>saját készítésűek</b>, a hivatalos feladatok mintájára (nem másolatok). Három fül van: <b>Középszint</b> (" + (c.e || 0) + " feladatsor, 15 pont), <b>Hosszabb gyakorló</b> (" + (c.h || 0) + ") és <b>Emelt szint</b> (" + (c.m || 0) + " programozási feladat, 50 pont, bemeneti és kimeneti állományokkal). A pontozás a rejtett adatokkal is lefuttatja a programodat, ezért a beégetett kimenet nem ad pontot.</p>" +
    "<h3>Eredmények és motiváció</h3><p>A helyes megoldás <b>XP-t</b> ér (elsőre megoldva bónusz jár), az XP-ből <b>szintek</b> lesznek, a fejlécben a <b>🎯 napi cél</b> és a <b>🔥 napi sorozat</b> mutatja a haladásod. Az <b>Eredmények</b> oldalon a jelvényeket, az érettségi próbák eredményét és a statisztikádat látod. Az elrontott feladatokat a <b>🔁 Ismétlő</b> gyűjti össze.</p>";
  if (id === "sze") return "<h3>Futtatás és bemenet</h3><p>A <b>▶ Futtatás</b> (vagy <kbd>Ctrl</kbd>+<kbd>Enter</kbd>) lefuttatja a programot. Ha a program <code>input()</code>-ot hív, a kért értékeket a szerkesztő alatti <b>Bemenet</b> mezőbe írd, <b>soronként egyet</b>, a program sorban ezeket olvassa be. A konzolon a kérdés után a beolvasott érték is látszik, mint egy valódi futásnál. Ha kevesebb értéket adsz meg, mint amennyit a program kér, érthető hibaüzenetet kapsz.</p>" +
    "<h3>🔍 Lépésenként</h3><p>Soronként végigköveted a programot: kiemeli a következő sort, mutatja a változók értékét (a most megváltozottakat külön), és az addig kiírt szöveget. Léphetsz előre-hátra, vagy a csúszkával ugorhatsz. 400 lépés után megáll.</p>" +
    "<h3>Hibák magyarázata</h3><p>Ha a program hibával áll le, az oldal <b>magyarul elmagyarázza</b>, mit jelent a hibaüzenet, melyik sorban van a baj, és mit érdemes kipróbálni. Elírt változónévnél javaslatot is tesz.</p>" +
    "<h3>Fájlok</h3><p>A fájlkezelős feladatoknál a megadott fájl létrejön a program mappájában, és a program által írt fájlokat a futtatás után a kimenet alatt megnézheted. A <b>💾 Mentés .py fájlba</b> letölti a kódod, a <b>📎 .py betöltése</b> a saját gépen (például Thonnyban) írt programot tölti be.</p>" +
    "<h3>Billentyűk</h3><ul><li><kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd>: behúzás, visszaléptetés</li><li><kbd>Esc</kbd>, majd <kbd>Tab</kbd>: kilépés a szerkesztőből (billentyűzettel is elhagyható)</li><li><kbd>Enter</kbd>: megtartja a behúzást, kettőspont után eggyel mélyebbre lép</li><li><kbd>Ctrl</kbd>+<kbd>Enter</kbd>: futtatás</li><li>Telefonon a szerkesztő alatti <b>gyorsbillentyű-sor</b> a gyakori jeleket (kettőspont, zárójel, idézőjel…) adja.</li></ul>" +
    "<h3>Korlátok</h3><ul><li>Egy futtatás legfeljebb 5 másodpercig tart, és legfeljebb 20 000 karaktert írhat ki (a végtelen ciklus ellen).</li><li>A szerkesztő sima Python 3.12-t futtat, külső csomagok (például numpy) és internet nélkül.</li><li>Az első futtatáskor a Python (kb. 10 MB) letöltődik; ehhez internet kell, utána gyorsítótárból megy.</li></ul>";
  if (id === "tip") return "<h3>💡 Lépcsőzetes tippek</h3><p>A 💻 programozós és a 🐞 hibakereső feladatoknál a <b>Tipp</b> gomb mindig a következő szintet nyitja meg:</p><ol><li><b>Tipp</b> a szerzőtől (ha van);</li><li><b>A megoldás szerkezete:</b> hány ciklus, elágazás, kiírás van benne, a megoldás elárulása nélkül;</li><li>hibakeresőnél <b>a hiba helye</b> (melyik sorban van a baj);</li><li><b>A megoldás eleje</b> (hibakeresőnél a javított sorok);</li><li>végül a <b>teljes mintamegoldás</b>.</li></ol><p>Az első szintek ingyenesek. A <b>megoldás elejének</b> vagy a <b>teljes megoldásnak</b> a megnyitása után a feladat még megoldható és XP-t ér, de már nem számít „elsőre” megoldottnak: nincs elsőre-bónusz, és a kombó megszakad. A gomb a megnyitás előtt jelzi ezt.</p>" +
    "<h3>🔎 Kódelemzés</h3><p>Amikor a programod minden teszten átment (és az érettségi módban a beadás után), az oldal átnézi a kódodat, és <b>megjegyzéseket</b> ad. Nem pontoz, nem is kötelező megfogadni, a jó kód gyakran csak szebb vagy rövidebb lehet. Amit figyel:</p><ul><li>felesleges összehasonlítás (<code>== True</code>, <code>len(x) == 0</code>, <code>== None</code>);</li><li>beépített függvény nevének felülírása (<code>sum</code>, <code>list</code>, <code>max</code>…);</li><li>olyan <code>range(len(...))</code>, ahol közvetlenül is bejárható a lista;</li><li>soha fel nem használt változó, kilépés nélküli <code>while True</code>;</li><li>összevonható feltételek, <code>if … return True else return False</code>;</li><li>ismétlődő kódrészlet, túl mély beágyazás;</li><li>összevetés a mintamegoldással: sokkal hosszabb program, több egymásba ágyazott ciklus.</li></ul><p>Amit a mintamegoldás is így csinál, azt nem kifogásolja.</p>";
  if (id === "adat") return "<h3>Hol van a haladásom?</h3><p>A haladásod (megoldott feladatok, XP, jelvények, érettségi eredmények) <b>ebben a böngészőben, ezen az eszközön</b> van, a böngésző helyi tárolójában. Nincs fiók és nincs szerver, ezért <b>másik eszközön vagy böngészőben nem látszik</b>, és ha törlöd a böngésző adatait, elvész. Személyes adatot az oldal nem gyűjt.</p>" +
    "<h3>Offline használat</h3><p>A témalistán a <b>📥 Offline használat</b> gombbal előre letöltheted az oldalt és a Python-futtatót, így internet nélkül is használható (telepíthető alkalmazásként is). Frissítés esetén az oldal internetkapcsolattal automatikusan megújul.</p>" +
    "<h3>Visszajelzés</h3><p>A <b>💬 Visszajelzés</b> gomb minden feladatnál, leckénél és a láblécben ott van. Kiválasztod, miről szól, leírod, és a gép előre összeállítja az üzenetet (a hely, az azonosító, kérésre a kódod). Az oldal szerver nélkül működik, ezért az üzenetet <b>kimásolhatod</b>, és ha a készítő beállította, <b>GitHub-hibajegyként</b> vagy <b>e-mailben</b> is elküldheted.</p>" +
    "<h3>Hozzáférhetőség</h3><p>Az oldal billentyűzettel és képernyőolvasóval is használható, világos és sötét témával, telefonon és gépen egyaránt. A mozgásokat a rendszer „mozgáscsökkentés” beállítása kikapcsolja.</p>";
  return "";
}

function info(tab) {
  REV = false;
  scrollTo(0, 0);
  var cur = tab || (infoNew() ? "uj" : "rol");
  setV('<div class="card info"><h2 style="margin-top:0">ℹ️ Információ</h2>' +
    '<div class="tabs itabs" role="group" aria-label="Az Információ lapjai">' + INFO_TABS.map(function (t) {
      return '<button id="it_' + t[0] + '" class="' + (t[0] === cur ? "on" : "") + (t[0] === "uj" && infoNew() ? " nw" : "") + '" aria-pressed="' + (t[0] === cur) + '" onclick="infoTab(\'' + t[0] + '\')">' + t[1] + "</button>";
    }).join("") + "</div>" +
    INFO_TABS.map(function (t) { return '<div class="tx ipn" id="ip_' + t[0] + '"' + (t[0] === cur ? "" : " hidden") + ">" + infoPanel(t[0]) + "</div>"; }).join("") +
    '<button class="btn" onclick="home()">Vissza a témákhoz</button></div>', "nar");
  if (cur === "uj") infoSeen();
}
function infoTab(id) {
  INFO_TABS.forEach(function (t) {
    $("ip_" + t[0]).hidden = t[0] !== id;
    var b = $("it_" + t[0]);
    b.classList.toggle("on", t[0] === id); b.setAttribute("aria-pressed", t[0] === id);
  });
  if (id === "uj") infoSeen();
}
function infoSeen() {
  if (NEWS.length && S.nv !== NEWS[0].v) { S.nv = NEWS[0].v; save(); }
  var b = $("it_uj"); if (b) b.classList.remove("nw");
}
