# Hogyan működik? (szerkesztő, játékosítás, offline, akadálymentesség, tesztek)

## A fontosabb globális nevek

A JS-fájlok nem modulok, hanem egy közös globális térben futnak (a betöltési sorrend az `index.html`-ben). A gyakran használt globálisok:

| Név | Fájl | Mire való |
|---|---|---|
| `State` | app.js | a mentett állapot (haladás, XP, jelvények…), a `localStorage` `pyt` kulcsán; a mezői a fájl elején felsorolva |
| `TOPICS` | util.js | a leckék: `TOPICS["9-3"]` = a 9. évfolyam 4. témája (a `js/data/grade*.js` tölti fel) |
| `curGrade` | app.js | a kiválasztott évfolyam (9–12) |
| `GRADES`, `GRADE_NAME`, `GRADE_SHORT` | app.js | az évfolyamok listája, teljes és rövid neve |
| `reviewMode` | app.js | igaz, ha az Ismétlő oldal van nyitva |
| `editors` | runner.js | a megnyitott kódszerkesztők állapota (azonosító → feladat, tesztek) |
| `pyState` | runner.js | a Pyodide betöltése és a futó program |
| `onCorrect()`, `bad()`, `checkInput()` | app.js | helyes / hibás válasz, beírt válasz ellenőrzése |
| `textHtml()`, `highlight()`, `esc()` | util.js | tananyagszöveg → HTML, Python-kód kiemelése, HTML-escape |
| `PROJECTS`, `ERROR_CARDS`, `FLOWCHARTS`, `SHEET_TYPES` | proj.js, hibak.js, flowchart.js, sheet.js | mini-projektek, hibakártyák, ábrák, feladatlap-típusok |

A `State` mezőinek rövid nevei (`State.t`, `State.dg`…) szándékosan maradtak: ezek a diákok böngészőjében mentett adat kulcsai, az átnevezésük migrációt igényelne.

## Python-szerkesztő, nyomkövetés, hibamagyarázat

