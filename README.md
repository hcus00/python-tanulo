# 🐍 PyTanuló

Magyar nyelvű, interaktív **Python- és algoritmizálás-tanuló oldal** középiskolásoknak (9–11. évfolyam, NAT2020), emelt szintű fakultációval és érettségi móddal. Leckék, magyarázó ábrák, önellenőrző és programozós feladatok, beépített Python-szerkesztő, XP, jelvények.

Statikus oldal: sima HTML, CSS és JavaScript, **nincs szerver és nincs telepítendő csomag**. A Pythont a böngészőben futtatja ([Pyodide](https://pyodide.org)), a haladást a böngésző `localStorage`-ában tárolja.

## Mit tud?

| | |
| --- | --- |
| **Tananyag** | 9., 10., 11. évfolyam és emelt szintű fakultáció (18 fejezet), összesen több mint 650 feladat, plusz a feladatlap-bank |
| **Feladattípusok** | teszt, beírós, „Mit ír ki?”, programozós (több tesztadattal ellenőrizve), hibakereső, sorbarendezős, nyomkövetési táblázat, ábra–kód párosítás |
| **Kódszerkesztő** | színezett kód, `input()` a Bemenet mezőből, lépésenkénti nyomkövetés (a változók dobozokban), magyar hibamagyarázat, `.py` mentés és betöltés, fájlkezelés, **teknősgrafika** (`turtle`, PNG-mentéssel), **megosztás linkkel** |
| **Tanulást segítő elemek** | 💡 Kulcsgondolat és ⚠️ Gyakori hiba dobozok a leckékben, 🪜 lépcsős feladatok, 🔮 tippelés futtatás előtt, **Szószedet**, **Hibakártyák**, nyomtatható **Puska**, 11 **mini-projekt** |
| **Segítség** | lépcsőzetes tippek (szerkezet → hiba helye → megoldás eleje → teljes megoldás), **kódelemzés** sikeres megoldás után, **visszajelzés** gomb |
| **Érettségi mód** | *Középszint*: 14 feladatsor (15 pont) időmérővel; *Emelt szint*: 5 programozási feladat (50 pont) bemeneti és kimeneti fájlokkal; pontozás a hivatalos javítási útmutatók logikai egységei szerint |
| **Tanároknak** | **Feladatlap generátor**: téma, feladattípus és darabszám szerint nyomtatható feladatlap és megoldókulcs (A/B csoport, pontozás, érdemjegy-táblázat), PDF-be menthető, vagy **digitális változatként linkkel** kiosztható; a lecke-feladatok mellett több mint 530 sablonból készült feladatból válogat |
| **Motiváció** | szintek, XP, napi cél, napi sorozat, 53 jelvény, ünneplő animációk, ismétlő az elrontott feladatokhoz |
| **Egyebek** | **Információ** oldal újdonságokkal, világos/sötét téma, telefonbarát, billentyűzettel és képernyőolvasóval használható, offline is működik (PWA) |

## Kipróbálás

**Gépen**

```
python3 -m http.server 8000
```

Majd nyisd meg: <http://localhost:8000>. (Az `index.html` dupla kattintásra is megnyílik, de a Python-futtatás, az offline mód és a telepíthetőség `http(s)://` címet igényel.)

**GitHub Pages**

1. Töltsd fel a mappa tartalmát egy repóba (az `index.html` a gyökérben legyen).
2. *Settings → Pages → Build and deployment → Deploy from a branch*, ág: `main`, mappa: `/ (root)`.
3. Pár perc múlva az oldal a `https://<felhasználó>.github.io/<repó>/` címen elérhető.

A generált `js/data/*.js` fájlokat is fel kell tölteni (a GitHub Pages nem futtat buildet).

## Mappák

```
index.html, css/, js/       az oldal (a js/data/ GENERÁLT, ne szerkeszd)
tananyag/                   a tananyag szöveges forrásai (ezt szerkeszd)
  9/ 10/ 11/ emelt/           leckék, témánként egy fájl
  erettsegi/                  középszintű érettségi feladatsorok (+ hosszu/, emelt/)
  feladatlap/                 a feladatlap generátor bankja (sablonos feladatok, lásd docs/tananyag.md)
  szotar.txt                  a szószedet (kifejezés | meghatározás | téma)
tools/build.py              a tananyag/ mappából legenerálja a js/data/*.js fájlokat (gyorsítótárral, párhuzamosan)
tools/analyze.py            a kódelemzés szabályai (a build beágyazza a böngészőbe)
tools/lektor.py             tartalmi ellenőrzés a tananyaghoz (stílus, következetesség)
tools/icons_gen.py          a js/icons.js előállítása (emoji -> Lucide ikon tábla)
tests/                      automatikus böngészős tesztek (Playwright): run.js (közös rész), t/ (témánként egy fájl)
docs/                       részletes dokumentáció
sw.js, manifest.webmanifest, icons/    offline használat, telepíthető alkalmazás
.github/workflows/          GitHub Actions: tesztek minden feltöltésnél
```

A `js/` fájljai: `config.js` (**beállítások**: GitHub-tároló és e-mail a visszajelzéshez), `app.js` (témalista, leckék, haladás, tippek), `migrate.js` (a mentett haladás átírása régi változatokról), `runner.js` (Python-futtató és szerkesztő), `exam.js` (érettségi mód), `game.js` (játékosítás), `feedback.js` (visszajelzés ablak), `info.js` (Információ oldal és **Újdonságok**), `flowchart.js` (SVG ábrák), `hibak.js` (hibaüzenet-magyarázó), `sheet.js` (feladatlap generátor), `lap.js` (digitális feladatlap), `ref.js` (szószedet, hibakártyák, puska), `proj.js` (mini-projektek), `turtle.js` (teknősgrafika), `util.js` (segédfüggvények), `icons.js` (SVG ikonok az emojik helyett, generált: `tools/icons_gen.py`).

## A tananyag bővítése

1. Írd át vagy add hozzá a szöveges fájlt a `tananyag/` mappában (a fájlnév sorszámmal kezdődik, ez adja a sorrendet).
2. Futtasd a projekt gyökeréből (csak Python 3.12+ kell, külső csomag nélkül):
   ```
   python3 tools/build.py
   ```
   A szkript legenerálja az oldal adatfájljait, és **lefuttatja az összes mintamegoldást**: a feladatok várt kimenetét ebből számolja, hibás feladatnál hibaüzenettel megáll. Az új feladatoknak stabil azonosítót (`id:`) ad, ezt visszaírja a forrásfájlba. A futtatások eredményét gyorsítótárazza, így egy újabb build csak pár másodperc.
   A fejezetek szabadon átszámozhatók, a feladatok átrendezhetők: a diákok haladása a stabil azonosítókhoz kötődik (lásd [docs/tananyag.md](docs/tananyag.md)).
3. Nyisd meg az oldalt, próbáld ki, majd töltsd fel a módosított forrásokat és a generált `js/data/` fájlokat.

A formátumok leírása a dokumentációban van:

- [**docs/tananyag.md**](docs/tananyag.md): leckék és feladattípusok formátuma, új ábra, fejezetek átrendezése
- [**docs/erettsegi.md**](docs/erettsegi.md): érettségi feladatsorok (közép- és emelt szint) formátuma és pontozása
- [**docs/mukodes.md**](docs/mukodes.md): szerkesztő, játékosítás, offline működés, akadálymentesség, mentett adatok

## Beállítások és újdonságok

- **Visszajelzés:** a `js/config.js` fájlban add meg a GitHub-tárolót (`repo: "felhasználó/tároló"`) és/vagy az e-mail-címet (`mail`; kódolva, hogy a robotok ne gyűjthessék be: `python3 tools/mail_enc.py cim@pelda.hu`, a kiírt `x:…` szöveget írd be). Ha egyik sincs megadva, a diák az előre összeállított üzenetet kimásolhatja, és elküldheti neked.
- **Újdonságok:** a `js/info.js` elején lévő `NEWS` tömb elejére írj új bejegyzést; a diákoknak az **Információ** gombon „új” jelzés látszik, amíg meg nem nézik.

## Tesztek

```
python3 tools/build.py --check                              # a js/data/ egyezik-e a forrásokkal; sw.js, Pyodide-verzió, ikonok, CSS rendben van-e
python3 tools/lektor.py                                     # tartalmi ellenőrzés (--strict: hibakóddal lép ki hibánál)
cd tests && npm install && npx playwright install chromium && npm test
```

A teszt egy valódi böngészőben végigmegy az oldalon: minden feladatot megold a felületen át, minden érettségi feladatsort kipróbál, ellenőrzi az elrendezést telefon- és asztali méreten, és lefuttatja az axe akadálymentességi vizsgálatot. Résztesztek: `npm test -- --only=feladat,erettsegi,axe`. A GitHub Actions ugyanezt futtatja minden feltöltéskor (`.github/workflows/test.yml`).

## Technikai megjegyzések

- A Pyodide (kb. 10 MB) az első futtatáskor töltődik le a CDN-ről; a **📥 Offline használat** gomb előre letölti. Saját szerveren is tárolható, lásd [docs/mukodes.md](docs/mukodes.md).
- A haladás a böngészőben (`localStorage`) van, nincs bejelentkezés és szerveroldali tárolás.
- Nincs build-lépés a futtatáshoz, nincs keretrendszer és nincs külső JavaScript-könyvtár.

## Készítők

Készítette **Horváth Bence**, a Claude AI segítségével.
