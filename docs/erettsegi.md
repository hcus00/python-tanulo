# Érettségi mód

A **🎓 Érettségi mód** a digitális kultúra érettségi gyakorlati vizsgájának 5. feladatához (algoritmizálás és programozás, 15 pont) hasonló feladatsorokat ad. Az **Emelt szint** lapon az emelt szintű vizsga programozási feladatához (50 pont) hasonló, fájlkezelést is igénylő feladatok vannak (lásd lejjebb). A feladatok egy-egy történetre épülnek, és szándékosan nem nevezik meg a programozási tételt: a leírásból kell felismerni.

Három csoport van, három mappában (a fájlnév sorszáma az `erettsegi/` mappákon át egyedi):

- **Érettségi típusú feladatsorok** (`tananyag/erettsegi/`, jelenleg 07–14): 30 perc, 3–5 rövid részfeladat, a mintamegoldás legfeljebb kb. 30 sor. A 2022–2026-os középszintű érettségik 5. feladatainak felépítését és nehézségét követik (egy rövid történet, az első részfeladat az adatok eltárolása vagy bekérése, utána 2–3 egyszerű algoritmus: összegzés, számlálás, szélsőérték az első előfordulás helyével, szomszédos elemek vizsgálata, egyszerű szimuláció, ciklus megállási feltétellel), de saját történetekkel és adatokkal.
- **Hosszabb gyakorló feladatsorok** (`tananyag/erettsegi/hosszu/`, 01–06): az eredeti, terjedelmesebb (6 részfeladatos) sorok, 60 perc. Ugyanúgy működnek, csak a listában külön szakaszban állnak.
- **Emelt szintű feladatok** (`tananyag/erettsegi/emelt/`, 21–25): lásd lejjebb. Külön lapon (Emelt szint) állnak.

**Pontozás logikai egységenként** (a hivatalos javítási útmutatók szerint): a 15 pont szempontokra oszlik, ezért részpontok járnak. A hivatalos útmutatók általános pontjainak (a program létezése, képernyőüzenetek) megfelelője itt az **Általános** rész (2 pont: a program hiba nélkül lefut a mintával, és legalább egy részfeladat kiírása a minta szerinti, a részfeladat sorszáma alatt). Ezen kívül: az adatok eltárolása (2 pont, ha a feladat adatot ad meg), a bekérés felirata (ha a mintában van), és részfeladatonként a számok helyessége a mintára és más adatokra, valamint a feliratok. A beadás után szempontonként ✔/✘ látszik a pontokkal. A kimenet összehasonlításakor a kis- és nagybetű, az írásjelek és a számok írásmódja (`3.50` = `3.5`) nem számít; a bekérés szövege külön gyűjtődik, ezért nem rontja el a kimenet összevetését.

