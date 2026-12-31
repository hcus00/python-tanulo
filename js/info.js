/*
 * Információ oldal: mi ez az oldal, hogyan épül fel, hogyan működik a szerkesztő, a tippek és a kódelemzés, az adatok kezelése, újdonságok.
 * Új újdonság: írj egy új elemet a NEWS tömb ELEJÉRE (v: a verzió, általában a dátum; a legfelső elem verziója jelenik meg a visszajelzésben,
 * és ettől látják a diákok a „új” jelzést az Információ gombon, amíg meg nem nyitják az Újdonságok lapot).
 */
var NEWS = [
  { v: "2026.12.31b", d: "2026. december 31.", t: "Kabala és XP-bolt", i: [
    "🐍 Megérkezett a <b>kabala</b>: egy kis kígyó, aki a szinteddel együtt fejlődik (tojás → kiskígyó → kígyó → Python-guru). Köszön a kezdőlapon, és néha biztat a feladatoknál. Az Eredmények oldalon átnevezheted vagy kikapcsolhatod.",
    "🛍️ Új <b>XP-bolt</b> (Eredmények oldal): színek, fejfedők és szemüvegek a kabalának, felületszínek és 🛡️ sorozatmentő. A vásárlás nem csökkenti a szintedet. Két új jelvény is jár hozzá.",
    "🧾 A Puska nyomtatáskor A4-es oldalakra, két hasábba rendeződik, és egy blokk sem törik ketté.",
    "📝 A feladatlap generátorban a csere gomb több helyet kapott.",
    "🔮 A leckék kódpéldáiból kikerültek a kimenetet eláruló megjegyzések, így az <b>🔮 Előbb tippelek</b> gombbal tényleg tippelni kell: az eredményt a futtatás után látod.",
    "ℹ️ Az Információ oldal leírásai frissültek."
  ] },
  { v: "2026.12.31", d: "2026. december 31.", t: "Feladatcsere, folyamatábrák, átdolgozott 9. évfolyamos lecke", i: [
    "📝 Feladatlap generátor: egy-egy feladat külön is lecserélhető (🔄 gomb az előnézetben), a többi marad. Beállítható, hogy legyen-e folyamatábrás feladat.",
    "📖 A szöveg hosszát és a karakterek indexelését a 9. évfolyam 4. leckéje helyett a 11. évfolyam <b>Szövegek és listák</b> leckéje tanítja; a 9. és 10. évfolyam feladatai nem építenek rá.",
    "📽️ A kivetítős kvíz teljes képernyőn csak a kvízfelületet mutatja.",
    "⌨️ Javítás: a Shift+Tab (és telefonon a ⇤ gomb) a sor elején maradt kurzorral csak a behúzást veszi el, nem ugrik az előző sor végére.",
    "🔊 A hang és a téma gomb egymás mellé került a fejlécben."
  ] },
  { v: "2026.12.30", d: "2026. december 30.", t: "Rendezettebb fejléc és menü", i: [
    "🧠 A <b>Napi rejtvény</b> és a <b>🔊 hang</b> gomb a fejlécbe, a szintjelző mellé került (gépen és telefonon is). Telefonon a logó és a szintjelző egy sorban van.",
    "📚 Új <b>Segédletek</b> oldal a ☰ menüben: a Szószedet, a hibakártyák és a Puska egy helyen. Az Eredményeket a szintjelzőre kattintva éred el.",
    "🗺️ Telefonon a lista / térkép nézet egyetlen gombbal vált, a kereső mellett.",
    "💾 A szerkesztőben a gombok neve <b>Letöltés</b> és <b>Feltöltés</b> lett; a válaszmezők kerete nem ér össze az Ellenőrzés gombbal.",
    "🔊 Javítás: iPhone-on és iPaden nem szóltak a hangok. Most az első érintéskor elindulnak, és újabb iOS-en a némító kapcsoló sem némítja el őket."
  ] },
  { v: "2026.12.28", d: "2026. december 28.", t: "Kalandok: robot, napi rejtvény, teknőc, térkép", i: [
    "🤖 <b>Robot-labirintus</b>: vezesd a robotot Python-kóddal a zászlóig! 10 pálya ciklusokkal, feltételekkel, függvényekkel; a rövidebb programért több csillag jár.",
    "🐢 Új fejezet: <b>Teknőcgrafika</b> 9 leckével és rajzfeladatokkal. A rajzodat az oldal összeveti a mintával.",
    "⚔️ Minden téma végén <b>témazáró főfeladat</b>: nehezebb, többrészes program, 40 XP és új jelvények.",
    "🧠 <b>Napi rejtvény</b> a kezdőlapon: minden nap új feladat, ugyanaz az egész osztálynak; sorozatot építhetsz.",
    "🗺️ <b>Tanulási térkép</b>: a témalista helyett ösvényként is láthatod, hol tartasz.",
    "📽️ <b>Kivetítős kvíz</b> (☰ menü): nagy betűs kérdések kivetítőre, időzítővel.",
    "🔊 Bekapcsolható <b>hangeffektek</b> (☰ menü).",
    "📱 Telefonon a <b>Napi rejtvény</b> és a <b>Puska</b> a fejlécbe, a napi cél mellé került (piros pötty jelzi, ha a mai rejtvény még vár rád)."
  ] },
  { v: "2026.12.27", d: "2026. december 27.", t: "Egyszer beadható feladatok, egységes ikonok", i: [
    "✅ Egy feladatot <b>csak egyszer lehet sikeresen beadni</b>: a megoldott feladat lezárul, és a helyes válasz látszik rajta. Az <b>🔁 Ismétlőben</b> a korábban elrontott feladat egyszer még megoldható (+5 XP), utána ott is lezárul.",
    "🖼️ Az emojik helyett <b>egységes, színes ikonok</b> jelennek meg, így az oldal minden telefonon és gépen ugyanúgy néz ki.",
    "↩️ Az aloldalakon a <b>Vissza</b> gomb lent lebeg, mint a leckék lapozója. A leckéknél az <b>Összes téma</b> gomb (dupla nyíl) a lapozón van, a tartalomjegyzéket a ☰ gombbal csukhatod össze.",
    "🖨️ A <b>Puska</b> nyomtatásakor a blokkok nem törnek ketté két lapra.",
    "⭐ Új <b>szintjelző</b> a fejlécben: kör a szinttel, hosszabb sáv és a hátralévő XP; telefonon saját, teljes szélességű sort kap.",
    "🌓 A téma váltó gomb a témát mutatja: világosban nap, sötétben hold.",
    "💬 A leckéknél a <b>Visszajelzés</b>, a Puskán a <b>Nyomtatás</b> gomb a cím mellé került.",
    "🛠 A háttérben: a haladásod a tananyag átrendezése után is megmarad, a fejezetek sorrendje szabadon változhat."
  ] },
  { v: "2026.12.07e", d: "2026. december 7.", t: "Következetesebb nyomkövetés, Puska a kezdőlapon", i: [
    "🔍 <b>Nyomkövetési táblázat:</b> az első sor a <b>kezdőállapot</b> (a ciklus előtt, ez a minta), a többi a ciklus <b>1., 2., … lefutása utáni</b> állapot. A kód sorszámozva látszik, a figyelt ciklus ki van emelve. Ha a változó még nem létezik (például a for ciklus változója), a minta sorban „–” áll.",
    "🧾 A <b>Puska</b> a kezdőlap gombjai közé került, a <b>📝 Feladatlap generátor</b> pedig a ☰ Menübe.",
    "🖼️ A Feladatlap generátorban kikapcsolható az ábrák <b>magyarázó felirata</b> (típusnevek, jelmagyarázatok), mert ezek sokszor segítséget adnak a megoldáshoz."
  ] },
  { v: "2026.12.07d", d: "2026. december 7.", t: "Nyomkövetési táblázat és digitális feladatlap", i: [
    "🔍 <b>Nyomkövetési táblázat:</b> a kód sorszámozva látszik, a figyelt sor ki van emelve, a táblázat felett pedig ott áll, hogy az értékek a sor végrehajtása <b>előtt</b> kellenek. Ha a sor <b>utáni</b> értékeket írod be, az oldal ezt megmondja. Új, rendezettebb táblázat, a minta sor külön jelölve.",
    "📝 <b>Digitális feladatlap:</b> a Feladatlap generátorban bekapcsolható, hogy a tanuló csak a <b>Beadom</b> gomb után lássa, jók-e a válaszai. Addig módosíthatja őket, a végén feladatonként ✓ / ✗ jelzést kap.",
    "🎯 A digitális feladatlap fölött a fejlécben csak a világos / sötét téma váltó gomb látszik."
  ] },
  { v: "2026.12.07c", d: "2026. december 7.", t: "Egységesebb, rendezettebb felület", i: [
    "↩️ Minden aloldalon (Eredmények, Információ, Szószedet, Puska, Mini-projektek, Kódszerkesztő, Érettségi mód, Feladatlap generátor) ugyanott, a cím felett van a <b>Vissza</b> gomb. A projektek részletező oldalán a Mini-projektekhez visz vissza.",
    "🔘 A gombok, fülek és a fejléc elemei egyforma magasak és formájúak; telefonon a gombsorok két oszlopba rendeződnek, a fejléc két sorba.",
    "📱 A lecke telefonos nézetében is van Vissza gomb, a kezdőlap oldalsávjában az eszközök egy oszlopban sorakoznak, a lábléc rövid oldalon is az oldal alján van."
  ] },
  { v: "2026.12.07b", d: "2026. december 7.", t: "Mini-projektek, rajzolás, szószedet és még sok más", i: [
    "🧩 <b>Mini-projektek</b>: 11 kész, működő kis program (szimuláció, játék, titkosítás, rajzok), amelyeket átírhatsz, bővíthetsz, és <b>🔗 linkkel megoszthatsz</b>.",
    "🐢 <b>Rajzolás</b>: a <code>turtle</code> modullal ábrákat rajzolhatsz a Kódszerkesztőben, újrajátszhatod és PNG-ként mentheted.",
    "💡 <b>Kulcsgondolat</b> és ⚠️ <b>Gyakori hiba</b> dobozok a leckékben; a hibákhoz a hibaüzenet, az emberi nyelvű magyarázat és a javítás is ott van.",
    "📖 <b>Szószedet</b>, ⚠️ <b>Hibakártyák</b> gyűjteménye és nyomtatható 🧾 <b>Puska</b>: a fejléc ☰ Menü gombja alatt. Ide került az Eredmények és az Információ is, így a kezdőlap gombsora rövidebb lett.",
    "🔮 <b>Előbb tippelek</b>: a példák kimenetét megtippelheted futtatás előtt, és az oldal összeveti a valósággal. Két új jelvény is jár hozzá.",
    "🔍 A <b>Lépésenként</b> nézet a változókat dobozokban mutatja (név, érték, típus; a változás kiemelve).",
    "🪜 <b>Lépcsős feladatok</b> 7 témában: a kitöltendő feladattól az önállóig, egyre kevesebb segítséggel.",
    "📝 A Feladatlap generátorból <b>digitális változat</b> is készíthető: a tanár linket küld, a tanuló az oldalon oldja meg a lapot, azonnali ellenőrzéssel és pontszámmal."] },
  { v: "2026.12.07", d: "2026. december 7.", t: "Feladatlap generátor: finomítások", i: [
    "📝 A gomb új neve <b>Feladatlap generátor</b>. A beállítások új, rendezettebb elrendezést kaptak: számozott szakaszok, választógombok és kapcsolók.",
    "🎲 Az <b>Új sorsolás</b> gomb látványosan jelzi, hogy új lap készült (forgó kocka, felirat, üzenet), kis ablakban is; az <b>Az előnézethez</b> gomb odaugrik.",
    "🔀 A feladatok sorrendje lehet <b>véletlenszerű</b> is.",
    "🛠 Javítva: a „javítsd ki a programot” és az „első sort ne módosítsd” típusú feladatoknál a lapon most látszik az adott kód; a lecke korábbi példaprogramjára hivatkozó kérdések kimaradnak a lapról."] },
  { v: "2026.12.06", d: "2026. december 6.", t: "Feladatlap generátor tanároknak", i: [
    "📝 <b>Feladatlap generátor</b> a témalistán: téma, feladattípus és darabszám szerint nyomtatható feladatlap és megoldókulcs, PDF-be menthető. Részletek az Információ <b>Tanároknak</b> lapján.",
    "👥 <b>A és B csoport:</b> párhuzamos feladatok más számokkal; pontozás, érdemjegy-táblázat, tanári példány.",
    "📚 A feladatbank több mint 530 új, sablonból készült feladattal bővült (kódolvasás, nyomkövetés, programírás a 9–11. évfolyamon és az emelt anyagban).",
    "↔️ A lecke melletti oldalsó panel teteje egy vonalban van a tartalommal, az összecsukott panel a lebegő lapozóhoz hasonló kerek sáv."] },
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

var INFO_TABS = [["uj", "🆕 Újdonságok"], ["rol", "Az oldalról"], ["fel", "Felépítés"], ["sze", "Kódszerkesztő"], ["tip", "Tippek, elemzés"], ["tan", "Tanároknak"], ["adat", "Adatok"]];

function infoNew() { try { return !!(window.NEWS && NEWS.length && State.nv !== NEWS[0].v); } catch (e) { return false; } }
function infoDot() { var b = $("infob"); if (b) b.classList.toggle("nw", infoNew()); if (window.menuDot) menuDot(); }

function infoPanel(id) {
  var nT = 0, nQ = 0, c = {};
  GRADES.forEach(function (y) { topics(y).forEach(function (e) { nT++; nQ += e.t.length; }); });
  EX.forEach(function (e) { c[e.g] = (c[e.g] || 0) + 1; });
  if (id === "uj") return NEWS.map(function (n) {
    return '<h3>' + esc(n.t) + ' <small class="mut">· ' + esc(n.d) + "</small></h3><ul>" + n.i.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }).join("");
  if (id === "rol") return "<p>A <b>PyTanuló</b> egy magyar nyelvű, interaktív <b>Python- és algoritmizálás-tanuló oldal</b> középiskolásoknak. A tananyag a 9–11. évfolyam (NAT 2020, középszint) programozási és algoritmizálási részét követi, kiegészítve emelt szintű fakultációval, egy külön <b>🐢 Teknőcgrafika</b> fejezettel és érettségi móddal.</p>" +
    "<p>Minden témában <b>rövid magyarázat, ábra és kipróbálható példa</b> van, utána <b>gyakorló feladatok</b>, a végén pedig <b>programozós feladatok</b>, amelyeket az oldal több tesztadattal ellenőriz. Összesen <b>" + nT + " témát</b> és <b>több mint " + (Math.floor(nQ / 50) * 50) + " feladatot</b> találsz itt.</p>" +
    "<p>Az oldal <b>statikus</b>: nincs bejelentkezés és nincs szerver. A Python <b>a te böngésződben</b> fut (Pyodide), a haladásod pedig ezen az eszközön, a böngésző tárolójában van.</p>" +
    "<h3>Hogyan érdemes használni?</h3><ol><li>Olvasd át a lecke magyarázatát, és próbáld ki a példákat a <b>▶ Kipróbálom</b> gombbal.</li><li>Oldd meg a gyakorló feladatokat, a hibás válaszra kapott tanács segít. Az elrontott feladatokat később a <b>🔁 Ismétlőben</b> gyakorolhatod újra.</li><li>A <b>💻 Programozz!</b> blokkban írd meg a programokat, az <b>✔ Ellenőrzés</b> gomb kipróbálja őket.</li><li>Ha elakadsz, kérj <b>tippet</b>: lépésenként egyre többet árul el a megoldásból.</li><li>Az érettségire készülve használd az <b>🎓 Érettségi módot</b>.</li></ol>" +
    "<h3>Készítők</h3><p>Az oldalt <b>Horváth Bence</b>, a Kalocsai Szent István Gimnázium tanára készítette a Claude AI segítségével. A hibákat és az ötleteket a <b>💬 Visszajelzés</b> gombbal jelezheted.</p>";
  if (id === "fel") return "<h3>Évfolyamok és témák</h3><p>A kezdőlapon a <b>9.</b>, <b>10.</b>, <b>11.</b> évfolyam, az <b>Emelt</b> (emelt szintű fakultáció) és a <b>🐢</b> (Teknőcgrafika) fejezet között válthatsz, és kereshetsz a tananyagban. A témákat <b>☰ Lista</b> vagy <b>🗺️ Térkép</b> nézetben láthatod (telefonon a kereső melletti gomb vált). A térkép a témák egymásra épülését mutatja. Egy téma: magyarázó szakaszok ábrákkal és kódpéldákkal (a <b>▶ Kipróbálom</b> gombbal futtathatók), gyakorló feladatok, majd a <b>💻 Programozz!</b> blokk (ezek nem kötelezők a téma teljesítéséhez, de értékesek), végül a <b>⚔️ témazáró főfeladat</b>. A lecke alján lebegő sáv <b>← Előző</b> / <b>Következő →</b> gombjai léptetnek, a középső gomb a témalistára visz. A lecke címe melletti gombbal visszajelzést küldhetsz.</p>" +
    "<h3>Feladattípusok</h3><ul><li><b>Teszt:</b> válassz a lehetőségek közül (a sorrend minden megnyitáskor más).</li><li><b>Beírós és „Mit ír ki?”:</b> a választ be kell írnod.</li><li><b>💻 Programozós:</b> megírod a programot, az oldal több tesztadattal futtatja.</li><li><b>🐞 Hibakereső:</b> egy hibás programot kell kijavítanod.</li><li><b>🧩 Sorbarendezős:</b> az összekevert sorokat kell jó sorrendbe tenned.</li><li><b>🔍 Nyomkövetési táblázat:</b> kitöltöd, hogyan változnak a változók.</li><li><b>Ábra–kód párosítás:</b> a folyamatábrához a helyes kódot választod.</li></ul>" +
    "<h3>Érettségi mód</h3><p>Valódi vizsgahelyzetet gyakorolhatsz időmérővel, üres szerkesztővel és a hivatalos javítási útmutató logikája szerinti <b>részpontozással</b>. A feladatsorok <b>saját készítésűek</b>, a hivatalos feladatok mintájára (nem másolatok). Három fül van: <b>Középszint</b> (" + (c.e || 0) + " feladatsor, 15 pont), <b>Hosszabb gyakorló</b> (" + (c.h || 0) + ") és <b>Emelt szint</b> (" + (c.m || 0) + " programozási feladat, 50 pont, bemeneti és kimeneti állományokkal). A pontozás a rejtett adatokkal is lefuttatja a programodat, ezért a beégetett kimenet nem ad pontot.</p>" +
    "<h3>Magyarázó dobozok a leckékben</h3><p>A leckékben <b>💡 Kulcsgondolat</b> dobozok foglalják össze egy mondatban a lényeget, a <b>⚠️ Gyakori hiba</b> dobozok pedig megmutatják a leggyakoribb hibaüzeneteket, azt, hogy mit jelentenek emberi nyelven, és hogyan javíthatod őket. A <b>🪜 Lépcsős feladatok</b> egyre kevesebb segítséggel vezetnek el az önálló megoldásig: először csak a hiányzó részeket (<code>___</code>) kell kitölteni, aztán a váz adott, végül egyedül írod meg a programot.</p>" +
    "<h3>Fejléc és menü</h3><p>A fejlécben balról jobbra: a <b>🔥 napi sorozat</b> (ha van), a <b>szintjelző</b> (rákattintva az <b>🏅 Eredmények</b> oldalra jutsz: jelvények, statisztika, kabala, XP-bolt, érettségi próbák), a <b>🎯 napi cél</b>, a <b>🧠 Napi rejtvény</b>, a <b>🔊 hang</b> be- és kikapcsolása, a <b>☀️ téma</b> (világos vagy sötét) és a <b>☰ Menü</b>. A menüben találod a <b>📚 Segédleteket</b> (📖 Szószedet, hibakártyák, 🧾 Puska: a leckék összefoglalói évfolyamonként, nyomtathatóan), a <b>📝 Feladatlap generátort</b>, a <b>📽️ Kivetítős kvízt</b> és az <b>ℹ️ Információt</b>. Az aloldalakról a lap alján lebegő <b>Vissza</b> gombbal léphetsz vissza.</p>" +
    "<h3>🤖 Robot-labirintus</h3><p>A kezdőlapról nyíló játékban a robotot Python-utasításokkal (<code>elore()</code>, <code>balra()</code>, <code>jobbra()</code>, <code>fal_elotte()</code>, <code>felvesz()</code>…, ciklusokkal és elágazásokkal) kell a célba vezetni, közben gyémántokat gyűjtve. A pályák egyre nehezebbek. Minél rövidebb a programod, annál több csillagot kapsz (legfeljebb hármat).</p>" +
    "<h3>🧠 Napi rejtvény</h3><p>Minden nap új, rövid feladat a már tanult anyagból (mindenkinek ugyanaz aznap). A megoldásért XP jár, és a rejtvény-sorozatod is számolódik. A fejléc gombján piros pötty jelzi, ha a mai még nincs meg.</p>" +
    "<h3>🧩 Mini-projektek</h3><p>Kész, működő kis programok (szimulációk, játék, titkosító, rajzok), amelyeket futtathatsz, átírhatsz és bővíthetsz. Mindegyiknél ott a „Ezt próbáld ki” és a „Bővítsd!” lista, és a <b>🔗 Megosztás linkkel</b> gombbal elküldheted a saját változatodat egy barátodnak. A kibővített projekt XP-t és jelvényt ér.</p>" +
    "<h3>Eredmények és motiváció</h3><p>A helyes megoldás <b>XP-t</b> ér (elsőre megoldva bónusz jár), az XP-ből <b>szintek</b> lesznek, a fejlécben a <b>🎯 napi cél</b> és a <b>🔥 napi sorozat</b> mutatja a haladásod. Az <b>Eredmények</b> oldalon a jelvényeket, az érettségi próbák eredményét és a statisztikádat látod. Az elrontott feladatokat a <b>🔁 Ismétlő</b> gyűjti össze. A hangeffektek a fejléc 🔊 gombjával kapcsolhatók be (alapból ki vannak kapcsolva).</p>" +
    "<h3>🐍 Kabala és XP-bolt</h3><p>A kabalád egy kis kígyó, aki a szinteddel együtt fejlődik: tojásból kiskígyó, kígyó, végül Python-guru lesz. A kezdőlapon köszön és jelzi, mennyi van még a napi célig, a feladatoknál néha biztat. Az <b>Eredmények</b> oldalon átnevezheted vagy kikapcsolhatod. Ugyanott nyílik az <b>🛍️ XP-bolt</b>: az összegyűjtött XP-ből színt, fejfedőt és szemüveget vehetsz a kabaládnak, más színűre állíthatod a felületet, vagy <b>🛡️ sorozatmentőt</b> vehetsz, amely egy kihagyott napon megvédi a napi sorozatodat. <b>A vásárlás nem csökkenti a szintedet</b>: a szint az összes valaha szerzett XP-ből számolódik, a bolt csak az elkölthető egyenleget vonja le. Megoldást vagy tippet nem lehet venni.</p>";
  if (id === "sze") return "<h3>Futtatás és bemenet</h3><p>A <b>▶ Futtatás</b> (vagy <kbd>Ctrl</kbd>+<kbd>Enter</kbd>) lefuttatja a programot. Ha a program <code>input()</code>-ot hív, a kért értékeket a szerkesztő alatti <b>Bemenet</b> mezőbe írd, <b>soronként egyet</b>, a program sorban ezeket olvassa be. A konzolon a kérdés után a beolvasott érték is látszik, mint egy valódi futásnál. Ha kevesebb értéket adsz meg, mint amennyit a program kér, érthető hibaüzenetet kapsz.</p>" +
    "<h3>🔍 Lépésenként</h3><p>Soronként végigköveted a programot: kiemeli a következő sort, a változókat <b>dobozokban</b> mutatja (a nevük, az értékük és a típusuk látszik, a most megváltozottak kiemelve, az előző értékükkel), és az addig kiírt szöveget. Léphetsz előre-hátra, vagy a csúszkával ugorhatsz. 400 lépés után megáll.</p>" +
    "<h3>🔮 Előbb tippelek</h3><p>A leckék kipróbálható példáinál a <b>🔮 Előbb tippelek</b> gomb elrejti a megjegyzésekben álló eredményt: először leírod, mit gondolsz, mit ír ki a program, aztán lefuttatod, és az oldal egymás mellett mutatja a tippedet és a valódi kimenetet. Ha eltaláltad, XP jár (példánként egyszer), ha nem, a <b>Nézzük lépésenként</b> gombbal megnézheted, hol tévedtél.</p>" +
    "<h3>↺ Eredeti kód</h3><p>Visszaállítja a feladat kiinduló kódját (a te változatod elvész).</p>" +
    "<h3>🐢 Rajzolás (turtle)</h3><p>A <code>import turtle</code> után a program rajzolhat is: a teknős a vászon közepéről indul, és követi az utasításokat (<code>forward</code>, <code>left</code>, <code>penup</code>, <code>goto</code>, <code>color</code>, <code>begin_fill</code>, <code>circle</code>, <code>dot</code>, <code>write</code> stb.). A rajz a kimenet alatt jelenik meg, <b>újrajátszhatod</b>, és <b>PNG-ként mentheted</b>. Ez a változat a tanult utasításokat tudja, nem a teljes Python-turtle modult.</p>" +
    "<h3>🔗 Megosztás linkkel</h3><p>A Kódszerkesztőben és a mini-projekteknél a <b>🔗 Megosztás linkkel</b> gomb a programodat (és a bemenetet) a link végébe kódolja, így szerver nélkül is megosztható. Aki megnyitja a linket, a Kódszerkesztőben látja a programodat, és próbálkozhat vele, a tiédet nem írja át. Nagyon hosszú program nem fér a linkbe, ilyenkor töltsd le .py fájlként.</p>" +
    "<h3>Hibák magyarázata</h3><p>Ha a program hibával áll le, az oldal <b>magyarul elmagyarázza</b>, mit jelent a hibaüzenet, melyik sorban van a baj, és mit érdemes kipróbálni. Elírt változónévnél javaslatot is tesz.</p>" +
    "<h3>Fájlok</h3><p>A fájlkezelős feladatoknál a megadott fájl létrejön a program mappájában, és a program által írt fájlokat a futtatás után a kimenet alatt megnézheted. A <b>💾 Letöltés</b> gomb .py fájlként letölti a kódodat, a <b>📎 Feltöltés</b> (a Kódszerkesztőben) a saját gépen, például Thonnyban írt programot tölti be a szerkesztőbe.</p>" +
    "<h3>Billentyűk</h3><ul><li><kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd>: behúzás, visszaléptetés</li><li><kbd>Esc</kbd>, majd <kbd>Tab</kbd>: kilépés a szerkesztőből (billentyűzettel is elhagyható)</li><li><kbd>Enter</kbd>: megtartja a behúzást, kettőspont után eggyel mélyebbre lép</li><li><kbd>Ctrl</kbd>+<kbd>Enter</kbd>: futtatás</li><li>Telefonon a szerkesztő alatti <b>gyorsbillentyű-sor</b> a gyakori jeleket (kettőspont, zárójel, idézőjel…) adja, a <b>⇥</b> és <b>⇤</b> gomb behúz, illetve visszaléptet.</li></ul>" +
    "<h3>Korlátok</h3><ul><li>Egy futtatás legfeljebb 5 másodpercig tart, és legfeljebb 20 000 karaktert írhat ki (a végtelen ciklus ellen).</li><li>A szerkesztő sima Python 3.12-t futtat, külső csomagok (például numpy) és internet nélkül.</li><li>Az első futtatáskor a Python (kb. 10 MB) letöltődik; ehhez internet kell, utána gyorsítótárból megy.</li></ul>";
  if (id === "tan") return "<h3>📝 Feladatlap generátor</h3><p>A fejléc <b>☰ Menü</b> gombja alatt található a <b>📝 Feladatlap generátor</b>. Kiválasztod a <b>témákat</b>, a <b>feladattípusokat</b> és a <b>darabszámot</b>, a lap és a megoldókulcs azonnal megjelenik. A <b>Nyomtatás</b> gomb a böngésző nyomtatási ablakát nyitja: ott a <b>Mentés PDF-ként</b> célt választva PDF-fájl készül (a szöveg kijelölhető, a kód színes vagy fekete-fehér).</p>" +
    "<h3>Mit tud?</h3><ul><li><b>Hét feladattípus:</b> tesztkérdés, rövid válasz, kódolvasás („mit ír ki?”), nyomkövetési táblázat, sorbarendezés, hibakeresés, programírás. Mindegyiknél megadod a darabszámot és a pontot.</li>" +
    "<li><b>A és B csoport:</b> a B lap az A lap párhuzamos változata: ugyanazok a feladattípusok és témák, de más számokkal és adatokkal, így nem lehet lesni.</li>" +
    "<li><b>Megoldókulcs:</b> külön oldalakon, jó válaszokkal, magyarázattal, mintamegoldással és programozásnál pontozási javaslattal (logikai egységenként). Kérhetsz csak megoldókulcsot is (tanári példány).</li>" +
    "<li><b>Pontozás:</b> pontszám a feladatok mellett, összpontszám, érdemjegy-táblázat a határok szerint (alapból 40, 55, 70, 85%; átírhatod).</li>" +
    "<li><b>Azonosító:</b> a lap alján látszik. Ugyanazzal az azonosítóval és beállításokkal ugyanaz a lap jön ki, de ha később bővül a feladatbank, a lap változhat, ezért a kész lapot érdemes PDF-ben is elmenteni. Egy típus darabszámát átírva a többi típus feladatai nem változnak.</li>" +
    "<li><b>🔗 Digitális változat:</b> a gombbal linket kapsz, amelyet a tanulóknak küldhetsz (A és B csoportnak külön). A tanuló a lapot az oldalon oldja meg, azonnali ellenőrzéssel (vagy, ha bekapcsolod a „csak a beadás után” kapcsolót, a <b>Beadom</b> gomb után kapja meg az értékelést, addig módosíthatja a válaszait), és a végén látja a pontszámát és az érdemjegyét, amit szövegként elküldhet neked (az oldalnak nincs szervere, ezért az eredményt nem gyűjti). A pontot az <b>elsőre helyes</b> megoldások érik, a tippek nem érhetők el, és a lap nem számít bele a tanuló haladásába. A link a beállításokat tartalmazza, ezért ha később bővül a feladatbank, a lap eltérhet.</li><li><b>Sorrend:</b> típusonként (a tananyag sorrendjében), témánként vagy véletlenszerűen; az <b>Új sorsolás</b> gombbal új lap készül ugyanazokkal a beállításokkal.</li><li><b>Egy feladat cseréje:</b> ha egy feladat nem tetszik, az előnézetben mellette lévő 🔄 gombbal csak azt cserélheted le, a többi marad (a B csoport párja vele együtt változik). A csere a digitális változatba is bekerül.</li><li><b>Folyamatábrás feladat:</b> választhatsz, hogy mindegy, legalább egy legyen, vagy egy se kerüljön a lapra.</li><li><b>Beállítások:</b> cím, alcím, név–osztály–dátum sor, a téma neve a feladat mellett, betűméret, írásterület mérete, fekete-fehér kód, magyarázó feliratok az ábrákon.</li></ul>" +
    "<h3>Honnan jönnek a feladatok?</h3><p>A leckék gyakorló és programozós feladataiból, valamint egy külön <b>feladatlap-bankból</b>, amelyet sablonokból állítunk elő: egy sablon sok változatot ad (más számokkal), a kimenetet és a megoldásokat a program a kód lefuttatásával számolja ki, ezért hibátlanok. Nem kerül a lapra az, ami a képernyőhöz kötött (gombok, szerkesztő) vagy véletlentől függ. Ha egy típusból kevés a feladat, az oldal figyelmeztet.</p>" +
    "<h3>📽️ Kivetítős kvíz</h3><p>A <b>☰ Menü</b> alól indítható, kivetítőre szánt nézet: nagy betűs teszt- és rövid válaszos kérdések a kiválasztott évfolyam témáiból, beállítható kérdésszámmal és időkorláttal. Indítás után a <b>Teljes képernyő</b> gomb (vagy az <kbd>F</kbd> billentyű) csak a kvízfelületet teszi teljes képernyőre. Billentyűk: <kbd>Szóköz</kbd> vagy <kbd>→</kbd> a megoldás, majd a következő kérdés, <kbd>←</kbd> vissza, <kbd>Esc</kbd> kilépés. Eredményt nem tárol.</p>" +
    "<h3>🧾 Puska nyomtatása</h3><p>A Segédletek közötti Puska évfolyamonként összegyűjti a leckék kulcsgondolatait és összefoglalóit. A nyomtatáskor A4-es oldalakra, két hasábba rendeződik úgy, hogy egy téma blokkja sose törjön ketté.</p>";
  if (id === "tip") return "<h3>💡 Lépcsőzetes tippek</h3><p>A 💻 programozós és a 🐞 hibakereső feladatoknál a <b>Tipp</b> gomb mindig a következő szintet nyitja meg:</p><ol><li><b>Tipp</b> a szerzőtől (ha van);</li><li><b>A megoldás szerkezete:</b> hány ciklus, elágazás, kiírás van benne, a megoldás elárulása nélkül;</li><li>hibakeresőnél <b>a hiba helye</b> (melyik sorban van a baj);</li><li><b>A megoldás eleje</b> (hibakeresőnél a javított sorok);</li><li>végül a <b>teljes mintamegoldás</b>.</li></ol><p>Az első szintek ingyenesek. A <b>megoldás elejének</b> vagy a <b>teljes megoldásnak</b> a megnyitása után a feladat még megoldható és XP-t ér, de már nem számít „elsőre” megoldottnak: nincs elsőre-bónusz, és a kombó megszakad. A gomb a megnyitás előtt jelzi ezt.</p>" +
    "<h3>🔎 Kódelemzés</h3><p>Amikor a programod minden teszten átment (és az érettségi módban a beadás után), az oldal átnézi a kódodat, és <b>megjegyzéseket</b> ad. Nem pontoz, nem is kötelező megfogadni, a jó kód gyakran csak szebb vagy rövidebb lehet. Amit figyel:</p><ul><li>felesleges összehasonlítás (<code>== True</code>, <code>len(x) == 0</code>, <code>== None</code>);</li><li>beépített függvény nevének felülírása (<code>sum</code>, <code>list</code>, <code>max</code>…);</li><li>olyan <code>range(len(...))</code>, ahol közvetlenül is bejárható a lista;</li><li>soha fel nem használt változó, kilépés nélküli <code>while True</code>;</li><li>összevonható feltételek, <code>if … return True else return False</code>;</li><li>ismétlődő kódrészlet, túl mély beágyazás;</li><li>összevetés a mintamegoldással: sokkal hosszabb program, több egymásba ágyazott ciklus.</li></ul><p>Amit a mintamegoldás is így csinál, azt nem kifogásolja.</p>";
  if (id === "adat") return "<h3>Hol van a haladásom?</h3><p>A haladásod (megoldott feladatok, XP, jelvények, érettségi eredmények) <b>ebben a böngészőben, ezen az eszközön</b> van, a böngésző helyi tárolójában. Nincs fiók és nincs szerver, ezért <b>másik eszközön vagy böngészőben nem látszik</b>, és ha törlöd a böngésző adatait, elvész. Személyes adatot az oldal nem gyűjt.</p>" +
    "<h3>Offline használat</h3><p>Az alábbi <b>📥 Offline használat</b> gombbal előre letöltheted az oldalt és a Python-futtatót, így internet nélkül is használható (telepíthető alkalmazásként is). Frissítés esetén az oldal internetkapcsolattal automatikusan megújul.</p>" + (window.offBtn ? offBtn() : "") +
    "<h3>Visszajelzés</h3><p>A <b>💬 Visszajelzés</b> gomb minden feladatnál, leckénél és a láblécben ott van. Kiválasztod, miről szól, leírod, és a gép előre összeállítja az üzenetet (a hely, az azonosító, kérésre a kódod). Az oldal szerver nélkül működik, ezért az üzenetet <b>kimásolhatod</b>, és ha a készítő beállította, <b>GitHub-hibajegyként</b> vagy <b>e-mailben</b> is elküldheted.</p>" +
    "<h3>Hozzáférhetőség</h3><p>Az oldal billentyűzettel és képernyőolvasóval is használható, világos és sötét témával, telefonon és gépen egyaránt. A mozgásokat a rendszer „mozgáscsökkentés” beállítása kikapcsolja.</p>";
  return "";
}

function info(tab) {
  reviewMode = false;
  scrollTo(0, 0);
  var cur = tab || (infoNew() ? "uj" : "rol");
  setV(pgCard("info", "ℹ️ Információ", "home()", "Összes téma") +
    '<div class="tabs itabs" role="group" aria-label="Az Információ lapjai">' + INFO_TABS.map(function (t) {
      return '<button id="it_' + t[0] + '" class="' + (t[0] === cur ? "on" : "") + (t[0] === "uj" && infoNew() ? " nw" : "") + '" aria-pressed="' + (t[0] === cur) + '" onclick="infoTab(\'' + t[0] + '\')">' + t[1] + "</button>";
    }).join("") + "</div>" +
    INFO_TABS.map(function (t) { return '<div class="tx ipn" id="ip_' + t[0] + '"' + (t[0] === cur ? "" : " hidden") + ">" + infoPanel(t[0]) + "</div>"; }).join("") +
    '</div>', "nar");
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
  if (NEWS.length && State.nv !== NEWS[0].v) { State.nv = NEWS[0].v; save(); menuDot(); }
  var b = $("it_uj"); if (b) b.classList.remove("nw");
}
