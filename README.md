# Fuel to Heal

Denní přehled: co je snědeno, kolik energie a živin ještě chybí do celého výdeje dne. Cílem je jíst dost, ne hubnout.

**Aplikace: https://adelhol.github.io/Fuel-to-Heal/** (telefon i počítač, zdarma, česky a anglicky)

- [Začínáme](#začínáme): účet, plocha telefonu, vlastní údaje
- [Každý den](#každý-den)
- [Připojit Garmin](#připojit-garmin): vlastní kopie na GitHubu, asi 15 minut
- [Soukromí](#soukromí)
- [Pro vývoj](#pro-vývoj)

## Začínáme

1. **Otevři** https://adelhol.github.io/Fuel-to-Heal/ v telefonu nebo na počítači.
2. **Založ si účet.** Vyplň e-mail, vymysli si nové heslo aspoň o 12 znacích, které nepoužíváš jinde, a klepni na **Založit účet**. Se stejným účtem uvidíš stejná data v telefonu i na počítači.
3. **Přidej si aplikaci na plochu.**
   - iPhone: otevři odkaz v Safari, klepni na Sdílet a vyber **Přidat na plochu**.
   - Android: otevři odkaz v Chromu, klepni na ⋮ a vyber **Přidat na plochu** nebo **Instalovat aplikaci**.
4. **Vyplň Moje údaje** (na telefonu pod **⋯**): váhu, výšku, věk, pohlaví pro výpočet a jak se hýbeš mimo trénink. Teprve z nich se počítá denní cíl. Tělesný tuk a bazální výdej z InBody jsou nepovinné a výpočet zpřesní.
5. **Máš výsledek z InBody?** V **Tělo > InBody** nahraj fotku, PDF nebo CSV. Soubor se čte přímo v tvém zařízení. Čísla porovnej s výsledkem a klepni na **Uložit měření**.
6. **Vyber si vzhled.** V **Barvy** (na telefonu vpravo nahoře pod **⋯**) je zelená, modrá a červená, každá světlá i tmavá. Postavičku a motiv najdeš v **Tělo > Ručně**.

## Každý den

| Záložka | K čemu je |
|---|---|
| Dnes | Kolik ještě chybí, co je snědeno, čím to doplnit. V Ostatní nutrienty se odškrtávají vitaminy a doplňky |
| Jídlo | Zápis jídla: hledání, čárový kód, vlastní potraviny a uložená jídla |
| Aktivita | Tréninky z Garminu nebo zapsané ručně, plán a počasí |
| Tělo | Vlastní údaje, bolest, InBody, a co přišlo z Garminu: spánek, HRV, tep, stres, kroky, případně cyklus |
| Kalendář | Bilance po dnech a plán kontrolních měření |
| Vývoj | Jak se daří výdej pokrývat za 14 dní, 3 měsíce a rok |

Na trase jsou dva cíle. První je bazální výdej, to je jen zastávka. Cíl dne je až na konci a zahrnuje i běžný pohyb a aktivitu.

Když každý den od pondělí do neděle vyjde jídlo aspoň na bazál, odemkne se na Dnes do konce dalšího týdne prohlížení běžeckých závodů. Podmínku jde změnit na celý cíl dne. Bazál je jen nejnižší mez, cíl dne zůstává stejný.

Zápisy fungují i bez signálu, odešlou se po připojení. Nová verze aplikace se načte sama.

Aplikace nenahrazuje lékařku, lékaře ani nutriční terapii. Pokud máš od nich vlastní číslo, zadej ho v **Tělo > Ručně** jako základ od odborníka.

## Připojit Garmin

Bez Garminu aplikace funguje také, tréninky se zapisují ručně v **Aktivitě**.

Garmin dává každému klíč jen k jeho vlastním datům. Aby tvůj klíč ani heslo neviděl nikdo jiný, uděláš si na GitHubu vlastní kopii tohoto projektu a vložíš je tam. Kopie pak několikrát denně mezi ránem a večerem stáhne tvoje data a uloží je do tvého účtu v aplikaci.

**Klíč ani heslo nikomu neposílej a nevkládej je nikam jinam než do kroku 4.**

1. **Účet v aplikaci** už musíš mít, viz [Začínáme](#začínáme). Heslo k aplikaci nesmí být stejné jako k e-mailu nebo ke Garminu.
2. **Vytvoř klíč v Garminu.** Na počítači otevři https://connect.garmin.com/app/settings/personalApiToken, přihlas se, zvol **Create Key** a vyber platnost, nejdéle rok. Klíč se ukáže jen jednou, okno proto nech otevřené, dokud ho nevložíš.
3. **Udělej si kopii projektu.** Přihlas se na [GitHub](https://github.com) (účet je zdarma), otevři https://github.com/AdelHol/Fuel-to-Heal, vpravo nahoře klepni na **Fork** a potvrď **Create fork**. Všechny další kroky dělej ve své kopii, v adrese má být tvoje jméno.
4. **Vlož tři tajné hodnoty.** Ve své kopii otevři **Settings > Secrets and variables > Actions** a pro každou klepni na **New repository secret**:

   | Name | Secret |
   |---|---|
   | `GARMIN_KEY` | klíč z kroku 2 |
   | `APP_EMAIL` | e-mail, kterým se přihlašuješ do aplikace |
   | `APP_PASSWORD` | heslo do aplikace |

   GitHub je uloží zašifrované a znovu je neukáže, ani tobě.
5. **Zapni stahování.** Otevři **Actions**. Když se GitHub zeptá, potvrď spuštění workflows. Vlevo vyber **Garmin do telefonu** a klepni na **Enable workflow**, v kopiích je totiž pravidelné spouštění vypnuté. Workflow **Denní kontrola aplikace** nech vypnuté, to patří původnímu projektu.
6. **Spusť to poprvé.** Na stejné stránce klepni na **Run workflow**. Poprvé se stahuje i rok zpátky, trvá to asi minutu.
7. **Zkontroluj aplikaci.** V **Tělo > Zdravotní data** má být čas načtení a v **Aktivitě** tvoje tréninky.

### Když to nejde

V **Actions** otevři poslední běh, v něm **garmin** a řádek `Výsledek:`.

| Výsledek | Co s tím |
|---|---|
| `ok` | Povedlo se. Aplikaci zavři a otevři |
| `not_set` | Nejsou vložené žádné tajné hodnoty, viz krok 4 |
| `secret_missing` | Některá ze tří hodnot chybí nebo má jiný název |
| `login_refused` | Nesedí e-mail nebo heslo do aplikace |
| `key_invalid` | Klíč z Garminu neplatí. Vytvoř nový a přepiš `GARMIN_KEY` |
| `no_activities` | Garmin neposlal tréninky, zkus to později |
| `rate_limited`, `server_unavailable` | Garmin nebo databáze teď neodpovídá, další běh to zkusí znovu |

### Co hlídat

- **Klíč vyprší** podle zvolené platnosti, Garmin předem pošle e-mail. Pak vytvoř nový a přepiš `GARMIN_KEY`.
- **Po změně hesla** do aplikace přepiš i `APP_PASSWORD`.
- **Po 60 dnech bez změny** GitHub pravidelné spouštění v kopii vypne. V **Actions** ho znovu zapneš tlačítkem **Enable workflow**.
- **Nové úpravy** do své kopie dostaneš tlačítkem **Sync fork**.
- **Odpojení:** smaž klíč v Garmin Connect a svoji kopii na GitHubu.

Kopie je veřejná, stejně jako tento projekt. Vidět je v ní jen kód a výsledek běhu, tajné hodnoty ani tvoje data ne.

## Soukromí

- Každý účet vidí jen svoje zápisy, hlídají to [pravidla databáze](cloud/firestore.rules).
- Data jsou uložená u Googlu ve Firebase. Kdo projekt ve Firebase spravuje, se k nim technicky dostat může. Zapisuj jen to, s čím ti to nevadí.
- Všechno svoje si stáhneš v **Propojení > Záloha** (na telefonu pod **⋯**). O smazání účtu napiš tomu, kdo ti aplikaci poslal.
- Hledání potravin posílá hledaný text do [Open Food Facts](https://world.openfoodfacts.org) a počasí název místa do [Open-Meteo](https://open-meteo.com).

## Pro vývoj

### Co je kde

- `app/index.html`: obrazovky, `app/style.css`: vzhled
- `app/js/`: logika podle oblastí, soubory se načítají v pořadí z `index.html` a sdílejí proměnné
  - `core.js` pomocné funkce, stav a ukládání, `main.js` záložky, dny a nastavení, `sources.js` načtení databáze, `garmin.js` propojení s Garminem
  - `target.js` výpočet denního cíle, `foods.js` seznamy potravin
  - `figures.js` avataři, pózy a stárnutí po alkoholu, `scenes.js` motivy hora, maraton a kolo, `hero.js` pohyb panáčka a simulace, `today.js` Dnes, `log.js` Jídlo, `kt.js` Kalorické tabulky, `training.js` Trénink, `body.js` Tělo, `races.js` týden k závodům, `trend.js` Vývoj, `lang.js` přepínač jazyka, `en.js` anglický slovník
- `app/foods.json`: výrobky prodávané v Česku s čárovými kódy
- `app/basic.json`: 150 základních potravin
- `DISH` v `app/js/foods.js`: běžná česká jídla z domácích receptů, hodnoty se počítají ze surovin v `basic.json` a jsou orientační
- `scripts/`: příprava obou seznamů
- `tests/flow.js`: průchod aplikací v prohlížeči s ukázkovými daty

### Jak aplikace běží

Všechny verze používají stejné soubory v `app/`. Hlavní je ta s vlastním přihlášením na GitHub Pages, další dvě mají vlastní, oddělená data.

**Na vlastním počítači** (potřebuje [Node.js](https://nodejs.org) 20 nebo novější):

```
npm start
```

Otevři http://localhost:4321. V Propojení vlož klíč z [Garmin Connect](https://connect.garmin.com/app/settings/personalApiToken) a klepni na Připojit Garmin. Data i klíč zůstanou ve složce `data/`, která se do gitu neukládá. Server je dostupný jen z tohoto počítače. Klíč je v souboru `data/keys.json` nezašifrovaný, čitelný jen pro tvůj účet v počítači.

Fotky jídla, popis větou a jídelníček z Kalorických tabulek čte [Claude Code](https://code.claude.com/docs) nainstalovaný a přihlášený na stejném počítači. Fotky a texty se mu posílají a čerpá to limit předplatného. Přihlášení obnovíš příkazem `claude auth login`. Když ho aplikace nenajde, nastav cestu proměnnou `CLAUDE_BIN`.

Počasí dává [Open-Meteo](https://open-meteo.com) (data CC BY 4.0), posílá se mu jen název místa.

Kalorické tabulky se automaticky nestahují, jejich [podmínky](https://www.kaloricketabulky.cz/smluvni-podminky) to zakazují (§ 10).

**Na claude.ai** jako artifact: uložená data (`db`), Garmin přes konektor Running Workout (`mcp`) a Claude (`sample`) poskytuje claude.ai přes `claude.use(...)`. Ve vlastní verzi stejné rozhraní nabízí `app/js/local.js`.

- `app/js/calendar.js`: kalendář a kontrolní měření
- `app/js/inbody.js`: měření InBody ze souboru (PDF, obrázek, CSV) nebo ručně, historie v záložce Tělo
- `server/server.js`: stránka, ukládání dat a klíče
- `server/garmin.js`: Garmin Personal API
- `server/claude.js`: čtení fotek a textů přes Claude Code
- `server/off.js`: dohledání čárového kódu, který v seznamu chybí
- `server/weather.js`: předpověď z Open-Meteo

### Verze s vlastním přihlášením

`cloud/` přidává ke stejné aplikaci přihlášení a databázi Firebase. Zápisy fungují i bez signálu, odešlou se po připojení. `cloud/firestore.rules` pustí každý účet jen k vlastním datům. Běží na GitHub Pages z větve `gh-pages`. Jídlo z fotek nečte.

1. Nastavení projektu z Firebase vlož do `cloud/config.js`.
2. `npm run build:cloud` sestaví aplikaci do `dist/`, její obsah se nahraje do větve `gh-pages`.
3. Test proti emulátoru: `firebase emulators:exec --project demo-fuel --only auth,firestore "npm run test:cloud"`. Přechod na novou verzi: `npm run test:update`.

### Test

```
npm install
npm test
```

Je potřeba Chrome. Jinou cestu k němu nastav proměnnou `CHROME`.

### Obnova seznamů

```
curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | python3 scripts/filter_off.py cz.tsv
python3 scripts/build_foods.py cz.tsv app/foods.json
python3 scripts/build_basic.py <složka s USDA SR28> app/basic.json
python3 scripts/build_usda.py <složka s USDA SR28> <WEIGHT.txt> app/usda.json
python3 scripts/add_packs.py cz.tsv app/foods.json
```

### Zdroje dat

- Open Food Facts, licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)
- USDA National Nutrient Database, Release 28, volné dílo
- [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 v `app/vendor/`, licence Apache 2.0

### Garmin v telefonu

`.github/workflows/garmin.yml` má plán dvakrát za hodinu (GitHub ho často zpozdí nebo vynechá, hned jde spustit přes **Run workflow**) a spustí `server/garmin_cloud.js`: stáhne posledních 30 dní z Garmin Personal API (poprvé i rok zpátky) a uloží je do účtu v aplikaci. Bez tajných hodnot skončí hned a nic nedělá. Výpis běhu je veřejný, proto obsahuje jen kód výsledku. `kontrola.yml` jednou denně ověří, že nasazená aplikace běží.

InBody čte `app/js/inread.js` přímo v zařízení (test `npm run test:inbody`).