- **Üres szerkesztővel indul** a diák. Ha a feladat adatokat ad meg (névsor, pontszámok…), azokat egyszerűen felsorolja (`Címke: elem, elem, …`), a diák dönti el, milyen adatszerkezetben és milyen néven tárolja őket (a feladat szövege nem árul el változónevet, függvényt vagy adatszerkezetet). Ha a program bemenetet olvas, a mintát a **Bemenet** mezőbe kell felvinnie (a mező csak akkor látszik, ha a feladat olvas be adatot). Beadáskor a pontozás a feladat saját tesztadataival fut, a diák kézi bemenetétől függetlenül;
- a feladatok **számozott pontokba szedve** állnak a feladatlapon, a pontszám **nem látszik** (csak az összes pont). A szempontonkénti részpontokat és a hibák magyarázatát a **beadás után** mutatja az oldal, mint az éles vizsgán az értékelés;
- asztali nézetben a **feladatlap bal oldalon, a szerkesztő jobb oldalon** áll, telefonon egymás alatt;
- a megoldásnak bármilyen adatra működnie kell: beadáskor a program **rejtett tesztekkel** (más bemenettel, más adatokkal, rögzített véletlen sorozattal) is lefut. A feladatban megadott adatokat a diák kódjában az oldal az **értékük alapján** találja meg és cseréli le (nem számít a változó neve, a tördelés és az sem, hogy külön listákban, soronként (lista vagy rekord soronként) vagy szótárban tárolja őket). Ha egy adatoszlopot nem ismer fel (például szövegből vágja szét), a rejtett adatos tesztet kihagyja, és ezt külön jelzi (az ettől függő szempontokra ilyenkor nem jár pont, a mintára jó szempontokra igen);
- minden eredmény elé külön sorba kell írni, hogy `N. feladat`, utána az eredmény, a minta kimenete szerint (az `N. feladat: eredmény` egy sorban is elfogadott);
- a százalék alapján megmondja, melyik jegynek felel meg az eredmény (25 / 40 / 60 / 80%);
- időmérő (az ajánlott időkeret a feladatsoron áll, más is választható), lejártakor automatikus beadás; a lejárt idő utáni próbálkozás már nem számít a legjobb eredménybe;
- opció: **ékezet nélküli kimenet is elfogadható**, ahogy az érettségin;
- a beírt kód a böngészőben mentődik, a legjobb eredmények és a jelvények az Eredmények oldalon látszanak.

A feladatsorok forrása a `tananyag/erettsegi/NN-nev.txt`:

```
# Mozgáskihívás
ido: 30
leiras: |
  A feladat története (HTML jelölők használhatók). Az adatokat külön mutatja az oldal.
adat: |
  nevek = ["Anna", "Bence", "Csilla"]
  percek = [185, 90, 150]
cimkek:
- Résztvevők
- Heti mozgásidő (perc)
reszek:
- 2 || Írd ki, hányan teljesítették a kihívást! (pont || a részfeladat szövege)
- 3 || Kérj be egy nevet (bekérő szöveg nélkül)! Írd ki a percét: <code>Bence: 1 óra 30 perc</code>
pontozas:
- 1 || 1 || minta || Mintára helyes (részfeladat || pont || kulcs || a szempont szövege)
- 1 || 1 || rejtett || Más adatokra is helyes
- 2 || 1 || adat || Az adatok eltárolva a programban
- 2 || 2 || minta || A név alapján a perc helyes a mintára
megoldas: |
  nevek = ["Anna", "Bence", "Csilla"]
  percek = [185, 90, 150]

  print("1. feladat")
  ...
tesztek:
- Bence
- Zoli || pre: nevek = ["Zoli", "Vera"]\npercek = [100, 149]
- 5 || seed: 3
```

- A `kerdesek` **nem kötelező**: `részfeladat || a bekérés szövege` sorok. Ilyenkor a mintakimenet a bekérések szövegét és a beírt értékeket is mutatja (mint a konzol), a `kerdes` szempont pedig azt ellenőrzi, hogy a diák bekérése tartalmazza a szöveget (a `print`-tel kiírt kérdést is elfogadja). A megoldásban a bekérés szövege szerepeljen, a build ellenőrzi.
- Az `adat` **nem kötelező** (ha az adatok `input()`-ból vagy véletlenből jönnek, hagyd el). Ha van, a feladatlapon oszloponként, a `cimkek` címkéivel jelenik meg (a változónevek **nem** látszanak), a `megoldas` pedig ugyanezekkel a sorokkal kezdődik. Az adat sorai `változó = [elemek]` alakúak (egész szám vagy szöveg elemekkel, minden oszlop egyforma hosszú), a `cimkek` pedig oszloponként egy címke.
- A `pontozas` **nem kötelező**: ha hiányzik, a részfeladat pontjainak nagyobbik fele a mintára jó kimenetért, a többi a rejtett tesztekért jár (a hosszabb gyakorló feladatsorok így működnek). Sorai: `részfeladat || pont || kulcs || a szempont szövege`. A **0. részfeladat** az általános szempontoké (`fut`, `fejlec`). Kulcsok a részfeladatokhoz:
  - `adat`: az adatok felismerhetően el vannak tárolva (csak adatot megadó feladatsorban);
  - `kerdes`: a bekérésnél megjelenik a `kerdesek`-ben megadott szöveg;
  - `blokk`, `sorK`, `szamK`, `felirat`, mindegyik `:minta`, `:rejtett` vagy `:mind` végződéssel: a részfeladat teljes kimenete, annak K. sora, K. száma (a feliratoktól és az írásmódtól függetlenül), illetve a számoktól független felirata egyezik a mintatesztben / a rejtett tesztekben / mindben. Egy kimenetnek nem szabad kevesebb sorból vagy számból állnia, mint amennyire a szempont hivatkozik (a build ellenőrzi). Önmagában `minta`, `rejtett`, `mind` a `blokk:…` rövidítése.
  Egy részfeladat szempontjainak pontjai együtt a részfeladat pontját adják, a részfeladatok és az általános szempontok együtt 15-öt. A `rejtett` kulcshoz legalább két teszt kell. A kimenet nélküli (csak adattárolást vagy bekérést kérő) részfeladatnak csak `adat` és `kerdes` szempontja lehet.
