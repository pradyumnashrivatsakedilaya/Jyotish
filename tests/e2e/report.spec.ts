/**
 * Does every value stand in the right place, under the right person? The sample couple's answers
 * come from the published report, or were worked out by hand from the longitudes printed in it.
 */
import { expect, test } from '@playwright/test';
import { PUBLISHED } from '../fixtures/published-charts.ts';
import { SAMPLE, setLanguage } from './helpers.ts';

const RASHI = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const LETTERS: Record<string, string> = {
  Lagna: 'La', Ravi: 'Su', Chandra: 'Mo', Kuja: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
};
const CHARTS = {
  'bride, rashi': 'Mesha: Chandra, Shani; Simha: Ketu; Tula: Guru; Dhanu: Budha, Shukra; Makara: Lagna, Ravi; Kumbha: Kuja, Rahu',
  'bride, navamsa': 'Mesha: Rahu; Mithuna: Lagna, Chandra, Kuja, Shani; Tula: Ketu; Dhanu: Budha, Shukra; Makara: Ravi, Guru',
  'groom, rashi': 'Simha: Chandra, Guru; Kanya: Ketu; Kumbha: Ravi, Budha, Shukra; Meena: Lagna, Kuja, Shani, Rahu',
  'groom, navamsa': 'Vrishabha: Guru; Mithuna: Ravi, Chandra; Kanya: Ketu; Tula: Budha; Vrischika: Shukra; Dhanu: Shani; '
    + 'Kumbha: Lagna, Kuja; Meena: Rahu',
};

/** The dasha section looks 50 years ahead from today, so these tests always run on the same day. */
const TODAY = '2026-12-23T12:00:00+05:30';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto(`/${SAMPLE}`);
  await setLanguage(page, 'en');
});

test('charts: bride and groom, rashi and navamsa, as drawn and as read aloud', async ({ page }) => {
  const charts = page.locator('.chart');
  const spoken = await charts.evaluateAll((all) => all.map((c) => c.getAttribute('aria-label')!.split('. ')[1]));
  expect(spoken).toEqual(Object.values(CHARTS));
  const drawn = await charts.evaluateAll((all) => all.map((c) => [...c.querySelectorAll('.box')]
    .map((box) => [box.querySelector('small')!.textContent!, ...[...box.querySelectorAll('.short')].map((s) => s.textContent!)])
    .filter((box) => box.length > 1)));
  const expected = Object.values(CHARTS).map((text) => text.split('; ').map((box) => {
    const [rashi, names] = box.split(': ');
    return [rashi, ...names.split(', ').map((name) => LETTERS[name])];
  }));
  expect(drawn).toEqual(expected);
});

test('kootas: what each partner has', async ({ page }) => {
  const column = (who: string) => page.locator(`.kootas tbody .${who}`).evaluateAll((cells) => cells.map((c) => c.lastChild!.textContent));
  expect(await column('bride')).toEqual(['Vaishya', 'Mesha', 'Ashwini', 'Horse', 'Kuja', 'Deva', 'Mesha', 'Adi']);
  expect(await column('groom')).toEqual(['Kshatriya', 'Simha', 'Makha', 'Rat', 'Ravi', 'Rakshasa', 'Simha', 'Antya']);
});

test('Kuja Dosha: each partner from each point, and the sentence at the top', async ({ page }) => {
  const rows = await page.locator('.kuja tbody tr').evaluateAll((all) => all.map((r) => [...r.children].map((c) => c.textContent)));
  expect(rows).toEqual([
    ['From Lagna', 'Exempt (2nd house, in Kumbha)', 'None (1st house)'],
    ['From Chandra', 'None (11th house)', 'Exempt (8th house, in Meena)'],
    ['From Shukra', 'None (3rd house)', 'Kuja Dosha (2nd house)'],
  ]);
  await expect(page.locator('.kuja thead th')).toHaveText(['BrideKuja in Kumbha', 'GroomKuja in Meena']);
  await expect(page.locator('.concerns li p:first-of-type')).toHaveText([
    'The groom’s rashi is the 5th from the bride’s. Not favourable.', 'Both stars are in Pada Rajju.', 'Kuja is in the 2nd house from Shukra.',
  ]);
});

