# Rules, sources and disagreements

Every rule the app applies, where it comes from, and what was decided where sources disagree.
The code for each is in `src/rules/`; the tables are in `src/rules/tables/`.

**Authority:** B. V. Raman, *Muhurtha or Electional Astrology*. Page numbers are from the
[1948 edition](https://archive.org/details/in.ernet.dli.2015.128092). That scan has no pages 78–81
and 94–97. Rules from those pages come from [VedAstro's summary of the chapter](https://vedastro.org/blog/Muhurtha-Chapter-9-Marriage.html)
and are marked **VA**. If you have the book, those are the ones to check.

Counting is always inclusive: a star or rashi counted from itself is 1.

## The eight kootas (36 points)

| Koota | Max | Rule | Source |
|---|---|---|---|
| Varna | 1 | 1 if the groom's varna is equal or higher. Brahmin: Karka, Vrischika, Meena. Kshatriya: Simha, Tula, Dhanu. Vaishya: Mesha, Mithuna, Kumbha. Shudra: Vrishabha, Kanya, Makara. | p. 90 |
| Vashya | 2 | 2 if either rashi is amenable to the other, else 0 | p. 88 |
| Tara (Dina) | 3 | Count from the bride's star to the groom's and divide by 9. Remainder 0, 2, 4, 6 or 8 gives 3, else 0. | VA |
| Yoni | 4 | Table of 14 animals | Saravali, OnlineJyotish, PyJHora |
| Graha Maitri | 5 | Friends both ways 5, friend and neutral 4, both neutral 3, friend and enemy 1, neutral and enemy ½, enemies 0 | Friendships p. 86; points OnlineJyotish, PyJHora |
| Gana | 6 | Bride Deva 6, 5, 1; bride Manushya 6, 6, 0; bride Rakshasa 0, 0, 6 (groom Deva, Manushya, Rakshasa) | Direction p. 186; points match Prokerala |
| Rashi (Bhakoot) | 7 | Count from the bride's rashi to the groom's. 7th to 12th gives 7, 2nd to 6th gives 0. | pp. 84–85 |
| Nadi | 8 | Different Nadi 8, same Nadi 0 | pp. 91–92 |

Raman describes Varna as a grade of inner development read from the rashi. It says nothing about
social caste, and the app never asks for caste. Exceptions some books base on caste are left out.

### Same rashi or same star

- **Same rashi:** 7 points, with two exceptions that give 0: the same star *and* pada, and a shared star
  Raman advises against (Bharani, Ashlesha, Swati, Jyeshtha, Moola, Dhanishta, Shatabhisha,
  Poorvabhadra). For the second he adds that different padas often remove the objection. **VA**
- **Bride's star first in a shared rashi:** Narada accepts this, Garga rejects it. The app gives the
  points and shows Garga's objection. **VA**
- **Same rashi, Vashya:** Raman does not mention it. The app gives 0 and says so.

## Checks without points

| Check | Rule | Source |
|---|---|---|
| Rajju | Both stars in the same group (Pada, Kati, Nabhi, Kantha, Shiro) is flagged | p. 89 |
| Vedha | 13 pairs of stars; Chitra has none | p. 90 |
| Mahendra | Groom's star 4th, 7th, 10th, 13th, 16th, 19th, 22nd or 25th from the bride's | VA |
| Stree Deergha | Groom's star beyond the 9th from the bride's; some accept beyond the 7th | VA |

## Kuja Dosha

Kuja in the 2nd, 4th, 7th, 8th or 12th from Lagna, Chandra or Shukra. Raman calls it weak from
Lagna, stronger from Chandra, strongest from Shukra (pp. 98–99).

**Does not count** (pp. 99–100): 2nd in Mithuna or Kanya; 4th in Mesha or Vrischika; 7th in Karka or
Makara; 8th in Dhanu or Meena; 12th in Vrishabha or Tula; any house in Simha or Kumbha. These are part
of his definition, so they apply even in strict mode.

**Works against it:** Kuja together with Guru or Chandra (p. 100), the dosha in both charts (p. 99),
Guru or Shukra in Lagna (**VA**). In strict mode these are notes.

Raman's own view (p. 100): it "does not deserve that consideration which is now being paid to it".

**Elsewhere:** Prokerala also counts the 1st house and Drik Panchang counts both the 1st and the 2nd.
Other traditions add exemptions such as own or exalted rashi, or age 28. The app does not use these.

## Exceptions (parihara)

Points never change. What an exception does depends on one setting, `PariharaPolicy` in
`src/rules/parihara.ts`:

| Policy | Effect |
|---|---|
| `strict` (published app) | The dosha stays flagged; exceptions are shown as notes |
| `graded` | Any exception softens the dosha to a caution |
| `raman` | Raman's exceptions cancel it; rules only websites use do not |

| Check | Exception applies when | Source |
|---|---|---|
| Nadi | Rashi and Rajju are both good | p. 93 |
| | Both rashis have the same lord | p. 93 |
| | The rashi lords are friends | VA |
| | Nadi differs when counted by pada | p. 92 |
| | Same rashi with different stars, or same star with different padas | Websites only |
| Rashi (Bhakoot) | Both rashis have the same lord, or the lords are friends | p. 85 |
| | Shared star advised against, but different padas | VA |
| Gana (Rakshasa bride) | Her star is beyond the 14th from his | VA |
| | Rashis are 2/12, 5/9 or 6/8 and the lords are the same or friends | VA |
| Graha Maitri | The lords of the two Moon navamsas are friends | pp. 87–88 |
| | The rashis are 7th from each other | p. 93 |
| Rajju | Graha Maitri, Rashi, Tara and Mahendra are all good | p. 93 |
| Stree Deergha | Rashi and Graha Maitri are both good | p. 93 |

- **Madhya Nadi:** when both have the middle Nadi, no exception is offered. Raman: "Under no
  circumstances should they fall in the middle" (p. 92).
- **"Friends"** means friends both ways, or the same lord. "Graha Maitri is good" means the same.
- **Rakshasa groom:** not flagged with a Deva or Manushya bride. Raman finds it passable (p. 186); many
  websites do flag it.

## Dasha Sandhi

Raman gives no rule. The app lists every mahadasha change of both people in the next 50 years and
flags two that fall within 6 months of each other. Within 12 months
([reported as Kerala practice](https://parasakthifamily.org/2018/09/09/dasa-porutham-marriage-matching-guide/))
gets a lighter note.

Three junctions have names of their own:
[Kuja–Rahu](https://www.harivara.com/services/shanti-homalu/kuja-rahu-sandhi-shanti/),
[Rahu–Brihaspati](https://www.harivara.com/services/kannada-parihara/rahu-brihaspati-sandhi-shanti-kannada) and
[Shukra–Aditya](https://www.harivara.com/services/kannada-parihara/shukra-aditya-sandhi-shanti-kannada).
Puja services in Karnataka offer a shanti for each. Most sources found treat Dasha Sandhi as a caution, not
as a reason to refuse a match. Nearly all of them are commercial websites.

## Overall result

The report opens with **Pass**, **Pass, with cautions** or **Fail**. One failing check is enough for a fail.

| Check | Effect | What Raman says |
|---|---|---|
| Score below 18 | Fails | Mentions a "requisite number of units" (p. 71), but no figure in the pages that can be read. 18 is the common convention. |
| Nadi Dosha | Fails | This is "the most important and at the same time the most significant Kuta" (p. 91) |
| Bhakoot Dosha | Fails | If his rashi is the 2nd from hers, "very evil results will flow"; the 3rd to 6th are bad too (pp. 84–85) |
| Gana Dosha (Rakshasa bride) | Fails | She "should not be married to a boy belonging to Manushya or Deva Gana" (p. 186) |
| Rajju Dosha | Fails | The two stars "should not fall in the same rajju" (p. 89) |
| Vedha | Fails | Between two such stars "no marriage should be brought about" (p. 90) |
| Kuja Dosha | Caution | The fear of it prevents "marriages otherwise very eligible" (p. 98) |
| Dasha Sandhi within 6 months | Caution | No rule |
| Hostile yonis | Caution | "the marriage must be avoided under all risks" (p. 83) |
| Rashi lords who are both enemies | Caution | "the alliance must be avoided" (p. 87) |

- **Hostile yonis and enemy lords:** by Raman's words alone these would fail a match. They are cautions here
  because they are scored kootas, not doshas, and already cost points. The report repeats what he says and
  tells the family to ask about them in particular.
- **To change what fails:** `CARE_ONLY` in `src/rules/verdict.ts` lists the checks that only caution.
- **Exceptions:** with `strict` they do not change the result, but if every failing dosha has one, the report
  says so. With `graded` a softened dosha becomes a caution. With `raman` a cancelled dosha no longer counts.
  A score below 18 has no exception.
- **Birth time:** the report says so if 5 minutes more or less would change the result.
- **Not a final word:** Raman calls it "highly defective and dangerous" to reject horoscopes only because some
  kootas do not agree (p. 71), and "no horoscope should be rejected unless it has been examined from all
  astrological angles" (p. 187). Every fail therefore tells the family to ask an astrologer first.

The score has its own word: below 18 low, 18 to 24½ medium, 25 and above good.

Raman places longevity and the strength of the 7th and 8th houses before the kootas (pp. 71, 186). The app
does not judge those, and the report says so.

## The line "Most websites would show X/36"

A second score, used only for that line. It reproduces all eight scores in
[Prokerala's sample report](https://api.prokerala.com/reports/sample/guna-milan-en.pdf).
It differs from Raman's method in four kootas:

| Koota | Common method |
|---|---|
| Varna | By element: water, fire, earth, air from highest to lowest |
| Vashya | Five groups (Chatushpada, Nara, Jalachara, Vanachara, Keeta) with partial points |
| Tara | 1½ for each direction unless the remainder is 3, 5 or 7 |
| Bhakoot | 0 for 2/12, 5/9 and 6/8; 7 for everything else |

Over all 11,664 pairs of padas the two methods land on opposite sides of 18 in 20% of cases.

## Astronomy

| Topic | Choice |
|---|---|
| Zodiac | Sidereal, Lahiri ayanamsa. Raman and KP can be selected. |
| Rahu and Ketu | Mean node, as Prokerala and AstroSage use. True node can be selected. No effect on any score. |
| Moon | Geocentric, as in every program compared |
| Houses | Whole rashis from Lagna |
| Dasha year | 365.25 days |

## Tables where sources differ

- **Yoni:** Horse–Deer is 1 or 3 and Lion–Buffalo 1 or 2, depending on the source. The app uses 3 and 1.
- **Hostile yonis:** Raman's list has monkey and cat (p. 84). The three published tables have monkey and sheep
  instead, and the app follows them. The other six pairs are the same (he says hare for deer).
- **Gana:** Saravali, OnlineJyotish and PyJHora print the table with bride and groom exchanged. The app
  follows Raman's direction, which Prokerala also uses.
