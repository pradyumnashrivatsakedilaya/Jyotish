/** The overall result at the top of the report: does the match pass, and which checks decided it. */
import { type Page, expect, test } from '@playwright/test';
import { SAMPLE, setLanguage, watch } from './helpers.ts';

const [BENGALURU, HUBBALLI, MYSURU] = ['12.972,77.594,330,Bengaluru', '15.365,75.124,330,Hubballi', '12.298,76.639,330,Mysuru'];
const couple = (bride: string, groom: string) => `#v=1&b=${bride}&g=${groom}&ay=lahiri&nd=mean`;
const UNSURE = couple(`1998-11-14T22:43,${HUBBALLI}`, `1992-08-22T14:10,${MYSURU}`);

/** Dasha Sandhi looks 50 years ahead from today, so these tests always run on the same day. */
test.beforeEach(({ page }) => page.clock.setFixedTime('2026-12-23T12:00:00+05:30'));

/** The lines beside the result, each as [what they mean, which checks]. */
const lines = (page: Page) => page.locator('.verdict dl > div').evaluateAll((all) => all.map((d) => [...d.children].map((c) => c.textContent)));

const CASES: { name: string; link: string; result: string; advice: RegExp; lines: [string, string][] }[] = [
  {
    name: 'nothing found', result: 'Pass', advice: /^The score is 18 or more, and no dosha stands against the match\.$/,
    link: couple(`1994-03-19T13:23,${BENGALURU}`, `1997-02-12T21:43,${HUBBALLI}`),
    lines: [['No problem', 'Points 28/36, Nadi, Rashi (Bhakoot), Gana, Rajju, Vedha, Kuja Dosha and Dasha Sandhi']],
  },
  {
    name: 'only Dasha Sandhi', result: 'Pass, with cautions', advice: /^No dosha fails this match\./,
    link: couple(`1998-12-01T08:30,${HUBBALLI}`, `1992-06-18T17:19,${BENGALURU}`),
    lines: [
      ['Caution', 'Dasha Sandhi (January 2027 and January 2062)'],
      ['No problem', 'Points 29.5/36, Nadi, Rashi (Bhakoot), Gana, Rajju, Vedha and Kuja Dosha'],
    ],
  },
  {
    name: 'only hostile yonis', result: 'Pass, with cautions', advice: /^No dosha fails this match\./,
    link: couple(`1997-07-03T10:23,${HUBBALLI}`, `1993-07-05T09:04,${MYSURU}`),
    lines: [['Caution', 'Yoni'], ['No problem', 'Points 29/36, Nadi, Rashi (Bhakoot), Gana, Rajju, Vedha, Kuja Dosha and Dasha Sandhi']],
  },
  {
    name: 'only enemy lords', result: 'Pass, with cautions', advice: /^No dosha fails this match\./,
    link: couple(`1995-05-23T06:42,${HUBBALLI}`, `1991-08-11T09:31,${MYSURU}`),
    lines: [['Caution', 'Graha Maitri'], ['No problem', 'Points 21/36, Nadi, Rashi (Bhakoot), Gana, Rajju, Vedha, Kuja Dosha and Dasha Sandhi']],
  },
  {
    name: 'a dosha that has an exception', result: 'Fail', advice: /^Every dosha that fails this match has an exception/,
    link: couple(`1997-11-05T17:52,${HUBBALLI}`, `1995-11-06T15:12,${BENGALURU}`),
    lines: [
      ['Fails the match', 'Bhakoot Dosha'],
      ['Caution', 'Kuja Dosha (groom)'],
      ['No problem', 'Points 25/36, Nadi, Gana, Rajju, Vedha and Dasha Sandhi'],
    ],
  },
  {
    name: 'nearly everything', result: 'Fail', advice: /^Ask an astrologer before deciding\./,
    link: couple(`1995-08-27T11:13,${HUBBALLI}`, `1991-12-08T20:56,${MYSURU}`),
    lines: [
      ['Fails the match', 'Score below 18, Nadi Dosha, Bhakoot Dosha and Rajju Dosha'],
      ['Caution', 'Kuja Dosha (both) and Dasha Sandhi (April 2043 and April 2059)'],
      ['No problem', 'Gana and Vedha'],
    ],
  },
  {
    name: 'the published sample couple', result: 'Fail', advice: /^Ask an astrologer before deciding\./, link: SAMPLE,
    lines: [
      ['Fails the match', 'Bhakoot Dosha and Rajju Dosha'],
      ['Caution', 'Kuja Dosha (groom)'],
      ['No problem', 'Points 19/36, Nadi, Gana, Vedha and Dasha Sandhi'],
    ],
  },
];

