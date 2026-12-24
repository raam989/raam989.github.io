# Apps by 2six

(HUN below)

Source of <https://raam989.github.io>, the home of my free, open source apps: what they do, screenshots, installation and downloads.

[Magyar leírás lent](#magyarul)

## What it is

- A static site built with [Astro](https://astro.build), published on GitHub Pages by GitHub Actions.
- English and Hungarian. A new language needs a dictionary, a flag, a line in `astro.config.mjs` and the texts of the apps.
- Made for phones first, with dark and light mode. Everything can be read without JavaScript.
- No cookies, no tracking, and no requests to other sites. Versions and download counts are read from GitHub while the site is being built, once a day.

## Run it

Needs Node.js 22.23.4 or newer.

```sh
npm install
npm run dev            # http://localhost:4321
npm run build          # checks everything, writes dist/
```

Tests:

```sh
npm test               # scripts and release data
npm run build:many     # a trial site with 12 apps
npm run test:e2e       # browser tests, needs both builds
```

The browser tests need `npx playwright install chromium webkit` once.

## Add an app

Every app is one folder in `src/content/projects/`. No code is needed.

```sh
npm run new-project -- my-app
```

Then fill in `project.yaml` and one `.md` file for each language, and add the icon. The build stops and names the app and the field if something is missing.

## License

The code is under the [MIT license](LICENSE). The app icons, the cat drawing, the screenshots and the texts of the site are not covered by it: please do not reuse them without asking.

---

## Magyarul

A <https://raam989.github.io/hu/> forráskódja. Az oldalon az ingyenes, nyílt forrású appjaim vannak: mit tudnak, képernyőképek, telepítés és letöltés.

### Mi ez?

- [Astróval](https://astro.build) készült statikus oldal, a GitHub Actions teszi közzé a GitHub Pages-en.
- Angol és magyar. Új nyelvhez egy szótár, egy zászló, egy sor az `astro.config.mjs`-ben és az appok szövegei kellenek.
- Elsősorban telefonra készült, sötét és világos móddal. JavaScript nélkül is minden olvasható rajta.
- Nincs süti, nincs követés, és más oldaltól sem kér le semmit. A verziók és a letöltésszámok az oldal építésekor, naponta egyszer jönnek a GitHubról.

### Futtatás

Node.js 22.23.4 vagy újabb kell hozzá.

```sh
npm install
npm run dev            # http://localhost:4321
npm run build          # mindent ellenőriz, a kész oldal a dist/ mappába kerül
```

### Új app

Egy app egy mappa a `src/content/projects/` alatt, kódot nem kell írni: `npm run new-project -- my-app`, majd a `project.yaml`, a nyelvenkénti `.md` fájl és az ikon kitöltése. Ha valami hiányzik, a build megáll, és megnevezi az appot és a mezőt.

### Licenc

A kód [MIT licencű](LICENSE). Az appok ikonjaira, a rajzolt macskára, a képernyőképekre és az oldal szövegeire ez nem vonatkozik: kérlek, engedély nélkül ne használd fel őket.
