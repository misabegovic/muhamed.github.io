# muhamed.at

The Jekyll source of [muhamed.at](https://muhamed.at). GitHub Actions builds and deploys it on every push to `main` (`.github/workflows/pages.yml`).

## Build locally

Use Ruby 3.3, as CI does. Gems install into the git-ignored `vendor/bundle`.

```
bundle config set --local path vendor/bundle
bundle install
bundle exec jekyll serve
```

## Images

Ship images at the size they are shown, as WebP: about 3× the CSS size for logos and avatars, and 1400 px wide for photos in posts. `images/profile.jpg` stays full size because the share images and the JSON-LD use it; pages show `images/profile-{480,800,1200}.webp` through `srcset`. Those and the favicons are linked with a `?v=` content hash (`asset_digest`), like the CSS, so a new photo reaches returning visitors instead of their cached copy.

## The portrait and the brand kit

The portrait has two masters in `brand/`: `muhamed-isabegovic-amber.jpg` (in use) and `muhamed-isabegovic-original.jpg` (the dark studio original). Every other copy is made from them, except the photo on the homepage's badge: `images/portrait-stone-{320,640}.webp` is the studio original on a stone-coloured backdrop, prepared by hand. To switch, run from the repository root:

```
python3 .github/scripts/render-profile-images.py original   # or amber
```

It writes `images/profile.jpg`, the `srcset` WebPs, the favicons and the brand kit's sizes. Then re-render the images that embed the photo: the share and service images (`render-social-images.js`; keep only the files whose photo changed). The CV PDF carries no photo; after a change to `_cv/cv.html`, print it with `.github/scripts/render-cv-pdf.js` and refresh its data with `render-cv-data.js`.

`/brand/` (`brand.html`) reads `_data/brand.yml`. Its zip is built with the site by `_plugins/brand_kit.rb`, which also fails the build if a colour there no longer matches `assets/site.css`.

## The first screen of the homepage

The badges in the first screen are HTML: `_includes/badges.html` with `assets/badge.css` and `assets/badge.js`, loaded on the homepage only. Events, years, places and links are in `_data/badge.yml`, each event's own artwork is in `images/badge/`, and `person.role` in `_data/home.yml` is the title on his own badge. For another conference he went to, add a line under `attended` in that file; the comment there lists what else it needs. For a sticker without a badge, add a line under `meetups`, its picture as `images/badge/<id>-sticker.webp` and its place in `assets/badge.css`.

The sentence beside them changes every few seconds. The first one is `hero.lead` in `_data/home.yml`, the others are `hero.also`; keep each short enough for one line on a phone.

## Credits

Started from the [Reverie](https://github.com/amitmerchant1990/reverie) theme by Amit Merchant (MIT, see `LICENSE`), itself a fork of [Jekyll Now](https://github.com/barryclark/jekyll-now).