for (const c of CASES) {
  test(`overall result: ${c.name}`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`/${c.link}`);
    await setLanguage(page, 'en');
    await expect(page.locator('.verdict h3')).toHaveText('Overall result');
    await expect(page.locator('.result')).toHaveText(c.result);
    await expect(page.locator('.result + p')).toHaveText(c.advice);
    expect(await lines(page)).toEqual(c.lines);
    // The list further down says the same about each finding, the ones that decide the result first.
    const wanted = c.lines.filter(([meaning]) => meaning !== 'No problem').map(([meaning]) => meaning);
    const listed = await page.locator('.concerns li .hint').evaluateAll((all) => all.map((h) => h.textContent!.split(' · ')[0]));
    expect([...new Set(listed)]).toEqual(wanted);
    await expect(page.locator('.verdict .hint')).toHaveCount(0);
    await expect(page.locator('#accuracy li').nth(1)).toHaveText('The overall result stays the same.');
    expect(problems).toEqual([]);
  });
}

test('the result says when a birth time 5 minutes off could change it', async ({ page }) => {
  await page.goto(`/${UNSURE}`);
  await setLanguage(page, 'en');
  await expect(page.locator('.result')).toHaveText('Pass, with cautions');
  await expect(page.locator('.verdict .hint')).toHaveText('This could change if the birth time is 5 minutes off.');
  await expect(page.locator('#accuracy li').nth(1)).toHaveText('The overall result could also be: Pass.');
});

test('the result is in Kannada first, and in both languages when asked', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  await expect(page.locator('.result')).toHaveText('ಹೊಂದಾಣಿಕೆ ಇಲ್ಲ');
  expect((await lines(page)).map(([meaning]) => meaning)).toEqual(['ಹೊಂದಾಣಿಕೆಗೆ ಅಡ್ಡಿ', 'ಗಮನಿಸಬೇಕು', 'ತೊಂದರೆ ಇಲ್ಲ']);
  await setLanguage(page, 'both');
  await expect(page.locator('.result [lang=kn]')).toHaveText('ಹೊಂದಾಣಿಕೆ ಇಲ್ಲ');
  await expect(page.locator('.result [lang=en]')).toHaveText('Fail');
});

test('the result comes before everything else and is seen without scrolling, on phones and desktops', async ({ page }) => {
  for (const link of [SAMPLE, UNSURE]) {
    for (const [width, height] of [[320, 568], [390, 664], [768, 1024], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      await page.goto('about:blank');
      await page.goto(`/${link}`);
      await page.evaluate(() => document.fonts.ready);
      for (const lang of ['kn', 'en', 'both'] as const) {
        if (lang === 'both' && height < 600) continue; // two languages need a little scrolling on the smallest phone
        await setLanguage(page, lang);
        const [result, ...others] = await Promise.all(['.result', '.couple', '.score', '.staircase', '.concerns'].map((s) =>
          page.locator(s).first().evaluate((e) => { const { top, bottom } = e.getBoundingClientRect(); return { top: top + scrollY, bottom: bottom + scrollY }; })));
        expect(result.bottom, `${width}×${height}, ${lang}`).toBeLessThan(height);
        for (const other of others) expect(other.top, `${width}×${height}, ${lang}`).toBeGreaterThan(result.bottom);
      }
    }
  }
});

test('"how the result is decided" leads to the rule', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  await setLanguage(page, 'en');
  await page.locator('.verdict button').click();
  await expect(page.locator('#decided-title')).toBeFocused();
  await expect(page.locator('#decided-title')).toBeInViewport();
  await expect(page.locator('#decided')).toContainText('Kuja Dosha, Dasha Sandhi, hostile yonis and enemy rashi lords are cautions and do not fail a match on their own.');
  // The published app is strict: exceptions are named but change nothing.
  await expect(page.locator('#decided')).toContainText('They do not change the points or remove the dosha.');
});

test('on paper the result stands in a frame, without the button', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.result')).toBeVisible();
  await expect(page.locator('.verdict button')).toBeHidden();
  await expect(page.locator('#decided')).toBeVisible();
  expect(await page.locator('.verdict').evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('solid');
});
