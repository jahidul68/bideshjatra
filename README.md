# দালাল নাকি? — বিদেশযাত্রা যাচাই

**<https://dalalnaki.com>** · A free Bangla website that helps Bangladeshi families check a
foreign-job or study-abroad offer *before* they pay a broker (দালাল).

## What it does

**বিদেশে কাজ — work abroad** (`/`)

- Official government migration cost for each destination country, next to what people
  are actually asked to pay
- Look up any recruiting agency in the official BMET licence list (updated every day)
- Red-flag checker for a job offer, common myths, and the latest news on scams
- A map of where workers go from each district (`#map`)

**বিদেশে পড়াশোনা — study abroad** (`/porashona/`)

- Visa money, documents and consultancy traps for 19 countries

The whole site works in Bangla and English (`?lang=en`), in light and dark mode, and can be
added to a phone's home screen.

## How it is built

Plain HTML, CSS and JavaScript — no build step, no framework. Hosted on GitHub Pages.

| File | What's in it |
| --- | --- |
| `index.html` | The work-abroad section (all pages, styles and code) |
| `data.js` | All work-abroad content: fees, countries, red flags, news, myths, contacts |
| `data-en.js` | English translations of the text in `data.js` |
| `agencies.js` | The official BMET agency list — rebuilt automatically, don't edit by hand |
| `map-geo.js` | District outlines for the map |
| `porashona/` | The study-abroad section and its data file `data-study.js` |
| `kaj/` | Short link `dalalnaki.com/kaj` → work section |
| `desh/`, `agency/`, `porashona/<country>/`, `dalal-chenar-upay/`, `about/`, `privacy/` | Plain pages for Google and for sharing — **built by `tools/build-pages.js`, don't edit by hand** |
| `og/` | Link-preview pictures (1200×630) — drawn by `tools/build-og.js` |
| `assets/` | Style and script shared by the built pages (incl. the "how much extra is the broker asking?" calculator) |
| `supabase/` | Optional database for visitor answers on the map — see its README |
| `tools/` | Maintenance scripts (below) |

## Updating content

1. Edit `data.js` (or `porashona/data-study.js` for the study section).
2. Run the checks:

   ```sh
   node tools/check-site.js   # data files load, links, flags, sources, sitemap and news are OK
   node tools/check-en.js     # every Bangla text has English
   ```

3. Commit and push to `main`. GitHub Pages publishes within a minute or two.
4. The `Build pages` workflow then rebuilds the country, agency and study pages, `sitemap.xml` and the
   preview pictures from your change. To do it yourself first: `node tools/build-pages.js`
   (and `node tools/build-og.js`, which needs Playwright).

The same checks run automatically on every push (`.github/workflows/check.yml`).

## Automatic agency list

`.github/workflows/update-agencies.yml` runs every day at 03:00 UTC. It downloads the official
list from <https://oep.gov.bd/agencies> with `tools/update-agencies.ps1` and commits
`agencies.js` only when the data really changed. `.github/workflows/build-pages.yml` runs at 03:30 UTC
and rebuilds one page per agency (`/agency/<RL number>/`) from it.

## Run it locally

Any static file server works, for example:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
