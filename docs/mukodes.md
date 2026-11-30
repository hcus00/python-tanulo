# Hogyan működik? (szerkesztő, játékosítás, offline, akadálymentesség, tesztek)

## Python-szerkesztő, nyomkövetés, hibamagyarázat

- Az `input()` a szerkesztő alatti **Bemenet** mezőből olvas (soronként egy érték). Ha a program több értéket kér, mint amennyit megadtál, érthető hibaüzenet jön. (Volt egy kipróbált „élő bemenet” változat is, ahol a konzolban kellett beírni az értéket, de ezt elvetettük.)
- A **Futtatás** a beolvasott értéket is kiírja a kérdés után, új sorban, mint egy valódi konzol; az ellenőrzések és az érettségi pontozás viszont a valódi Python kimenetével (echo nélkül, `live=False`) hasonlítanak.
- A leckék kódpéldái alatt **▶ Kipróbálom** gomb nyitja meg a szerkesztőt (színezett kód, `Tab` / `Shift+Tab` behúzás, `Ctrl+Enter` futtat). Az `input()` a konzolból (vagy az előre megadott bemenetből) olvas.
- A **💻 Programozz!** feladatoknál az **✔ Ellenőrzés** gomb több tesztadattal lefuttatja a programot, és összehasonlítja a kimenetet a várttal (a sorvégi szóköz és az utolsó üres sor nem számít). Siker esetén 15 XP jár, a téma teljesítéséhez nem kötelezők.
- A **📎 .py betöltése** gombbal a tanuló a saját gépén (például Thonnyban) megírt fájlt is betöltheti. A **⌨️ Kódszerkesztő** (a témalistán) szabad programozásra való: bármilyen programot megírhatsz és futtathatsz benne.
- A **🔍 Lépésenként** gomb (Python Tutor-szerűen) soronként végigköveti a programot: kiemeli a következő sort, mutatja a változókat (a most megváltozottak kiemelve) és az addig kiírt szöveget. 400 lépés után megáll.
- Ha a futtatás hibával áll le, a `js/hibak.js` szabálylistája **magyarul elmagyarázza** a hibaüzenetet, kiemeli a hibás sort, elírt változónévnél javaslatot is tesz. Új szabály: a `HB` tömbbe vegyél fel egy `[reguláris kifejezés, függvény(találat, kód) → [jelentés, tanács]]` elemet.
- A futtatás a [Pyodide](https://pyodide.org) (a böngészőben futó CPython) segítségével történik, első használatkor tölti le (kb. 10 MB). A végtelen ciklus 5 másodperc után leáll, a túl hosszú kimenet is.

## Lépcsőzetes tippek

A `kod` és `hiba` feladatoknál a build `hs` listát készít (`tools/build.py`, `make_hints()`), a lecke oldalán a **Tipp** gomb szintenként nyitja meg (`hintBox`, `hintNext`, `js/app.js`). A szintek: `t` szerzői tipp (a `segitseg` mező; lehet lista is: egy `- elem` sor szintenként), `s` a megoldás szerkezete (az `ast` alapján: hány beolvasás, ciklus, elágazás, kiírás van benne), `l` a hiba helye (csak `hiba`: a hibás és a javított kód különbségéből, `difflib`), `b` a megoldás első fele (`hiba`: a javított sorok; négynél kevesebb soros megoldásnál kimarad), végül `m` a teljes mintamegoldás. A `t`, `s`, `l` szint ingyenes; a `b` és `m` megnyitása elmenti, hogy a feladat segítséggel készült (`S.hu`), megszakítja a kombót, és a megoldáskor nem jár az „elsőre” bónusz. Az állapot (hányadik szintnél tart) csak az oldal megnyitásáig él.

## Kódelemzés

Sikeres ellenőrzés után (és az érettségi beadás után) az oldal stílus- és hatékonysági megjegyzéseket ad. A szabályok a `tools/analyze.py`-ban vannak (`ast` alapú, lambda nélkül), a `tools/build.py` ágyazza be a `js/data/analyzer.js` fájlba, a `pyAnalyze(kód, mintamegoldás)` (`js/runner.js`) a Pyodide-ban futtatja. A visszaadott lista: `{l: sor, k: 'w' | 't', t: szöveg, r: szabály}` (`w` javítandó, `t` tipp), legfeljebb 6 elem. Amit a mintamegoldás is így csinál (azonos szabály), azt nem kifogásolja, így a tananyag saját stílusa nem „hiba”. Szintaktikailag hibás kódra `null` a válasz. Új szabály: egy új blokk a `_check()` függvényben, `rule[0]` új azonosítóval; a `python3 tools/analyze.py fajl.py [minta.py]` parancssorból is kipróbálható.

## Visszajelzés, Információ, Újdonságok

- **💬 Visszajelzés** (`js/feedback.js`): a feladat alatt, a lecke végén, az érettségi feladat alatt és a láblécben. Az ablak kategóriát, szöveget és (szerkesztős feladatnál) a kód csatolását kínálja, és előre összeállítja az üzenetet: hely, azonosító, a feladat szövege, verzió. Az oldal statikus, ezért a küldés a **`js/config.js`** beállításaitól függ: `CFG.repo` (`felhasználó/tároló`) esetén megjelenik a **GitHub-hibajegy** gomb (előre kitöltött új issue), `CFG.mail` esetén az **E-mail** gomb, egyébként csak a **Másolás** gomb marad, és az ablak a `CFG.contact` szövege szerint mondja meg, kinek küldjék el. Ha a kód túl hosszú az URL-hez, kimarad belőle, és a teljes szöveg a vágólapra kerül.
- **ℹ️ Információ** (`js/info.js`): lapok az oldalról, a felépítésről, a szerkesztőről, a tippekről és az elemzésről, az adatokról. Az **Újdonságok** lap a `NEWS` tömbből jön: új bejegyzést a tömb **elejére** írj (`v`, `d`, `t`, `i`: lista HTML-es elemekkel). A legfelső elem `v` értéke kerül a visszajelzésbe, és amíg a diák nem nyitotta meg az Újdonságokat (`S.nv`), a témalistán az **Információ** gombon jelzés látszik, és az oldal az Újdonságok lapon nyílik.
- A tesztkérdések válaszlehetőségeit az oldal megjelenítéskor összekeveri (`optOrder`); ha egy válasz a többire hivatkozik („mind”, „egyik sem”, „a fentiek”), az eredeti sorrend marad. A gombok `data-i` attribútuma az eredeti sorszám.

## Motiváció

- **Napi sorozat** (🔥) a fejlécben, **Eredmények** oldal. A játékosítás a `js/game.js` fájlban van, az állapotot az `S` objektum tárolja (mezői a `js/app.js` elején vannak felsorolva).
- **Szintek névvel** (Újonc, Kíváncsi, Felfedező, …, Python-guru): a(z) L. szinthez 25·L·(L−1) XP kell (`level()`, `lvInfo()`). A fejlécben a szint mellett sáv mutatja a haladást (az XP-t a szintgomb tippje, az Eredmények oldal és a jelvények mutatják), mellette pedig egy kis jelző a mai napi célt (🎯 2/3), a szintlépést konfetti és ünneplő kártya jelzi.
- **XP-szerzés**: helyes feladat 10 XP (Programozz! feladat 15), **elsőre helyes** +5, minden 5. egymás utáni elsőre helyes feladatnál (kombó) +10, a nap első feladatán sorozat-bónusz (2 XP × napok, legfeljebb 10), kész téma +25, hibátlan téma (az összes kötelező feladat elsőre) +15, kész évfolyam +100, napi cél +20, ismétlés +5. A feladat mellett lebegő „+N XP” és zöld felvillanás jelenik meg, hibás válasznál a feladat megrázkódik. Az animációk a „mozgáscsökkentés” beállításnál kikapcsolnak.
- **Napi cél** (3, 5 vagy 10 feladat, az Eredmények oldalon állítható). A szint és a napi cél összesítője csak az Eredmények oldalon látszik, a témalistán nem.
- **53 jelvény** három szinten (bronz, ezüst, arany), a még meg nem szerzetteknél haladássáv látszik, az Eredmények oldal pedig a három legközelebbi jelvényt külön kiemeli. Új jelvényt a `BADGES` tömbbe vehetsz fel (`v()`: az aktuális érték, `m`: a szükséges érték, `t`: szint). A jelvényeket a `checkBadges()` osztja ki.
- **🔁 Ismétlő**: a tanuló által elrontott feladatokat gyűjti. Hibátlan megoldásukért 5 XP jár, és kikerülnek a listából.
- **Keresés** a témalista tetején: ékezetfüggetlenül keres a témák és szakaszok szövegében. Egy találatra kattintva a lecke megnyílik, és rögtön a keresett alcímhez ugrik (`openL(év, lecke, szakasz)`).
- **Lebegő lépegetés**: a leckék között a képernyő alján lebegő „← Előző / Következő →” gombok léptetnek (`nav()`, `.fnav`), gépelés közben elbújnak.
- **Ugrás a leckén belül**: asztali nézetben az aktív lecke alatt az oldalsávban megjelenik az alcímek listája (`.toc .sub`, a görgetést követi: `spy()`), mobilon a lecke tetején egy lenyitható „☰ Ugrás a lecke részeihez” lista (`details.jump`). Az utolsó két elem a „Gyakorló feladatok” és a „💻 Programozz!” blokkra ugrik. A szakaszok azonosítója `sec-<sorszám>`, az ugrást a `jump(id)` végzi, a `lesson(i, goto)` függvény második paramétere pedig egy szakaszra ugrik betöltéskor.
- **💾 Mentés .py fájlba**: minden szerkesztő eszköztárában van (`rnSave(id)`), a fájl neve `program.py`, feladatnál `feladat_<téma>_<sorszám>.py`.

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

A `.github/workflows/test.yml` minden feltöltésnél (push) és pull requestnél lefuttatja a fenti két ellenőrzést, így egy elrontott feladat vagy elfelejtett `build.py` futtatás azonnal kiderül.

## Mentett haladás

A böngésző `localStorage`-ában a `pyt` (XP, megoldott és elrontott feladatok, sorozat, jelvények, érettségi eredmények), a `pyt-th` (téma), a `pyt-off` (offline előtöltés) és a `pyt-exc-<azonosító>` (az érettségi mód mentett kódja) kulcs alatt tárolódik. Törléséhez a böngésző fejlesztői eszközeiben töröld ezeket a kulcsokat.