- Az `input()` a szerkesztő alatti **Bemenet** mezőből olvas (soronként egy érték). Ha a program több értéket kér, mint amennyit megadtál, érthető hibaüzenet jön. (Volt egy kipróbált „élő bemenet” változat is, ahol a konzolban kellett beírni az értéket, de ezt elvetettük.)
- A **Futtatás** a beolvasott értéket is kiírja a kérdés után, új sorban, mint egy valódi konzol; az ellenőrzések és az érettségi pontozás viszont a valódi Python kimenetével (echo nélkül, `live=False`) hasonlítanak.
- A leckék kódpéldái alatt **▶ Kipróbálom** gomb nyitja meg a szerkesztőt (színezett kód, `Tab` / `Shift+Tab` behúzás, `Ctrl+Enter` futtat). Az `input()` a konzolból (vagy az előre megadott bemenetből) olvas.
- A **💻 Programozz!** feladatoknál az **✔ Ellenőrzés** gomb több tesztadattal lefuttatja a programot, és összehasonlítja a kimenetet a várttal (a sorvégi szóköz és az utolsó üres sor nem számít). Siker esetén 15 XP jár, a téma teljesítéséhez nem kötelezők.
- A **📎 Feltöltés** gombbal a tanuló a saját gépén (például Thonnyban) megírt fájlt is betöltheti. A **⌨️ Kódszerkesztő** (a témalistán) szabad programozásra való: bármilyen programot megírhatsz és futtathatsz benne.
- A **🔍 Lépésenként** gomb (Python Tutor-szerűen) soronként végigköveti a programot: kiemeli a következő sort, mutatja a változókat (a most megváltozottak kiemelve) és az addig kiírt szöveget. 400 lépés után megáll.
- Ha a futtatás hibával áll le, a `js/hibak.js` szabálylistája **magyarul elmagyarázza** a hibaüzenetet, kiemeli a hibás sort, elírt változónévnél javaslatot is tesz. Új szabály: az `ERROR_CARDS` tömbbe vegyél fel egy `[reguláris kifejezés, függvény(találat, kód) → [jelentés, tanács]]` elemet.
- A futtatás a [Pyodide](https://pyodide.org) (a böngészőben futó CPython) segítségével történik, első használatkor tölti le (kb. 10 MB). A végtelen ciklus 5 másodperc után leáll, a túl hosszú kimenet is.

## Lépcsőzetes tippek

A `kod` és `hiba` feladatoknál a build `hs` listát készít (`tools/build.py`, `make_hints()`), a lecke oldalán a **Tipp** gomb szintenként nyitja meg (`hintBox`, `hintNext`, `js/app.js`). A szintek: `t` szerzői tipp (a `segitseg` mező; lehet lista is: egy `- elem` sor szintenként), `s` a megoldás szerkezete (az `ast` alapján: hány beolvasás, ciklus, elágazás, kiírás van benne), `l` a hiba helye (csak `hiba`: a hibás és a javított kód különbségéből, `difflib`), `b` a megoldás első fele (`hiba`: a javított sorok; négynél kevesebb soros megoldásnál kimarad), végül `m` a teljes mintamegoldás. A `t`, `s`, `l` szint ingyenes; a `b` és `m` megnyitása elmenti, hogy a feladat segítséggel készült (`State.hu`), megszakítja a kombót, és a megoldáskor nem jár az „elsőre” bónusz. Az állapot (hányadik szintnél tart) csak az oldal megnyitásáig él.

## Kódelemzés

Sikeres ellenőrzés után (és az érettségi beadás után) az oldal stílus- és hatékonysági megjegyzéseket ad. A szabályok a `tools/analyze.py`-ban vannak (`ast` alapú, lambda nélkül), a `tools/build.py` ágyazza be a `js/data/analyzer.js` fájlba, a `pyAnalyze(kód, mintamegoldás)` (`js/runner.js`) a Pyodide-ban futtatja. A visszaadott lista: `{l: sor, k: 'w' | 't', t: szöveg, r: szabály}` (`w` javítandó, `t` tipp), legfeljebb 6 elem. Amit a mintamegoldás is így csinál (azonos szabály), azt nem kifogásolja, így a tananyag saját stílusa nem „hiba”. Szintaktikailag hibás kódra `null` a válasz. Új szabály: egy új blokk a `_check()` függvényben, `rule[0]` új azonosítóval; a `python3 tools/analyze.py fajl.py [minta.py]` parancssorból is kipróbálható.

## Visszajelzés, Információ, Újdonságok

- **💬 Visszajelzés** (`js/feedback.js`): a feladat alatt, a lecke végén, az érettségi feladat alatt és a láblécben. Az ablak kategóriát, szöveget és (szerkesztős feladatnál) a kód csatolását kínálja, és előre összeállítja az üzenetet: hely, azonosító, a feladat szövege, verzió. Az oldal statikus, ezért a küldés a **`js/config.js`** beállításaitól függ: `CFG.repo` (`felhasználó/tároló`) esetén megjelenik a **GitHub-hibajegy** gomb (előre kitöltött új issue), `CFG.mail` esetén az **E-mail** gomb, egyébként csak a **Másolás** gomb marad, és az ablak a `CFG.contact` szövege szerint mondja meg, kinek küldjék el. Ha a kód túl hosszú az URL-hez, kimarad belőle, és a teljes szöveg a vágólapra kerül.
- **ℹ️ Információ** (`js/info.js`): lapok az oldalról, a felépítésről, a szerkesztőről, a tippekről és az elemzésről, az adatokról. Az **Újdonságok** lap a `NEWS` tömbből jön: új bejegyzést a tömb **elejére** írj (`v`, `d`, `t`, `i`: lista HTML-es elemekkel). A legfelső elem `v` értéke kerül a visszajelzésbe, és amíg a diák nem nyitotta meg az Újdonságokat (`State.nv`), a témalistán az **Információ** gombon jelzés látszik, és az oldal az Újdonságok lapon nyílik.
- A tesztkérdések válaszlehetőségeit az oldal megjelenítéskor összekeveri (`optOrder`); ha egy válasz a többire hivatkozik („mind”, „egyik sem”, „a fentiek”), az eredeti sorrend marad. A gombok `data-i` attribútuma az eredeti sorszám.

## Egységes felület

- **Oldalfej** (`js/app.js`: `pgBack`, `pgCard`): minden aloldal a `pgCard("osztály", "Cím", "home()", "Összes téma")` függvénnyel kezdődik. Ez egy pirula alakú **Vissza** gombot (`.pback`) rajzol a tartalom kártyája **fölé** (azon kívül), majd megnyitja a kártyát (`div.card`, a hívó zárja le) a `h2.pgt` címmel. Az `egyseg` teszt ellenőrzi, hogy a Vissza gomb nincs kártyán belül. A beágyazott oldalak (például egy projekt) a szülő oldalukra mutatnak (`projects()`, `exams()`). A lecke telefonos nézetében a `pgBack(…, "jumpback")` adja a gombot (asztali gépen az oldalsó sáv „Összes téma” gombja van). Új aloldalnál ne készíts külön „Vissza a témákhoz” gombot.
- **Méretek** (`css/style.css`, a fájl végén az „Egységes felület” blokk): `--h: 44px` a gombok, fülek és mezők magassága, `--hc: 38px` a fejléc elemeié, `--r: 12px` a sarokgörbület; a pirula forma (999px) a fejléc elemeié és a Vissza gombé. Gombsor: `.acts` (vagy `.rb`, `.trys`); ≤560 px-en két oszlopba rendeződik.
- **Oldalszélesség**: a tartalmi aloldalak `setV(html, "nar")` hívással 980 px szélesek, a leckék és a generátor a teljes szélességet használják. A lábléc mindig az oldal alján van.
- Az `egyseg` teszt (`node run.js --only=egyseg`) három szélességen ellenőrzi az oldalfejet, a Vissza gombok célját, a gombok és a fejléc méretét és a vízszintes túlcsordulást.

## Ikonok (emojik helyett)

Az emojik minden eszközön (Windows, Android, iOS, Linux) másképp néznek ki, ezért az oldal egységes SVG ikonokat mutat helyettük. A forrásban (a `js/*.js` fájlokban és a `tananyag/` szövegeiben) továbbra is emoji áll, a cserét a `js/icons.js` végzi automatikusan: egy `MutationObserver` minden megjelenő szövegben az `EMO` tábla szerint ikonra cseréli az emojit. Kivétel a kód (`pre`, `code`, `textarea`), a program kimenete (`.rout`), az SVG-ábrák, a legördülő listák és a `data-noico` jelű elemek; az attribútumokban (title, aria-label, placeholder) nem cserél. Az ikon a szöveg színét követi (sötét témában is), a jelvényeknél a jelvény szintjének színét kapja. HTML-ből közvetlenül is kérhető: `ico("search")`.

- Az ikonok a [Lucide](https://lucide.dev) készletből valók (ISC licenc, a licencszöveg a `js/icons.js` elején).
- **Új emoji** használata előtt vedd fel a `tools/icons_gen.py` `EMO` táblájába (emoji → Lucide ikonnév), majd futtasd: `npm pack lucide-static && tar xzf lucide-static-*.tgz && python3 tools/icons_gen.py package/icons`. A `python3 tools/build.py --check` hibát jelez, ha valahol ikon nélküli emoji van.
- **Színek:** minden ikon egy színcsoportba tartozik (kék, zöld, borostyán, piros, narancs, lila, türkiz, rózsaszín), ezt a `tools/icons_gen.py` `COLOR` táblája adja meg; ami egyikben sincs (nyilak, menü, vissza), a szöveg színét kapja. A színek a `css/style.css` elején vannak (`--i-blue` …), külön világos és sötét témához. Színes hátterű gombon (kiemelt gomb, kiválasztott fül) az ikon a gomb szövegszínét kapja, a jelvények pedig a szintjük színét. Az oldalcímekben és a kezdőlap gombjain az ikon halvány, saját színű lapkán ül.
- Oldalfej: `pgCard(cls, cím, vissza, felirat, act)`; az `act` a cím melletti kisebb gomb, a `hdBtn(ikon, felirat, onclick, leírás)` készíti (például a lecke Visszajelzés, a Puska Nyomtatás gombja). Az aloldalak Vissza gombja (`#v.sub`, a `setV` teszi rá) minden képernyőméreten lent, középen lebeg, mint a leckék lapozója; a leckéknél az „Összes téma” gomb (dupla nyíl) a lapozón van, az oldalsáv tetején csak a tartalomjegyzéket összecsukó / kinyitó (☰) gomb áll. A Puska nyomtatásakor a blokkok `inline-block` elemek, így egyik böngésző sem vágja ketté őket két lapra.
- Szöveges jelként maradnak (minden eszközön egyformák): → ← ↓ ↑ ↔ ▲ ▼ ▾ ✓ ✗ ✘ ✕ ⇥ ⇤ ◐.
- A logó a `icons/icon-192.png` kép (ugyanaz, mint a telepített alkalmazás ikonja).

## Segédletek, rajzolás, projektek, megosztás

- **Menü** (`js/app.js`, `menu()`): a fejléc ☰ gombja nyitja (Segédletek, Feladatlap generátor, Kivetítős kvíz, Információ). A **Segédletek** (`refs()`, js/ref.js) a Szószedet, a hibakártyák és a Puska közös kiindulópontja, ezek Vissza gombja ide vezet. Az Eredmények a fejléc szintjelzőjéről nyílik. Billentyűzettel is kezelhető (nyilak, Esc), kívülre kattintva bezáródik; az „új” jelzést az `infoNew()` adja (`menuDot()`).
- **Szószedet, hibakártyák, puska** (`js/ref.js`): a `GLOS` (js/data/szotar.js) és a leckék `s[4]` doboztartalma alapján; a Puska a „Összefoglalás” (vagy „Ellenőrzőlista”) szakaszokat és a Kulcsgondolatokat gyűjti évfolyamonként, és nyomtatásra van felkészítve. Nyomtatáskor (`cheatPrint()`, illetve a `beforeprint` eseményre) a `cheatLayout()` a blokkokat egy láthatatlan, A4-es méretű mérőtárolóban lemérve maga osztja oldalakra, oldalanként két hasábba (`#chp`, `.chpp`/`.chpc`), mert a CSS-hasábokat a böngészők nyomtatáskor eltérően tördelik, és egyes böngészők egy blokkot két oldalra vágnak.
- **🔮 Előbb tippelek** (`js/runner.js`: `predOk`, `rnPredict`, `predGo`): csak olyan példára kínálja fel, amely nem olvas bemenetet, nem véletlen, és kiír valamit. A sor végi megjegyzéseket elrejti (`predCode`). A jó tipp példánként egyszer 3 XP (`State.pk`), a számlálók `State.pg` (tippek) és `State.pc` (találatok); jelvény: Jós (5), Látnok (25).
- **Változódobozok** (`rnTr`): a nyomkövető a változókat dobozokban mutatja; a típust az érték szöveges alakjából a `vtype()` találja ki.
- **Teknősgrafika** (`js/turtle.js`): a Pyodide nem tud tkintert, ezért a `turtle` modult egy saját Python-oldali változat adja (`PY_TURTLE`, a `sys.modules`-ba kerül), amely a műveleteket listába gyűjti (`_TUR`); a futás végén a `pyRun` a `_tur_dump()` eredményét `tur` néven adja vissza, a `rnRun` a `turDraw()` függvénnyel vászonra rajzolja (újrajátszás, PNG-mentés). Támogatott: mozgás, fordulás, toll, szín, vastagság, kitöltés, `circle`, `dot`, `write`, `bgcolor`; a `speed`, `tracer`, `done` stb. nem csinálnak semmit. Legfeljebb 40 000 rajzolási lépés. A lambda itt sem használható.
- **Megosztás linkkel** (`rnShare`, `route`): a kód és a bemenet JSON-ként, UTF-8 + base64url kódolással a `#k=` után kerül a linkbe (legfeljebb kb. 7000 karakter). Megnyitáskor a `route()` a Kódszerkesztőt nyitja a programmal, és törli a hash-t.
- **Mini-projektek** (`js/proj.js`, `PROJECTS`): egy projekt `{id, ic, t, k, lv, d, code, sin, draw, steps, plus}`. Új projekt: add egy elemet a `PROJECTS` tömbhöz (a kód legyen kettős idézőjeles és lambdamentes); a teszt (`tests/run.js`, `ujak`) mindegyiket lefuttatja, a rajzosakon vásznat és nem üres képet vár. A „Kibővítettem” gomb egyszer 30 XP-t ad (`State.pj`), jelvények: Alkotó, Műhelymester.
- **Digitális feladatlap** (`js/lap.js`; a `setV(…, "nar lap")` hívás `lapmode` osztályt ad a `body`-nak, ami elrejti a fejlécből a témaváltón kívül minden elemet): a generátor „🔗 Digitális változat” gombja a beállításokat a `#lap=` után kódolja. **Ábrafelirat-kapcsoló** (`fcap` a beállításban, `nc` a linkben): kikapcsolva az `FC_NOCAP` jelző (js/flowchart.js) elhagyja az ábrák halvány magyarázó feliratait (típusnevek, jelmagyarázatok; az igen/nem címkék és a számadatok maradnak), a nyomtatott lapon és a digitális változatban is. **Csak a beadás után mód** (`nf` a linkben, `nofb` a generátor beállításában): a `rans()`, `checkInput()`, `trCheck()`, `pzCheck()`, `rnCheck()` és `lapKim()` ilyenkor nem ellenőriz, csak a választást jelöli (`lapSel`). A válaszokat a **Beadom** gomb értékeli (`lapEvalAll`, a kódos feladatoknál a tesztek futtatásával), utána a lap lezárul (`inert`), és feladatonként ✓ / ✗ jelzés látszik. A tanulói oldalon a `lapOpen()` a generátor `shBuild()` függvényével újra összeállítja a lapot (ugyanaz az azonosító, ugyanaz a lap), a feladatokat a virtuális `TOPICS["0-0"]` témában jeleníti meg a lecke-feladatok megjelenítőivel; az `onCorrect()` és `bad()` ennél a témánál a `lapOk()`/`lapBad()` függvényekhez ágazik, így a haladás, az XP és a jelvények érintetlenek. Tippek nincsenek, pont az elsőre helyes megoldásokért jár. A tanuló a végén szöveges összesítést másolhat; szerver nincs, az eredményt az oldal nem gyűjti.

## Feladatlap generátor (`js/sheet.js`)

A fejléc ☰ menüjének „📝 Feladatlap generátor” eleme nyitja. A beállítások (témák, típusonként darabszám és pont, csoportok, megoldókulcs, betűméret, érdemjegy-határok, azonosító) a böngésző helyi tárolójában (`pyt-lap`) maradnak meg. A lap **szerver nélkül**, a böngészőben áll össze, a PDF-et a böngésző nyomtatási ablaka készíti (`@media print`, A4, `@page`), így a szöveg kijelölhető és semmi nem hagyja el a gépet.

- **Feladatok:** a `TOPICS[...].t` feladataiból és a `WB[...]` bankból (`js/data/lapbank.js`, a feladatlap generátor megnyitásakor tölti be; forrás: `tananyag/feladatlap/`). Papíron nem értelmezhető feladatok (képernyőhöz kötött szöveg, véletlenszámos teszt) kimaradnak (`shOk`). A típust a feladat mezőiből állapítja meg (`shKind`): teszt, rövid válasz, kódolvasás, nyomkövetés, sorbarendezés, hibakeresés, programírás.
- **Kiválasztás:** a beállításokból és az azonosítóból (seed) determinisztikus véletlen (mulberry32), **típusonként külön sorsolva**, ezért egy típus darabszámának változtatása a többi típus feladatait nem keveri át. A témák között körbejár, hogy ne egy témából jöjjön minden. Az azonos sablonú (`sb`) feladatokból lapon egy szerepel.
- **A és B csoport:** a B lap az A lap párja: sablonnál ugyanannak a sablonnak másik változata, egyébként azonos típusú és témájú másik feladat; ha nincs elég feladat, az oldal figyelmeztet. A két csoportban az i. feladat egymásnak felel meg.
- **Megoldókulcs:** teszt jó betűje (a keverés után), elfogadott válaszok, kitöltött nyomkövetési táblázat, sorrend betűkkel, javított program, mintamegoldás és programozásnál pontozási javaslat (bemenet / feldolgozás / kiírás).
- **Egy feladat cseréje:** az előnézetben minden A csoportos feladat mellett 🔄 gomb van (nyomtatáskor nem látszik). A csere a `sheetCfg.rr` objektumba kerül (`"típus:sorszám" → hányszor cserélték`): a hely ugyanazon típus még fel nem használt feladataiból kap új feladatot, a seedből determinisztikusan, és a helyén marad (`x.tk`); a B csoport párja vele együtt változik. A cserék a digitális linkbe is bekerülnek (`rr`), így a tanulók ugyanazt a lapot kapják. Ha a témák, a darabszámok, az azonosító vagy a folyamatábra-beállítás megváltozik, a cserék törlődnek.
- **Folyamatábrás feladat** (`sheetCfg.fc`): „Mindegy”, „Legalább egy” (ha nem jött, egy azonos típusú feladat helyére egy folyamatábrás kerül), „Ne legyen” (`shPool` kihagyja a `FLOWCHARTS` ábrás feladatokat). A linkben `fc`.
- A lap mindig világos, fehér alapú, tehát sötét témában is helyesen nyomtat; „fekete-fehér kód” beállítással a színezés elmarad.

## Motiváció

- **Napi sorozat** (🔥) a fejlécben, **Eredmények** oldal. A játékosítás a `js/game.js` fájlban van, az állapotot a `State` objektum tárolja (mezői a `js/app.js` elején vannak felsorolva).
- **Szintek névvel** (Újonc, Kíváncsi, Felfedező, …, Python-guru): a(z) L. szinthez 25·L·(L−1) XP kell (`level()`, `lvInfo()`). A fejlécben a szint mellett sáv mutatja a haladást (az XP-t a szintgomb tippje, az Eredmények oldal és a jelvények mutatják), mellette pedig egy kis jelző a mai napi célt (🎯 2/3), a szintlépést konfetti és ünneplő kártya jelzi.
- **XP-szerzés**: helyes feladat 10 XP (Programozz! feladat 15), **elsőre helyes** +5, minden 5. egymás utáni elsőre helyes feladatnál (kombó) +10, a nap első feladatán sorozat-bónusz (2 XP × napok, legfeljebb 10), kész téma +25, hibátlan téma (az összes kötelező feladat elsőre) +15, kész évfolyam +100, napi cél +20, ismétlés +5. A feladat mellett lebegő „+N XP” és zöld felvillanás jelenik meg, hibás válasznál a feladat megrázkódik. Az animációk a „mozgáscsökkentés” beállításnál kikapcsolnak.
- **Napi cél** (3, 5 vagy 10 feladat, az Eredmények oldalon állítható). A szint és a napi cél összesítője csak az Eredmények oldalon látszik, a témalistán nem.
- **71 jelvény** három szinten (bronz, ezüst, arany), a még meg nem szerzetteknél haladássáv látszik, az Eredmények oldal pedig a három legközelebbi jelvényt külön kiemeli. Új jelvényt a `BADGES` tömbbe vehetsz fel (`v()`: az aktuális érték, `m`: a szükséges érték, `t`: szint). A jelvényeket a `checkBadges()` osztja ki.
- **🔁 Ismétlő**: a tanuló által elrontott feladatokat gyűjti. Hibátlan megoldásukért 5 XP jár, és kikerülnek a listából.
- **Keresés** a témalista tetején: ékezetfüggetlenül keres a témák és szakaszok szövegében. Egy találatra kattintva a lecke megnyílik, és rögtön a keresett alcímhez ugrik (`openL(év, lecke, szakasz)`).
- **Lebegő lépegetés**: a leckék között a képernyő alján lebegő „← Előző / Következő →” gombok léptetnek (`nav()`, `.fnav`), gépelés közben elbújnak.
- **Ugrás a leckén belül**: asztali nézetben az aktív lecke alatt az oldalsávban megjelenik az alcímek listája (`.toc .sub`, a görgetést követi: `scrollSpy()`), mobilon a lecke tetején egy lenyitható „☰ Ugrás a lecke részeihez” lista (`details.jump`). Az utolsó két elem a „Gyakorló feladatok” és a „💻 Programozz!” blokkra ugrik. A szakaszok azonosítója `sec-<sorszám>`, az ugrást a `jump(id)` végzi, a `lesson(i, goto)` függvény második paramétere pedig egy szakaszra ugrik betöltéskor.
- **💾 Letöltés**: minden szerkesztő eszköztárában van (`rnSave(id)`), a fájl neve `program.py`, feladatnál `feladat_<téma>_<sorszám>.py`.

## Kabala és XP-bolt (`js/mascot.js`)

- **Kabala** (alapneve „Pity”, `State.mn`): SVG-rajz (`mascotSvg(o, cls, label)`), a szintből négy fokozat (`mscStage`: tojás 1., kiskígyó 3., kígyó 6., Python-guru 10. szinttől). Megjelenik a kezdőlap oldalsávjában köszöntéssel (`mscHome()`, telefonon rejtett), az Eredmények oldalon (`mscCard()`: név, be/ki kapcsoló, bolt gomb), és a sarokban rövid buborékkal (`mscSay`, `aria-hidden`, díszítés): helyes válasznál néha (`mscCorrect`, bónusznál mindig), hibánál (`mscWrong`; a 2. hibánál a Tipp gombot ajánlja). A kikapcsolás: `State.mo = 1`. A digitális feladatlapon és a kivetítős kvízben nem szól.
- **XP-bolt** (`shop()`, az Eredmények oldal kabala-kártyájáról): tárgyak a `SHOP` tömbben (kabalaszín `SKINS`, fejfedő, szemüveg, felületszín `ACCENTS`, sorozatmentő). **Az egyenleg = összes XP − elköltött XP** (`coins()`, `State.so.sp`), így a szint (az összes XP-ből) sosem csökken. Állapot: `State.so = {o: {tárgy: dátum}, e: {skin, hat, eye, acc}, sp}`, `State.sb` vásárlások száma. A felületszín a `<html data-acc>` attribútum (`accApply()`, a színek világos és sötét témához a CSS-ben, kontrasztra ellenőrizve).
- **Sorozatmentő** (`State.fz`, legfeljebb 2): a `streak()` élőnek tekinti a sorozatot, ha a kihagyott napok száma (`fzNeed()`) nem több a mentőknél; a következő megoldáskor a `touch()` elhasználja őket (`State.fzu`), és ünnepel.
- Jelvények: Vásárló (első vásárlás), Stílusos (8 tárgy).

## Kalandok: hangok, főfeladat, robot, napi rejtvény, kvíz, térkép

- **Hangeffektek** (`js/sound.js`): alapból kikapcsolva, a fejléc 🔊 gombjával kapcsolható (`sndToggle()`, `sndBtn()`, `pyt-snd`). iOS-en az első érintésnél „feloldja” az AudioContextet (`sndUnlock()`: folytatás + néma hangminta), bekapcsolt hangoknál a `navigator.audioSession.type` „playback”, így a némító kapcsoló sem némítja el (Safari 17+). A hangokat a Web Audio API állítja elő (`SFX` tábla, `sfx("ok")`), hangfájl nincs. Jó / rossz válasz, jelvény, szintlépés, robotlépés, falnak ütközés, kvízóra.
- **Témazáró főfeladat** (`fofeladat` típus vagy `rajz` + `fofeladat: igen`, a feladatban `fo: 1`): a lecke `#fofel` kártyáján, 40 XP, jelvények: Bajnok, Hős, Legendás hős.
- **Teknőcgrafika fejezet** (13-as „évfolyam”): rajzfeladatok (`dr` a mintarajz), ellenőrzés `rnCheckDraw()` → `turCompare()` (js/turtle.js: közös léptékű, 200×150-es raszter, a vonalak lefedettsége 2 képpontos tűréssel, színnel együtt).
- **Robot-labirintus** (`js/robot.js`): `PY_ROBOT` a Python-oldali robot (`elore`, `balra`, `fal_elotte`, `celban`, `felvesz`…), első futtatáskor töltődik be. A `ROBOT_LEVELS` pályái `{id, t, dir, map | maps, d, code, m, tip}`: a térkép sorai `#` fal, `S` start, `G` cél, `*` gyémánt; a `maps` több változat, a programnak mindegyiken célba kell érnie. A `m` mintamegoldás sorainak száma a 3 csillag határa (≤ +3 sor: 2 csillag). Csillagonként 10 XP (`State.rb`), jelvények: Robotpilóta, Labirintusmester, Tökéletes robot. A teszt minden pálya mintamegoldását lefuttatja.
- **Napi rejtvény** (`js/daily.js`): a dátum és az évfolyam hasítójából sorsolt, nem kódolós feladat (mindenkinek ugyanaz). A virtuális `TOPICS["0-1"]` témában jelenik meg; az `onCorrect()`/`bad()` a `dzOk()`/`dzBad()` függvényhez ágazik. 20 XP, elsőre +10; `State.dz` a sorozat. Jelvények: Fejtörő, Rejtvényfejtő, Rejtvénymester.
- **Kivetítős kvíz** (`js/quiz.js`, ☰ menü): tanári, projektoros nézet a teszt- és rövid beírós feladatokból. Beállítás (`pyt-qz`): évfolyam, témák, kérdésszám, időkorlát. Billentyűk: Szóköz/→ megoldás és tovább, ← vissza, F teljes képernyő (csak a kvízfelület, `#v` kerül teljes képernyőre; az oldal elhagyásakor kilép belőle), Esc kilépés. Eredményt nem tárol.
- **Tanulási térkép** (`js/map.js`): a kezdőlapon Lista / Térkép nézet (`pyt-view`; telefonon egyetlen `.vtg` gomb a kereső mellett). Kanyargó ösvény (SVG), kész, aktuális („Itt tartasz”) és mérföldkő (minden 4.) állomásokkal; a feliratok szélessége konténer-egységgel (`cqw`) igazodik.

## Lábléc

Az oldal alján (az `index.html`-ben, `footer.site`) az évszám, a készítő neve (Horváth Bence) és a „Claude AI segítségével készült” felirat látszik. Szerkesztéséhez az `index.html`-ben írd át a szöveget. Ha a lebegő előző/következő gombok alatt a lábléc is látszik, a gombok feljebb csúsznak (`--fb` változó, `js/app.js`), így nem takarják a feliratot.

## Offline használat és telepítés

Az oldal **PWA**: `http(s)://` címen telepíthető a telefonra vagy a gépre („Hozzáadás a kezdőképernyőhöz” / „Telepítés”), és internet nélkül is működik.

- A `sw.js` service worker a saját fájlokat hálózat-először módon tárolja (ha van net, mindig a friss változat jön, így nem kell verziószámot emelni), a Pyodide fájljait pedig gyorsítótár-először módon.
- A témalista **📥 Offline használat** gombja letölti a Pythont is (kb. 10 MB), ezután a futtatás, az ellenőrzés és az érettségi mód is internet nélkül megy. A gomb nélkül is, csak ekkor a Python az első futtatáskor töltődik le.
- Saját szerveren tárolt Pyodide: töltsd le a [Pyodide kiadást](https://github.com/pyodide/pyodide/releases) a `pyodide/` mappába, és az `index.html`-ben a `js/runner.js` elé írd be: `<script>PY_BASE = "pyodide/";</script>`.

## Billentyűzet, mobil, akadálymentesség

- **Billentyűzet:** minden gomb és mező elérhető; „Ugrás a tartalomra” hivatkozás; látható fókuszkeret; oldalváltás után a fókusz a tartalomra kerül, és az oldalcím frissül. A szerkesztőben a `Tab` behúzást ad, de az **`Esc`, majd `Tab`** kilép a szerkesztőből, így nem csapda. A sorrendbe rakós feladatban a ▲▼ gombok billentyűzettel használhatók, a hely változását felolvasható állapotüzenet jelzi.
- **Képernyőolvasó:** a visszajelzések (`aria-live`), az ábrák leírása, a nyomkövetési táblázat cellacímkéi, a gombok neve megadva.
- **Kontraszt:** a színek mindkét témában megfelelnek a WCAG AA szintnek (4,5:1), a tesztek axe-ellenőrzéssel őrzik. A `prefers-reduced-motion` beállítást az oldal követi.
- **Mobil kódbevitel:** érintőképernyőn a szerkesztő alatt gyorsbillentyű-sor jelenik meg (behúzás, visszaléptetés, `:`, `( )`, `[ ]`, `" "`, `=`, `==`, `#`, műveleti jelek, `_`, `{ }`). A zárójel- és idézőjelpár közé teszi a kurzort, kijelölt szöveget körbevesz. A beszúrások a Ctrl+Z / visszavonás gombbal visszavonhatók; a szerkesztő betűmérete telefonon 16 px, így az iOS nem nagyít rá.

## Tesztek és GitHub Actions

```
python3 tools/build.py --check          # a js/data/ a forrásfájlokból készült-e
cd tests && npm install && npx playwright install chromium && npm test
```

A `tests/run.js` egy valódi böngészőben (Playwright, a Pyodide a `tests/node_modules`-ból jön, internet nem kell) végigpróbálja az oldalt: minden téma minden feladatát megoldja a felületen át (teszt, beírós, kódolós, hibakereső, sorbarendezős, nyomkövetési táblázat), minden érettségi feladatsort kipróbál (a mintamegoldás teljes pontot kap, az üres kezdőkód és a „beégetett” kimenet nem; az adat tetszőleges tördelése működik; a feladatlapon nincs táblázat és részpontszám), ellenőrzi a szerkesztő billentyűit és a telefonos gyorsbillentyűket, a nyomkövetőt és a hibamagyarázót, a konzolhibákat, a vízszintes görgetést és az oldalsávos/kétoszlopos elrendezést 1440, 1180, 1024, 768 és 390 px szélességen, és lefuttatja az **axe** akadálymentességi ellenőrzést mindkét témában. Résztesztek: `npm test -- --only=feladat,erettsegi,axe` (további nevek: `adat`, `nyomkoveto`, `szerkeszto`, `tippek`, `elemzes`, `visszajelzes`, `info`, `elrendezes`, `navigacio`, `jatek`).

A tesztek felépítése: a `tests/run.js` a közös rész (helyi webszerver, böngésző, az oldal megnyitása, a `bad()` / `section()` segédfüggvények, a konzolhibák gyűjtése), a résztesztek pedig a `tests/t/` mappában vannak, témánként egy fájl (`01-adat.js`, `02-feladat.js`, …, `16-jatek.js`). A fájlnév sorszáma adja a futás sorrendjét, a sorszám utáni rész a résztest neve (`--only=` kapcsoló). Mindegyik egy `async function (T)` függvényt exportál, a `T` objektumban kapja meg a közös dolgokat (`page`, `ctx`, `browser`, `base`, `bad`, `section`, `AXE`, `fs`, `path`, `ROOT`). A résztesztek ugyanazon az oldalon, egymás után futnak, és néhány az előzőek állapotára épít (például a `16-jatek` a korábban megoldott feladatokra), ezért egy részteszt önmagában futtatva is működik, de a sorrendjüket ne cseréld fel. Új részteszt: új fájl a `tests/t/` mappában, a megfelelő sorszámmal.

A `.github/workflows/test.yml` minden feltöltésnél (push) és pull requestnél lefuttatja a fenti két ellenőrzést, így egy elrontott feladat vagy elfelejtett `build.py` futtatás azonnal kiderül.

## Mentett haladás

A böngésző `localStorage`-ában a `pyt` (XP, megoldott és elrontott feladatok, sorozat, jelvények, érettségi eredmények; a témák és feladatok stabil azonosítóval, például `9/szamlalos-ciklus` és `9/szamlalos-ciklus/6`, lásd [tananyag.md](tananyag.md); a felület a `tkey()`, `qkey()`, `tpos()`, `qpos()` függvényekkel vált a sorszámos hely és a stabil kulcs között, `js/app.js`), a `pyt-th` (téma), a `pyt-off` (offline előtöltés) és a `pyt-exc-<azonosító>` (az érettségi mód mentett kódja) kulcs alatt tárolódik. Törléséhez a böngésző fejlesztői eszközeiben töröld ezeket a kulcsokat.

### Fejléc

A szintjelző (`#lv`, a `updateHeader` tölti) három részből áll: kör a szint számával, a „Szint N” felirat a sávval (a gomb maradék szélességét tölti ki) és a hátralévő XP (`x/y XP`). Telefonon (≤ 560 px) saját, teljes szélességű sort kap, alatta a sorozat, a napi cél, a menü és a téma gomb. A téma gomb (`#th`, `themeBtn`) egy nap és egy hold ikont tartalmaz; hogy melyik látszik, azt a CSS dönti el a `data-theme` és a `prefers-color-scheme` alapján, a felirat pedig azt mondja, mire vált.
