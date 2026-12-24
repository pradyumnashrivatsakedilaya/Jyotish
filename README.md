# ವಿವಾಹ ಹೊಂದಾಣಿಕೆ · Kundali Milan

South Indian horoscope matching in Kannada and English. Everything is calculated in the visitor's own
browser. There is no server program, no database and no paid service, and birth details are never sent anywhere.

## Run it

Needs Node.js (built and tested with version 26).

| Command | What it does |
|---|---|
| `npm install` | Needed once |
| `npm run review` | The app at http://localhost:4180 with an extra switch: strict, graded or Raman's exceptions |
| `npm run dev` | The app at http://localhost:5173 while changing the code |
| `npm run build` | Makes the finished site in `dist` |
| `npm test` | Tests the calculations, rules, places and texts |
| `npm run test:e2e` | Tests the whole app in Chromium, Firefox and WebKit. Run `npx playwright install` once before |

## Change something

| What | Where | Then |
|---|---|---|
| How exceptions count | `DEFAULT_POLICY` in `src/rules/parihara.ts`: `strict`, `graded` or `raman` | |
| Which checks fail a match and which only caution | `CARE_ONLY` in `src/rules/verdict.ts` | Update `docs/RULES.md` and the text `verdict.rule` in both languages |
| Kannada or English wording | `src/i18n/kn.ts`, `src/i18n/en.ts` | `npm run docs:glossary` |
| A rule or a table | `src/rules/` | Update `docs/RULES.md` |
| The name or position of a town | `scripts/places-fixes.json` | `npm run data:places` |

- `docs/PROJECT.md`: review notes, what changed while building, and the full blueprint from before the coding.
- `docs/RULES.md`: every rule with its source, and what was decided where sources disagree.
- `docs/KANNADA_GLOSSARY.md`: all Kannada texts beside the English ones, for proofreading.
- `docs/PLACES.md`: where the place data comes from and what was corrected.

## Put it online

The site is only files, so any static host will do. On Cloudflare Pages, either upload the `dist` folder, or
connect a Git repository with `npm run build` as the build command and `dist` as the output folder.
`public/_headers` holds the security and caching rules in the form Cloudflare reads.

## Credits

Places: GeoNames (CC BY 4.0). Kannada place names: GeoNames and Wikidata (CC0). Astronomy: Astronomy Engine (MIT).
Font: Noto Sans Kannada (OFL). Rules: B. V. Raman, *Muhurtha*. The full licence texts are in `licences.txt` on the built site.