- A `reszek` és a 0. részfeladat pontjai együtt **15-öt** tegyenek ki. Minden részfeladat eredménye elé `print("N. feladat")` kerüljön a megoldásban (N a részfeladat sorszáma, 1-től).
- A `tesztek` első eleme a **látható minta** (az oldal ezt mutatja a feladatlapon), a többi rejtett. A teszt alakja `bemenet || pre: adat-sorok || seed: szám`: a `pre` az `adat` sorait cseréli le (ugyanannyi sor, ugyanabban a sorrendben, a diák kódjában az értékek alapján), a `seed` a véletlenszám-generátort rögzíti. A `\n` sortörést jelent. Véletlen feladatban a feladat szövegének pontosan elő kell írnia, hányszor és milyen sorrendben sorsoljanak. A feladat szövegében **nem szerepelhet** konkrét Python-utasítás, függvény- vagy modulnév és adatszerkezet-név (a build ezt ellenőrzi, és hibával megáll).
- A kimenetet a build a megoldás lefuttatásával számolja ki. Ha nincs `kezdokod` mező, az indulókód csak egy megjegyzés-sor.

## Emelt szintű feladatok (Érettségi mód → Emelt szint lap)

Az Érettségi mód két lapra oszlik: **Középszint** (a fent leírt feladatsorok) és **Emelt szint**. Az emelt lap a hivatalos emelt szintű gyakorlati vizsga **3. feladatának** (programozás, 50 pont a 120-ból) mintájára készült, de új történetekkel és adatokkal (a hivatalos feladatsorok és javítási útmutatók felépítését követve: szöveges forrásállomány, amelynek első sora gyakran a darabszám; „N. feladat” kiírások; bekérés; saját függvény megadott névvel; összesítés kategóriánként; kimeneti állomány tabulátorral vagy pontosvesszővel; a javítási útmutató logikai egységei). A forrásfájlok a `tananyag/erettsegi/emelt/` mappában vannak (21–25), 50 pontosak, 100 percesek (az emelt szintű vizsga 240 perces, a programozási feladatra 100 percet javasolnak), 8–9 részfeladatosak.

Ami a középszintihez képest új:

