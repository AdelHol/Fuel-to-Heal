# Fuel to Heal

A food and training diary that shows how much energy and which nutrients are still missing to cover the whole day's expenditure. The aim is to eat enough, not to lose weight.

**App: https://adelhol.github.io/Fuel-to-Heal/** (phone and computer, free, Czech and English)

[Get started](#get-started) · [Tabs](#tabs) · [Connect Garmin](#connect-garmin) · [Privacy](#privacy) · [Development](#development)

## Get started

1. Open the [app](https://adelhol.github.io/Fuel-to-Heal/) and switch the language with **EN** if needed (on a phone under **⋯**).
2. Enter your e-mail and a new password of at least 12 characters, then tap **Create account**.
3. Add it to your home screen: Safari **Share > Add to Home Screen**, or Chrome **⋮ > Add to Home screen**.
4. Fill in **My data** (on a phone under **⋯**). The daily goal is computed from it.
5. Optional: upload an InBody photo, PDF or CSV in **Body > InBody**. It is read on your device.

## Tabs

| Tab | What it does |
|---|---|
| Today | What is eaten, what is missing, how to fill it, supplements |
| Food | Search, barcode, own foods and saved meals |
| Activity | Workouts from Garmin or by hand, plans, food before, during and after, weather |
| Body | Your data, pain, InBody, cycle and Garmin health data |
| Calendar | Daily balance and planned check-ups |
| Progress | Coverage over 14 days, 3 months and a year |
| Rewards | Seven days from Monday to Sunday at or above basal unlock running race calendars until the end of the next week. The condition can be raised to the whole goal |

Basal expenditure is only the lowest limit. The day's goal also includes daily movement and activity.

The app works offline and updates itself. It does not replace a doctor or dietitian. If they gave you a number, enter it in **Body > Manual**.

## Connect Garmin

Optional, about 15 minutes. Garmin gives everyone a key to their own data only, so you run the sync in your own copy of this project. Nobody else sees your key or password.

**Never send the key or password to anyone. Enter them only in step 4.**

1. Create your account in the app first. Use a password you use nowhere else.
2. On a computer, open [Garmin Connect](https://connect.garmin.com/app/settings/personalApiToken), choose **Create Key** and keep the window open. The key is shown only once.
3. Sign in to GitHub and **Fork** this repository. Do the next steps in your fork.
4. In **Settings > Secrets and variables > Actions**, add three repository secrets:

   | Name | Secret |
   |---|---|
   | `GARMIN_KEY` | the key from step 2 |
   | `APP_EMAIL` | your e-mail in the app |
   | `APP_PASSWORD` | your password in the app |

5. In **Actions**, allow workflows, select **Garmin sync** and click **Enable workflow**. Leave **Live app check** off.
6. Click **Run workflow**. The first run loads a year back and takes about a minute.
7. Check **Body > Health data** in the app.

If it fails, open the latest run and find the `Result:` line:

| Result | What to do |
|---|---|
| `ok` | Close and reopen the app |
| `not_set`, `secret_missing` | Check the names and values in step 4 |
| `login_refused` | Wrong app e-mail or password |
| `key_invalid` | Create a new key and update `GARMIN_KEY` |
| `no_activities`, `rate_limited`, `server_unavailable` | Try again later |

- Keys expire after a year at most. Create a new one and update `GARMIN_KEY`.
- After changing your app password, update `APP_PASSWORD`.
- GitHub turns schedules off after 60 days without changes. Click **Enable workflow** again.
- Get updates with **Sync fork**. To disconnect, delete the key in Garmin Connect and your fork.

Your fork is public, but it shows only the code and result codes, never your data or secrets.

## Privacy

- Each account sees only its own entries ([database rules](cloud/firestore.rules)).
- Data are stored in Google Firebase. The project owner can technically access them.
- Download everything in **Connections > Backup**. To delete an account, ask the person who sent you the app.
- Food searches go to [Open Food Facts](https://world.openfoodfacts.org), place names for weather to [Open-Meteo](https://open-meteo.com).

## Development

| Path | Contents |
|---|---|
| `app/` | Shared app: `index.html`, `style.css`, `js/` (loaded in order, one shared scope) and food lists |
| `cloud/` | Phone version: Firebase sign-in, storage, offline support |
| `server/` | Local server, Garmin sync, product lookup, weather |
| `scripts/` | Builds, food lists, live check |
| `tests/` | Browser tests with invented data |

The app writes Czech. `app/js/en.js` holds the English texts, and every new text needs an entry there.

**Run locally** (Node.js 20 or newer): `npm start`, then open http://localhost:4321. Data and the Garmin key stay unencrypted in `data/`, which git ignores. Reading food photos and texts needs [Claude Code](https://code.claude.com/docs) signed in on the same computer.

**Test** (needs Chrome, path in `CHROME`):

```
npm install
npm test
npm run test:inbody
npm run test:update
firebase emulators:exec --project demo-fuel --only auth,firestore "npm run test:cloud && npm run test:touch"
```

**Deploy**: put your Firebase settings in `cloud/config.js`, run `npm run build:cloud` and push the contents of `dist/` to the `gh-pages` branch.

**Workflows**: `garmin.yml` syncs Garmin twice an hour, though GitHub often delays or skips runs. `live-check.yml` checks the deployed app daily. Logs are public, so they contain only result codes.

**Rebuild food lists**:

```
curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | python3 scripts/filter_off.py cz.tsv
python3 scripts/build_foods.py cz.tsv app/foods.json
python3 scripts/build_basic.py <USDA SR28 folder> app/basic.json
python3 scripts/build_usda.py <USDA SR28 folder> <WEIGHT.txt> app/usda.json
python3 scripts/add_packs.py cz.tsv app/foods.json
```

**Sources**: Open Food Facts ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)), USDA SR28 (public domain), Open-Meteo (CC BY 4.0), [PDF.js](https://mozilla.github.io/pdf.js/) (Apache 2.0). Kalorické tabulky are not downloaded automatically because their [terms](https://www.kaloricketabulky.cz/smluvni-podminky) forbid it.
