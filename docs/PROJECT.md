# ವಿವಾಹ ಹೊಂದಾಣಿಕೆ: project documentation

Everything explained about this project so far, in one file. Status: 23 December 2026.
"You" is the project owner.

1. [Review notes](#1-review-notes): what is finished and what needs your decision.
2. [What changed while building](#2-what-changed-while-building): where the finished app differs from the blueprint.
3. [The blueprint](#3-the-blueprint): the research, rules and architecture you approved before any code was written, in full.

These files are kept up to date with the code:

| File | Contents |
|---|---|
| [README.md](../README.md) | Commands, where to change things, how to put the app online |
| [RULES.md](RULES.md) | Every rule with its source, and what was decided where sources disagree |
| [KANNADA_GLOSSARY.md](KANNADA_GLOSSARY.md) | All Kannada texts beside the English ones |
| [PLACES.md](PLACES.md) | Where the place data comes from and what was corrected |

---

## 1. Review notes

The app is finished and ready for your review. It has not been published.

To open it, run `npm run review` in the project folder and go to http://localhost:4180/. It runs only on
your computer.

### What was tested

| Check | Result |
|---|---|
| Calculations, rules, places and texts | All 407 tests pass |
| Planet positions | They match 500 charts from Swiss Ephemeris and 70 positions from NASA JPL Horizons. The Moon is always within 10″. |
| A published couple (Prokerala's sample report) | All eight koota scores are the same with the common method: 20/36. Raman's method gives 19/36. |
| The whole app in the Chrome, Firefox and Safari engines | All tests pass. The PDF test runs only in Chrome's engine, because the test tool can't save PDFs in the other two. |
| Privacy | No request contains birth details or goes to another server |
| Offline | After one visit everything works without a connection, including village lists already used |
| Accessibility | An automated scan of the form, the report and the share window found no problems |
| Saved PDF | The test couple's report is 6 A4 pages in Kannada and 8 in both languages |

### Overall result

Each report opens with one result, the reasons for it, and the checks that found no problem.

| Result | When |
|---|---|
| **Fail** | The score is below 18, or there is Nadi, Bhakoot, Gana or Rajju Dosha, or Vedha |
| **Pass, with cautions** | None of those, but there is Kuja Dosha, Dasha Sandhi within 6 months, hostile yonis or enemy rashi lords |
| **Pass** | None of these |

How often each result comes up in 20,000 simulated couples, for the three settings explained in the next part:

| Setting | Pass | Pass, with cautions | Fail |
|---|---|---|---|
| Strict (current) | 3% | 24% | 73% |
| Graded | 3% | 37% | 60% |
| Raman's exceptions | 18% | 22% | 60% |

On strict, 13% of all couples fail only because of doshas that have a valid exception. The report says so when
that happens. What Raman says about each check is in [RULES.md](RULES.md#overall-result).

### Main decision: how strict?

The switch at the top of each report compares three settings on the same couple. The points never change.

| Setting | A dosha with a valid exception (parihara) |
|---|---|
| Strict (current) | Stays flagged and can fail the match. The exception appears only as a note. |
| Graded | Stays listed, marked "Softened", and is only a caution |
| Raman's exceptions | Is marked "Cancelled" and no longer counts |

How many of the same 20,000 couples still have each dosha flagged:

| Dosha | Strict | With Raman's exceptions |
|---|---|---|
| Kuja Dosha (either partner) | 81% | 36% |
| Bhakoot | 42% | 27% |
| Nadi | 34% | 14% |
| Dasha Sandhi | 22% | 22% |
| Gana | 22% | 8% |
| Rajju | 21% | 21% |
| Vedha | 4% | 4% |
| **At least one of these** | **96%** | **77%** |

The couples are random: grooms born 1988 to 1997, brides up to six years younger, any time of day, anywhere
in India. Graded softened the same doshas that Raman's setting cancelled, except in 1 couple of 900.

**Recommendation: graded.** A warning that almost every couple gets tells a family very little. Graded shows
which ones matter without hiding any, and no match fails over a dosha that has a valid exception.

The public version has no switch. It uses the setting in `DEFAULT_POLICY` in `src/rules/parihara.ts`.

### Please check

1. **Known couples.** Enter two or three couples your astrologer has already matched. This is the best test
   of the rules and of the overall result. Totals can differ from most websites because Raman scores some
   kootas differently, so the report shows both totals.
2. **Kannada wording.** All texts are in [KANNADA_GLOSSARY.md](KANNADA_GLOSSARY.md). For the star names the
   app uses ಮಖ, ಪುಬ್ಬ and ಉತ್ತರ.
3. **Dasha Sandhi range.** The app looks 50 years ahead, so the test couple is flagged for a change in 2071.
   Would you prefer a shorter range?
4. **What should fail a match?** Kuja Dosha and Dasha Sandhi are only cautions. So are hostile yonis and enemy
   rashi lords, although Raman says to avoid both. Would your astrologer refuse a match over any of these?
5. **Raman's book.** The 1948 scan lacks pages 78–81 and 94–97. Tara, Mahendra, Stree Deergha, the same-star
   lists and parts of Gana and Nadi follow VedAstro's summary of the book instead. If you own a copy, please
   compare those pages.
6. **Scores where sources disagree or Raman is silent.** Yoni: 3 for Horse–Deer and 1 for Lion–Buffalo.
   Vashya: 0 when both have the same rashi.

### Place names in Kannada

383 of 413 Karnataka towns appear in Kannada, and so do all 31 Karnataka districts. In other states 1,554 of
7,046 towns do. The rest, and nearly all villages, appear in English letters even in the Kannada report.

### Next step

After your changes, the app goes on Cloudflare Pages with your own login. Nothing is published before you say so.

---

## 2. What changed while building

| Topic | Before coding | Finished app |
|---|---|---|
| Graded setting | The first question to you described it as: widely agreed exceptions cancel a dosha, Raman's broader ones reduce it | Simpler: any valid exception softens the dosha, and none cancels it |
| Overall result | Low, medium or good from the score. Any active dosha changed the summary to "discuss with an astrologer". | The report opens with pass, pass with cautions or fail, and the reasons. Added at your request. |
| Medium score | 18 to 24 points | 18 to 24½, because half points exist |
| Shukra–Aditya Sandhi | No source found for the name | Found: puja services in Karnataka offer a shanti under this name |
| Rashi (Bhakoot) exceptions | Same lord or friendly lords | One more, from VedAstro: a shared star Raman advises against, when the padas differ |
| Note on the Navamsa Lagna | On the D9 chart | In the section "If the birth time is 5 minutes off" |
| Towns | About 7,400, 73 KB | 7,459, 114 KB including Kannada names |
| Villages, all India | 558,000, 3.9 MB | 537,327, 3.7 MB |
| Villages, Karnataka | 33,000, 243 KB | 30,989, 226 KB |
| Cities outside India | 5,758, 53 KB | 5,353, 71 KB |
| Kannada place names | Source not named | GeoNames and Wikidata |
| Common spellings found | 74 of a list of 78 | All 88 of a longer list, each as the first result |
| First visit | Under 250 KB | 156 KB for the form. The town list adds 120 KB once someone types a birthplace or opens a shared link. |

The files are also arranged a little differently:

```
Jyotish App/
├── index.html, package.json, vite.config.ts, tsconfig.json, playwright.config.ts
├── public/             _headers (security and caching rules), icons, manifest.webmanifest
├── scripts/
│   ├── build-places.ts, places-fixes.json      place files from GeoNames and Wikidata, with hand corrections
│   ├── make-golden.ts                          reference charts (development only)
│   ├── build-extras.ts                         adds the offline file list and the licences to each build
│   └── build-glossary.ts, text-samples.ts      write docs/KANNADA_GLOSSARY.md
├── src/
│   ├── engine/         time, ephemeris (only file importing the library), ayanamsa, zodiac, chart, dasha, sensitivity
│   ├── rules/          kootas, extraKootas, kujaDosha, parihara, dashaSandhi, verdict, match (puts two charts together)
│   │   └── tables/     raman, common, shared
│   ├── places/         search, phonetic, kannadaInput, identify, load, types, generated/ (towns, villages, world)
│   ├── i18n/           kn.ts, en.ts
│   ├── share/          link.ts
│   ├── ui/             App, BirthForm, PlacePicker, Summary, SouthIndianChart, KootaTable, Doshas, Dasha,
│   │                   ReportPage, ShareDialog, styles.css (screen and print), and small helpers
│   ├── sw.js           offline support
│   └── main.tsx        starts the app
├── tests/              unit/, e2e/ (whole app in the browser), golden/ (reference charts), fixtures/ (published charts, spellings)
└── docs/               PROJECT.md, RULES.md, KANNADA_GLOSSARY.md, PLACES.md
```

---

## 3. The blueprint

This is the full text you approved before coding, kept as a record. Only the heading levels are changed. Where
it differs from the finished app, section 2 and [RULES.md](RULES.md) are right.

**ವಿವಾಹ ಹೊಂದಾಣಿಕೆ: Vedic horoscope matching web app (blueprint)**

### Context

You want a free, static website that takes a bride's and groom's birth details and produces a South Indian style match report in Kannada, with English available. It must have no backend, no paid APIs and no running cost. The project folder is empty, so this is a new build. You asked for Phase 0 research, an architecture blueprint, a verification strategy and a file structure to approve before any code is written.

I measured the important claims below rather than quoting them. The candidate engines were run in memory, and nothing was installed or saved.

### Your decisions

| Topic | Decision | What it means |
|---|---|---|
| Where calculation happens | On the user's device, always | Cloudflare only delivers the files. Birth details go after `#` in the share link, which browsers never send to a server. |
| Rule authority | B.V. Raman, *Muhurtha* | His rule wins wherever he gives one. Where he gives no points table, I use the version most independent sources agree on. |
| Cancellations (parihara) | Strict for now | Doshas always stay flagged and points never change. Applicable cancellations appear as notes with their source. |
| Birthplaces | Towns and villages | Towns load first. A state's villages load only when someone searches there. |

**Two consequences to know before you approve**

1. **Totals will often differ from Prokerala or AstroSage.** Raman scores Varna, Vashya, Tara and Bhakoot differently from most websites. Across all 11,664 possible pairings, the two methods fall on opposite sides of the 18-point pass mark 20% of the time. The report will therefore show Raman's total as the main score, plus one line: "Most websites would show X/36".
2. **Strict mode flags many people.** With Raman's house and sign rules, 58% of people have Kuja Dosha from at least one of Lagna, Chandra or Shukra. In half of all couples only one partner has it. The report will show each reference point separately instead of a yes/no badge.

Strict, graded and Raman's full list will all be built behind one setting. The local preview will have a switch so you can compare them; the public site will show strict only until you decide.

### Phase 0 findings

#### 1. Domain standards and edge cases

| Issue | What established software does | What this app will do |
|---|---|---|
| Ayanamsa | AstroSage and Prokerala use Lahiri (confirmed from their published numbers). Recent Jagannatha Hora versions reportedly default to Pushya-paksha. | Lahiri by default, Raman and KP in settings. Raman's ayanamsa is 1.45° different, enough to change the nakshatra for about 1 person in 9. |
| Rahu/Ketu | AstroSage and Prokerala both use the **mean** node: my mean-node values match theirs within 10″, while the true node is 1.4° off. A Python port of Jagannatha Hora defaults to true. | Mean by default, true in settings. This never affects a score. |
| Nakshatra and pada cusps | They print one answer with no warning. | One pada number (0–107) determines rashi, nakshatra, pada and Navamsa, so they can never contradict each other. The app also recalculates at ±5 minutes and says what would change. |
| Birth-time error | Usually not mentioned. | A 5-minute error changes the nakshatra in 0.6% of births, pada in 2.6%, Lagna in 8% and **Navamsa Lagna in 75%**. The D9 chart carries a note about this. |
| Births after midnight | Not handled. | Families often give a 1 AM birth the previous day's date, which moves the Moon by about one nakshatra. For 12–6 AM births the app asks the user to confirm the date. |
| Old clock times | Varies. | India ran at UTC+6:30 for parts of 1941–45. The browser's own time zone database handles this, and foreign daylight saving too. |
| Dasha year | Mostly solar years of about 365.25 days. | 365.25 days. My test chart landed within 2 days of AstroSage's printed dates. |
| Conflicting cancellations | Each site picks silently. | The choice matters: among couples with the same Nadi, the star and pada rules most sites list excuse 12%, while Raman's own exceptions excuse 59%. Every note names its rule and source. |

#### 2. Engine: Java in the browser or browser-native

| Option | Download | Accuracy | Licence and cost | Verdict |
|---|---|---|---|---|
| **astronomy-engine** (JavaScript) | **38 KB** | Within 5.4″ of Swiss Ephemeris for the Moon | MIT, free | **Use this** |
| Swiss Ephemeris WASM (`swe3wasm`, official) | 4.4 MB | Reference standard | AGPL (your whole project must be open source) or CHF 700 per 6 years | Test reference only, never shipped |
| `swisseph-wasm` / `@swisseph/browser` | 2.0 MB / 191 KB | Not measured | AGPL, same obligation | No gain worth the licence |
| Java through TeaVM 0.17 | Not measured | Depends on the Java library; the Swiss Ephemeris port is AGPL | Free, but needs Maven or Gradle and a second toolchain | No benefit |
| Java through CheerpJ 5.1 | Not published | Same | Free tier must load from the vendor's servers; self-hosting is £5,000 a year | Breaks offline use and zero cost |

- **Test result:** over 28,000 random births (1900–2026) against Swiss Ephemeris 3, there were 0 different nakshatras and 3 different padas. For the 16,000 births from 1950 on, Lagna agreed within 0.1″ and Dasha balance within 0.72 days.
- **Maintenance:** astronomy-engine's last release was December 2023. It has no dependencies, the version will be pinned, and only one file imports it, so it can be swapped later.

#### 3. Offline place data (GeoNames, CC BY 4.0, credited in the footer)

- **Format:** column-style JSON. About 7,400 towns take 73 KB compressed, against 92 KB for ordinary JSON objects. A custom binary saves only 14 KB more, and Cloudflare does not auto-compress that file type.
- **Search:** a plain scan takes 0.16 ms per keystroke for towns and 0.7 ms for Karnataka's 33,000 villages. A trie or index would add code for no visible gain.
- **Spelling:** exact matching found 61 of 78 common spellings. Adding a sound-alike key found 74 (Thirthahalli, Moodbidri, Shirsi). Typing in Kannada script will also work.
- **Villages:** 558,000 places, 3.9 MB in total, split by state. Karnataka is 243 KB; Uttar Pradesh is the largest at about 1 MB.
- **Outside India:** 5,758 cities above 100,000 people (53 KB, loaded only when needed), plus manual coordinates.
- **Data problems found:** Dharwad, Kurukshetra, Barabanki and 12 other district towns are missing from the population-based list. 11 districts have no town, and about 30 entries have doubtful coordinates (Beltangadi appears twice, once a full degree off). The data script will repair these and fail if a district town is missing.

### Rules to implement

**Ashtakoota (36 points)**

| Koota | Max | Rule | Source |
|---|---|---|---|
| Varna | 1 | Groom's varna equal or higher. Brahmin: Karka, Vrischika, Meena. Kshatriya: Simha, Tula, Dhanu. Vaishya: Mesha, Mithuna, Kumbha. Shudra: Vrishabha, Kanya, Makara. | Raman p. 90 |
| Vashya | 2 | 2 if either rashi is amenable to the other in Raman's sign list, else 0 | Raman p. 88 |
| Tara | 3 | Count bride's star to groom's, divide by 9; remainder 0, 2, 4, 6 or 8 gives 3, else 0 | Raman, via VedAstro |
| Yoni | 4 | 14×14 animal table | Three published tables |
| Graha Maitri | 5 | Raman's friendship table; points from a 7×7 grid | Raman p. 86, two identical grids |
| Gana | 6 | Bride Deva: 6, 5, 1. Bride Manushya: 6, 6, 0. Bride Rakshasa: 0, 0, 6 (groom Deva, Manushya, Rakshasa) | Direction from Raman p. 186; matches Prokerala |
| Bhakoot | 7 | Count bride's rashi to groom's: 7th–12th gives 7, 2nd–6th gives 0. Same rashi gives 7, except when star and pada are both the same, or the shared star is one Raman rejects. | Raman pp. 84–85; same-rashi part via VedAstro |
| Nadi | 8 | Different Nadi 8, same Nadi 0. When both have Madhya (middle) Nadi, no cancellation is offered: Raman says "under no circumstances". | Raman pp. 91–92 |

**Checks without points**

- **Kuja Dosha:** Mars in the 2nd, 4th, 7th, 8th or 12th from Lagna, Chandra and Shukra (Raman: weakest from Lagna, strongest from Shukra).
  - *Never counts:* 2nd in Mithuna/Kanya, 4th in Mesha/Vrischika, 7th in Karka/Makara, 8th in Dhanu/Meena, 12th in Vrishabha/Tula, or Mars anywhere in Simha/Kumbha. These are part of Raman's definition, so they apply in strict mode too.
  - *Notes only in strict mode:* Mars with Guru or Chandra, Guru or Shukra in Lagna, both partners having the dosha.
  - *Tone:* Raman himself writes that it "does not deserve that consideration which is now being paid to it" (p. 100). The report will quote him, because so many people will see this flag.
- **Rajju** (five groups), **Vedha** (13 pairs), **Mahendra** (4, 7, 10, 13, 16, 19, 22, 25 from the bride). I'm also adding **Stree Deergha**, because Raman lists it with these; it is one row and easy to drop.
- **Cancellations for Nadi, Bhakoot, Gana, Graha Maitri and Rajju:** all evaluated and shown as notes (full list in the appendix). Exemptions based on social caste are left out, since the app would have to ask for it.
- **Dasha Sandhi:** Vimshottari balance at birth, then every Mahadasha change for both people over the next 50 years. Changes within 6 months of each other are flagged; within 12 months (reported as Kerala practice) gets a lighter note. Raman gives no rule here. The junctions with traditional names (Kuja–Rahu, Rahu–Brihaspati, Shukra–Aditya) are labelled.

**Verdict:** below 18 low, 18–24 medium, 25 and above good. Raman mentions a "requisite number of units" (p. 71) but gives no figure in the pages I could read, so 18 is the common convention. Any active dosha is listed beside the score and changes the summary to "discuss with an astrologer". The wording stays calm and never predicts death or misfortune.

**What the report won't judge:** Raman puts longevity and the strength of the 7th and 8th houses ahead of the koota score (pp. 71, 186). Your spec doesn't include them, so the app leaves them out, and the report says an astrologer should look at them.

### Architecture

```
Birth form ─► place search ─► civil time to UTC ─► astronomy-engine ─► Lahiri layer ─► Chart
                                                                                        │
Share link (#…) ◄── inputs                      bride Chart + groom Chart ─► rules ─► Result
                                                                                        │
                                      Kannada / English / both ◄── text templates ◄─────┘
```

- **Stack:** Vite 8, TypeScript 7, Preact 11 (React-style, about 5 KB), Vitest 5, Playwright. Plain CSS.
- **Language-free results:** rules return codes and numbers. Kannada and English are two dictionaries with the same type-checked keys, so nothing can be left untranslated.
- **Charts:** a 4×4 fixed-sign grid with Mesha in the top-second box, running clockwise, using ರ ಚ ಕು ಬು ಗು ಶು ಶ ರಾ ಕೇ ಲ, for D1 and D9 of both people.
- **Share link:** `#v=1&b=1995-08-14T06:45,12.296,76.639,330,Mysuru&g=…&ay=lahiri&nd=mean`. It stores the UTC offset, so every phone gets the same result. Names are included only if the user ticks a box. Anyone who has the link can read the birth details in it, and the share button says so before copying.
- **PDF:** the browser's own Print / Save as PDF with an A4 layout. JavaScript PDF libraries such as jsPDF break Kannada conjunct letters.
- **Privacy:** no analytics or third-party scripts. A security header blocks connections to any other server.
- **Offline:** works without internet after the first visit and can be added to the home screen. Village files are kept once loaded.
- **First load target:** under 250 KB. Noto Sans Kannada (91 KB, self-hosted) is the largest part.
- **Hosting:** Cloudflare Pages free tier: static requests free and unlimited, 25 MiB per file, 20,000 files. Cloudflare now suggests Workers Static Assets for new static sites, with the same free limits; this build would work on either.

### File structure

```
Jyotish App/
├── index.html, package.json, vite.config.ts, tsconfig.json
├── public/_headers                  security and caching rules
├── scripts/
│   ├── build-places.ts              GeoNames → town, village and world files, plus an audit report
│   ├── places-fixes.json            hand corrections (Dharwad, Beltangadi, …)
│   └── make-golden.ts               reference charts from Swiss Ephemeris (development only)
├── src/
│   ├── engine/                      time.ts, ephemeris.ts (only file importing the library),
│   │                                ayanamsa.ts, chart.ts, dasha.ts, sensitivity.ts
│   ├── rules/                       kootas.ts, extraKootas.ts, kujaDosha.ts, parihara.ts,
│   │   │                            dashaSandhi.ts, verdict.ts
│   │   └── tables/                  raman.ts, common.ts (each entry cites its source)
│   ├── places/                      search.ts, phonetic.ts, kannadaInput.ts, generated/*.json
│   ├── i18n/                        kn.ts, en.ts, summary.ts
│   ├── share/link.ts
│   └── ui/                          App, BirthForm, PlacePicker, SouthIndianChart, KootaTable,
│                                    KujaDoshaCard, DoshaCards, DashaTimeline, Summary, Settings,
│                                    styles.css, print.css
├── tests/                           unit/, golden/, e2e/
└── docs/                            RULES.md (every rule, source, conflict), KANNADA_GLOSSARY.md
```

### Verification

**Already checked with a prototype**
- All nine bodies and Lagna in Prokerala's sample report match within 6″.
- The common-website tables reproduce Prokerala's eight koota scores exactly (1, 0, 3, 2, 5, 1, 0, 8 = 20).

**Automated in the build**
1. **Positions:** about 500 reference charts from Swiss Ephemeris 3 and 10 spot checks from NASA JPL Horizons. The build fails if the Moon is more than 10″ off or any nakshatra differs away from a cusp.
2. **Worked couple** (Prokerala's sample; bride 15 Jan 1970, groom 13 Mar 1968, both 08:00, 9.93988 N 76.2602 E). Expected:
   - Raman 19/36, common method 20/36
   - Rajju flagged (both Pada), Mahendra favourable (10th), no Vedha
   - Kuja Dosha: none for the bride (Mars in Kumbha); from Shukra only for the groom
3. **Rules:** all 11,664 pairings run without error and stay within 0–36. Star groups cover all 27 nakshatras exactly once. Every Mars sign and reference sign is tested against Raman's list. Swapping bride and groom changes only the directional kootas.
4. **Places:** every district has its main town, and the 78-spelling list is searchable.
5. **Terminology:** a test fails if any wording other than Kuja Dosha / ಕುಜ ದೋಷ appears in the code or interface.
6. **Whole app in the Chrome, Firefox and Safari engines:** fill the form, read the report, switch language, reopen a shared link, go offline, and confirm that no request contains birth data or leaves the site. A birth in 1943 must come out at UTC+6:30 in all three. PDF export is tested in Chrome only, because the test tool can't do it in the others.

**By you:** the Kannada wording, the strict setting, and two or three couples your family astrologer has already matched. If you compare with Jagannatha Hora, set Lahiri and mean nodes there first.

### Build order

1. Project setup (including `git init`), engine, reference charts. *Checkpoint: numbers match.*
2. Rules, tables, `RULES.md`. *Checkpoint: worked couple matches.*
3. Place data and search.
4. Form, charts, report, Kannada and English.
5. Share link, print layout, offline support, security headers.
6. Full browser tests, then a local preview. **I stop here for your review of the interface, strictness and Kannada.**
7. Deploy to Cloudflare Pages. You log in to your own account; I don't publish anything without your go-ahead.

### Open items

- **Missing pages:** the scan of Raman's book lacks pages 78–81 and 94–97. Tara, Mahendra, Stree Deergha, the same-star lists and parts of the Gana and Nadi rules come from VedAstro's summary of the same book. If you own a copy, those are the pages to check.
- **Same rashi, bride's star first:** the authorities Raman quotes disagree. Narada accepts the match, Garga rejects it. I'll give the 7 points and show Garga's objection as a warning.
- **Shukra–Aditya Sandhi:** I found sources for the Kuja–Rahu and Rahu–Brihaspati names but not for this one. Please confirm your family uses it.
- **Two disputed Yoni scores:** Horse–Deer (1 or 3) and Lion–Buffalo (1 or 2). I'll start with 3 and 1 and mark them in `RULES.md`.
- **Same-rashi Vashya:** Raman doesn't list this case. I'll score it 0 and mark it.
- **Kannada names:** I plan Karnataka usage (ಮಖ, ಪುಬ್ಬ, ಉತ್ತರ) rather than ಮಘಾ, ಪೂರ್ವ ಫಾಲ್ಗುಣಿ, ಉತ್ತರ ಫಾಲ್ಗುಣಿ. Please confirm at the review.

### Main sources

- Rules: [Raman, *Muhurtha* (1948 scan)](https://archive.org/details/in.ernet.dli.2015.128092), [VedAstro chapter 9 summary](https://vedastro.org/blog/Muhurtha-Chapter-9-Marriage.html), [Saravali koota tables](https://saravali.github.io/astrology/koota_yoni.html), [OnlineJyotish](https://www.onlinejyotish.com/articles/marriage-matching/english/nadi-kootam.php), [AstroSage Nadi rules](https://astrosage.com/free/nadi-dosha-report.asp), [Dasha Sandhi window](https://parasakthifamily.org/2018/09/09/dasa-porutham-marriage-matching-guide/)
- Published charts: [Prokerala sample report](https://api.prokerala.com/reports/sample/guna-milan-en.pdf), [AstroSage](https://celebrity.astrosage.com/sachin-tendulkar-birth-chart.asp), [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/)
- Engines and licences: [astronomy-engine](https://github.com/cosinekitty/astronomy), [swe3wasm](https://www.astro.com/swisseph/bindings/wasm/), [Swiss Ephemeris licence](https://www.astro.com/swisseph/swephinfo_e.htm), [CheerpJ licensing](https://cheerpj.com/licensing/), [TeaVM](https://teavm.org/docs/intro/getting-started.html)
- Data and hosting: [GeoNames](https://download.geonames.org/export/dump/readme.txt), [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [compression](https://developers.cloudflare.com/speed/optimization/content/compression/)

---

### Appendix: tested formulas and tables (for the build; no need to review)

**Engine.** `T` is Julian centuries (TT) from J2000; angles are in degrees; functions are from astronomy-engine 2.1.19.

```
aya      = a0 + (5028.796195*T + 1.1054348*T^2)/3600      a0: Lahiri 23.857092, Raman 22.41079, KP 23.76024
ay       = aya + e_tilt(t).dpsi/3600                       nutation included, for apparent longitudes
lon      = norm(Ecliptic(GeoVector(body, t, true)).elon - ay)
lagna    = norm(atan2(cos r, -(sin r * cos e + tan lat * sin e)) - ay)
           r = SiderealTime(t)*15 + east longitude,  e = e_tilt(t).tobl
meanNode = norm(125.0445479 - 1934.1362891*T + 0.0020754*T^2 + T^3/467441 - T^4/60616000 - aya)    no nutation
trueNode = GeoMoonState rotated to the ecliptic of date, h = position x velocity, atan2(hx, -hy) - ay
p        = floor(lon / (10/3))        0..107
           nakshatra = p >> 2,  pada = p % 4 + 1,  rashi = floor(p / 9),  navamsa rashi = p % 12
```

**Tables.**

```js
// rashi 0 Mesha … 11 Meena; nakshatra 0 Ashwini … 26 Revati; planet order Su Mo Ma Me Ju Ve Sa
const LORD = [2,5,3,1,0,3,5,2,4,6,6,4];
const MAITRI = [[5,5,5,4,5,0,0],[5,5,4,1,4,.5,.5],[5,4,5,.5,5,3,.5],[4,1,.5,5,.5,5,4],[5,4,5,.5,5,.5,3],[0,.5,3,5,.5,5,5],[0,.5,.5,4,3,5,5]];
const GANA = [0,1,2,1,0,1,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0]; // Deva, Manushya, Rakshasa
const GANA_POINTS = [[6,5,1],[6,6,0],[0,0,6]];                           // [bride][groom]
const NADI = [0,1,2,2,1,0];          // by nakshatra % 6: Adi, Madhya, Antya; by p % 6 for the pada recount
const RAJJU = [0,1,2,3,4,3,2,1,0];   // by nakshatra % 9: Pada, Kati, Nabhi, Kantha, Shiro
const VEDHA = [[0,17],[1,16],[2,15],[3,14],[4,22],[5,21],[6,20],[7,19],[8,18],[9,26],[10,25],[11,24],[12,23]];
const MAHENDRA = [4,7,10,13,16,19,22,25];
// Horse Elephant Sheep Serpent Dog Cat Rat Cow Buffalo Tiger Deer Monkey Mongoose Lion
const YONI = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
const YONI_POINTS = ["42232221013321","24332222312320","23421213312031","33242111122202","22124212210211","22212402213321","22111042222212","12312224303221","03312223412221","11121120141121","32220323214221","33022322212432","22301212222342","10121121111224"];
// Raman (main score)
const R_VARNA = [2,3,2,0,1,3,1,0,1,3,2,0];   // 0 Brahmin … 3 Shudra; point if groom <= bride
const R_VASHYA = [[4,7],[3,6],[5],[7,8],[6],[11,2],[9,5],[3],[11],[0,10],[0],[9]];
const R_REJECTED_STARS = [1,8,14,17,18,22,23,24], R_APPROVED_STARS = [3,5,9,12,15,21,25,26];
// Common websites ("Most websites would show X/36")
const C_VARNA = [1,2,3,0];                   // by rashi % 4
const C_VASHYA = [[2,1,1,0,1],[1,2,.5,0,1],[1,.5,2,1,1],[0,0,1,2,0],[1,1,1,0,2]]; // [bride][groom]: Chatushpada Nara Jalachara Vanachara Keeta
// Kuja Dosha: house from Lagna / Moon / Venus, signs exempt in that house, signs always exempt
const KUJA_EXEMPT = {2:[2,5], 4:[0,7], 7:[3,9], 8:[8,11], 12:[1,6]}, KUJA_NEVER = [4,10];
```

- **Common Vashya groups:** Chatushpada is Mesha, Vrishabha, Dhanu from 15°, Makara up to 15°. Nara is Mithuna, Kanya, Tula, Dhanu up to 15°, Kumbha. Jalachara is Karka, Makara from 15°, Meena. Vanachara is Simha. Keeta is Vrischika. The 15° line falls inside a pada, so use the Moon's degree.
- **Common Tara and Bhakoot:** Tara gives 1.5 for each direction unless the remainder is 3, 5 or 7. Bhakoot gives 0 for 2/12, 5/9 and 6/8, else 7.

**Cancellation notes** (points never change in strict mode)

| Check | Excused when | Source |
|---|---|---|
| Nadi, unless both are Madhya | Rashi and Rajju are both good; same rashi lord; rashi lords are friends; or Nadi differs when counted by pada | Raman pp. 92–93, VedAstro |
| Nadi, common rules | Same rashi with different stars; or same star with different rashi or pada | AstroSage |
| Bhakoot | Same rashi lord, or rashi lords are friends | Raman p. 85 |
| Gana, Rakshasa bride | Her star is beyond the 14th from his; or rashis are 2/12, 5/9 or 6/8 with the same or friendly lords | VedAstro |
| Graha Maitri | Lords of the two Moon Navamsas are friends; or rashis are 7th from each other | Raman pp. 87–88, 93 |
| Rajju | Graha Maitri, Rashi, Tara and Mahendra are all good | Raman p. 93 |
| Stree Deergha (good beyond the 9th star; some say 7th) | Rashi and Graha Maitri are both good | Raman p. 93 |

**Reference charts.** `swe3wasm` 3.2.0 under Node, run from a temporary folder and never a dependency of the app: `set_sid_mode(SE_SIDM_LAHIRI)`, `calc_ut(jd, body, SEFLG_SWIEPH | SEFLG_SIDEREAL)`, `houses_ex2(jd, SEFLG_SIDEREAL, lat, lon, 'P').ascmc[SE_ASC]`.

**Places.** GeoNames class P without PPLH, PPLQ, PPLW and PPLCH. A town has population above 0, or is an administrative seat (PPLC, PPLA to PPLA4), or carries its district's name. Everything else goes to the state's village file. Sound-alike key:

```js
const key = s => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'').replace(/(pura|puram|pur|poor|pore)$/,'pur').replace(/(uru|ooru|oor|ur|ore)$/,'ur').replace(/oo|ou/g,'u').replace(/ee|ea/g,'i').replace(/aa/g,'a').replace(/ai|ay/g,'e').replace(/([bcdgjkpst])h/g,'$1').replace(/ck/g,'k').replace(/c/g,'k').replace(/w/g,'v').replace(/z/g,'j').replace(/y/g,'i').replace(/(.)\1+/g,'$1').replace(/(?<=.{3})[aeiu]$/,'');
```