test('positions: the bride’s as published, and the groom’s own', async ({ page }) => {
  const tables = await page.locator('.positions tbody').evaluateAll((all) => all.map((t) => [...t.children].map((r) => [...r.children].map((c) => c.textContent!))));
  const longitude = (text: string) => {
    const [, rashi, degree, minute] = /^(\w+) (\d+)°(\d+)′$/.exec(text)!;
    return RASHI.indexOf(rashi) * 30 + Number(degree) + Number(minute) / 60;
  };
  const [bride, groom] = tables;
  const { lagna, grahas } = PUBLISHED[0];
  for (const [name, value] of Object.entries({ lagna, ...grahas })) {
    const row = bride.find((r) => r[0].toLowerCase().startsWith(name))!;
    // Minutes are cut off, not rounded, so up to one minute less is right.
    expect(Math.abs(longitude(row[1]) + 0.5 / 60 - value), name).toBeLessThan(0.7 / 60);
  }
  expect(bride[0].slice(1)).toEqual(['Makara 18°53′', 'Shravana, 3', 'Mithuna']);
  expect(groom[0].slice(1)).toEqual(['Meena 23°39′', 'Revati, 3', 'Kumbha']);
  expect(groom[2].slice(1)).toEqual(['Simha 6°57′', 'Makha, 3', 'Mithuna']);
});

test('dasha: the running one contains today, in the table and in the sentence', async ({ page }) => {
  const running = await page.locator('.dates tr.now').evaluateAll((all) => all.map((r) => [...r.children].map((c) => c.firstChild!.textContent!)));
  const sentences = await page.locator('.balance dd:last-child').allTextContents();
  expect(running.length).toBe(2);
  for (const [i, [lord, from, to]] of running.entries()) {
    expect(Date.parse(from)).toBeLessThan(Date.parse(TODAY));
    expect(Date.parse(to)).toBeGreaterThan(Date.parse(TODAY));
    expect(sentences[i]).toBe(`Now: ${lord} Dasha until ${to}`);
  }
  // Both Moons are in stars of Ketu, Ashwini and Magha. The order after Ketu is always the same.
  for (const table of await page.locator('.dates tbody').all()) {
    expect((await table.locator('th').evaluateAll((all) => all.map((c) => c.firstChild!.textContent))).slice(0, 6))
      .toEqual(['Ketu', 'Shukra', 'Ravi', 'Chandra', 'Kuja', 'Rahu']);
  }
});

test('dasha: the bars are each partner’s own, from the running dasha on', async ({ page }) => {
  for (const i of [0, 1]) {
    const bars = await page.locator('.track').nth(i).locator('i').evaluateAll((all) => all.map((b) => b.getAttribute('title')));
    const rows = await page.locator('.dates tbody').nth(i).locator('tr').evaluateAll((all) => all.map((r) => [...r.children].map((c) => c.firstChild!.textContent!)));
    const ahead = rows.filter(([, , to]) => Date.parse(to) > Date.parse(TODAY));
    expect(ahead.length).toBeGreaterThan(2);
    expect(bars).toEqual(ahead.map(([lord, from, to]) => `${lord} Dasha: ${from} – ${to}`));
  }
});

test('dasha sandhi: both changes, each under the right partner', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/#v=1&b=1996-08-14T06:45,12.298,76.639,330,Mysuru&g=1993-02-03T21:10,13.223,75.01,330,Karkala&ay=lahiri&nd=mean');
  await setLanguage(page, 'en');
  const found = await page.locator('.sandhi li').evaluateAll((all) => all.map((li) => [...li.querySelectorAll('p')].map((p) => p.textContent)));
  expect(found).toEqual([
    ['Within 12 months (gap: 192 days)', 'Bride: Chandra to Kuja, 8 March 2046', 'Groom: Shani to Budha, 16 September 2046'],
    ['Within 6 months (gap: 174 days)', 'Bride: Rahu to Guru, 9 March 2071 (Rahu–Brihaspati Sandhi)', 'Groom: Ketu to Shukra, 16 September 2070'],
  ]);
  await expect(page.locator('.concerns li').last()).toContainText('March 2071');
});
