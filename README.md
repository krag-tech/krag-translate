# KRAG Translate

[![A road sign that says welcome in Sinhala, Tamil and English, next to the language switcher](.github/cover.webp)](https://translate.krag.lk)

A language switcher for any website. One file, no other libraries. Google Translate does the translating.

**Try it: [translate.krag.lk](https://translate.krag.lk)**

## Add it

1. Download [`krag-translate.zip`](https://github.com/krag-tech/krag-translate/releases/latest/download/krag-translate.zip) and put `krag-translate.js` on your website. Put the `flags` folder next to it if you want flags.
2. Load the file and place the switcher:

```html
<script src="/krag-translate.js" defer></script>

<krag-translate languages="en si ta"></krag-translate>
```

The page's own language comes from `<html lang="en">`. It is always in the list, so visitors can go back.

## Settings

| Setting | What it does |
|---|---|
| `languages="en si ta"` | The languages, as [Google's codes](https://cloud.google.com/translate/docs/languages) |
| `look="menu"` | `menu` (a button that opens), `list` or `text` |
| `flags` | Shows flags. `flags="ta:in en:us"` picks other countries |
| `page="en"` | The page's language, if `<html lang>` can't be right |
| `label="Language"` | The name that screen readers say |
| `problem="…"` | The words shown when Google can't be reached |

A flag stands for a country, not a language, so choose them with care. The flags in the folder are gb, lk, in, sa, fr, de, es, it, pt, ru, nl, jp, kr, cn and us. Add others as `flags/xx.svg`.

## Colours

The letters follow your page. The rest can be set in your CSS:

```css
krag-translate {
  --kt-background: #00583d;
  --kt-color: #fff;
  --kt-line: transparent;   /* the border */
  --kt-accent: #ffffff2e;   /* behind the chosen language */
  --kt-radius: 6px;
}
```

## From JavaScript

```js
KragTranslate.lang;              // "si"
await KragTranslate.set('ta');   // fails with a reason when it can't

document.addEventListener('krag-translate', (e) => console.log(e.detail.lang));
```

Going back to the page's own language reloads the page. That is the only sure way to get the writer's exact words back.

To keep something as it is, such as a brand name, add `translate="no" class="notranslate"` to it.

## Good to know

- **Private details.** When a visitor chooses a language, the words on that page go to Google. Leave the switcher off pages with private details. Until someone chooses, nothing is asked from Google.
- **The choice is remembered** in Google's `googtrans` cookie, on your own site.
- **Mistakes.** Translations are made by a machine. Ask a person for contracts, medicine and your most important pages.
- **Letters.** For scripts such as Sinhala, Google shows its own Noto letters while the page is translated.
- **Search engines** see only your original language.
- **Strict sites.** A Content-Security-Policy has to allow `translate.google.com`, `translate.googleapis.com`, `translate-pa.googleapis.com`, `www.google.com`, `fonts.googleapis.com` and `*.gstatic.com`.
- **Google's side.** The free website widget isn't an official product for new sites any more. It works today, and Google can stop it.
- Tested in Chrome. It uses only features that current Edge, Safari and Firefox have too, but it was not tried there yet.

## Coming from version 1

Remove jQuery, `app.js`, `app.css`, Google's script tag and the old `wsmu-…` blocks, and add the two lines above. The old files are still in [v1.0.0](https://github.com/krag-tech/krag-translate/tree/v1.0.0).

## Test

`node test/browser.mjs` runs everything in Chrome against the real Google Translate.

MIT licence. Flags from [flag-icons](https://github.com/lipis/flag-icons), also MIT. Not connected to or approved by Google.