- **Bemeneti fájlok.** A szerkesztő a feladat mintafájljait (pl. `meres.txt`) a futtatáskor a program mappájába teszi, a program a megadott néven nyithatja meg. A feladatlap az első sorokat mutatja, a teljes minta-állomány kinyitható. Beadáskor a program **más tartalmú fájlokkal** is lefut (rejtett tesztek).
- **Kimeneti fájlok.** A program által létrehozott szövegfájlokat a szerkesztő a futtatás után megjeleníti, a pontozás pedig ellenőrzi a létrejöttüket, a sorok számát, a tabulátort és a tartalmat (a sorvégi szóközök, az üres záró sorok és a szóközök/tabulátorok mennyisége nem számít, az elválasztó jel igen).
- **Jegyhatárok.** Az emelt szintű vizsgán az alsó százalékhatárok 0 / 25 / 33 / 47 / 60% (elégtelen / elégséges / közepes / jó / jeles), a középszintű vizsgán 0 / 25 / 40 / 60 / 80%. Az eredmény alatt az oldal ennek megfelelő jegyet mutat.
- **Pontozás.** Az általános rész 2 pont (hiba nélkül fut, a minta szerinti kiírás az „N. feladat” alatt), a többi részfeladatonként logikai egységekre bontva.

A `.txt` forrás az érettségi típusúhoz hasonló, ezekkel a különbségekkel:

```
# Szélpark
ido: 100
leiras: |
  A történet és a fájlok formátuma. Nem említhet Python-függvényt vagy adatszerkezetet.
cimkek:
reszek:
- 3 || Olvasd be a <code>meres.txt</code> állományt! (pont || szöveg; az összeg az általános szempontokkal együtt 50)
pontozas:
- 0 || 1 || fut || A program hiba nélkül lefut
- 1 || 1 || beolv || Megnyitotta a bemeneti állományt
- 1 || 2 || tarol:2.3.4 || Az összes adatot eltárolta
- 6 || 2 || fv:osztaly:1 || Készített <code>osztaly</code> néven legalább egy paraméterű függvényt
- 7 || 1 || tab || A képernyőn tabulátorral választotta el az adatokat
- 7 || 1 || fnev:kategoria.txt || Létrehozta a kimeneti állományt
- 7 || 2 || ftart:kategoria.txt:mind || A kimeneti állomány tartalma helyes
generalo: |
  import random
  def gen(n):
      # n = 0: a feladatlapon látható minta; n >= 1: rejtett tesztek
      R = random.Random(4100 + n)
      return [["meres.txt", "..."]]
megoldas: |
  f = open("meres.txt", encoding="utf-8")
  ...
tesztek:
- T3
- T5 || gen: 1
- T9 || files: meres.txt=2\nT1 1 1 5.0 100\nT2 1 2 6.0 200
```

- A `generalo` mező egy `gen(n)` függvényt ad, amely a bemeneti fájlokat `[[név, tartalom], …]` alakban állítja elő (a build futtatja). Az első teszt mindig a minta (`gen(0)`), a többi teszten a `gen: N` választja a fájlokat; kézzel is megadhatók: `files: név=tartalom;;név2=tartalom2`. Az emelt feladatoknak nincs `adat` mezője.
- A kimeneti fájlokat a build a megoldás lefuttatásával veszi fel minden tesztre.
- További kulcsok az emelt szempontokhoz (az `adat`, `kerdes` és `fut`/`fejlec` mellett, a `blokk`/`sor`/`szam`/`felirat` változatlan): `beolv` (megnyitott bemeneti fájlt, és nem állt le FileNotFoundError-ral); `tarol:K.L…` (a felsorolt részfeladatok valamelyike minden tesztben helyes, vagyis az összes adat el van tárolva); `fv:név:N` (van `név` nevű, legalább N paraméteres függvény); `tab` (a részfeladat képernyős kimenetének minden sorában tabulátor van); `fnev:fájl` (a kimeneti fájl létrejött); `fsor:fájl` (a sorok száma a mintával egyezik); `ftab:fájl` (a fájl minden sorában tabulátor van); `ftart:fájl:minta|rejtett|mind` (a fájl tartalma egyezik).
- A kimenet nélküli részfeladatoknak (olvasás, függvény, csak fájlba írás) nem kell „N. feladat” kiírás; a build azt ellenőrzi, hogy a mintamegoldás pontosan a kimenettel pontozott részfeladatok előtt írja ki a fejlécet.
