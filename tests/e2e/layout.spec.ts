import { expect, test } from '@playwright/test';
import { SAMPLE, setLanguage, watch } from './helpers.ts';

const LANGS = ['kn', 'en', 'both'] as const;

test('nothing is wider than the screen, down to small phones', async ({ page }) => {
  for (const [width, height] of [[320, 640], [360, 740], [700, 900], [899, 900], [900, 900], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    for (const hash of ['', SAMPLE]) {
      await page.goto('about:blank');
      await page.goto(`/${hash}`);
      for (const lang of LANGS) {
        await setLanguage(page, lang);
        await page.evaluate(() => document.fonts.ready);
        const found = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          cut: [...document.querySelectorAll('.box, button, th, td, .staircase > div > span, .verdict p, .verdict dt, .verdict dd')]
            .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => `${e.className}: ${e.textContent}`),
        }));
        expect(found, `${width}px, ${lang}, ${hash ? 'report' : 'form'}`).toEqual({ page: 0, cut: [] });
      }
    }
  }
});

test('bride and groom are side by side from 700px, in equal halves, and one below the other on phones', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  const both = (selector: string) => Promise.all([0, 1].map((i) => page.locator(selector).nth(i).boundingBox().then((b) => b!)));
  for (const [width, beside] of [[699, false], [700, true], [1280, true]] as const) {
    await page.setViewportSize({ width, height: 900 });
    const [bride, groom] = await both('.charts');
    expect([bride.y === groom.y, groom.x > bride.x], `${width}px`).toEqual([beside, beside]);
    const tables = await both('.positions');
    expect(Math.abs(tables[0].width - tables[1].width), `${width}px`).toBeLessThan(2);
    // The groom's table ends where the page's own text ends.
    const page_ = (await page.locator('#positions').boundingBox())!;
    expect(Math.abs(tables[1].x + tables[1].width - page_.x - page_.width), `${width}px`).toBeLessThan(2);
  }
});

test('the best wishes stand at the right edge, on every screen and on paper', async ({ page }) => {
  await page.goto('/');
  const wish = page.locator('.wish');
  const gap = () => page.locator('.top').evaluate((top) =>
    top.getBoundingClientRect().right - parseFloat(getComputedStyle(top).paddingRight) - top.querySelector('.wish')!.getBoundingClientRect().right);
  for (const width of [320, 390, 744, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(Math.abs(await gap()), `${width}px`).toBeLessThan(1);
  }
  await setLanguage(page, 'both');
  await expect(wish.locator('[lang=kn]')).toHaveText('ಎರಡೂ ಕುಟುಂಬಗಳಿಗೆ ಶುಭ ಹಾರೈಕೆಗಳು – ಶ್ರೀವತ್ಸ ಕೆದಿಲಾಯ');
  await expect(wish.locator('[lang=en]')).toHaveText('Best wishes to both families – Shrivatsa Kedilaya');
  await page.goto(`/${SAMPLE}`);
  await page.emulateMedia({ media: 'print' });
  await expect(wish).toBeVisible();
  expect(Math.abs(await gap()), 'print').toBeLessThan(1);
});

test('positions set by script are allowed by the security headers', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`/${SAMPLE}`);
  const bars = await page.locator('.track').first().locator('i').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().width));
  const frame = await page.locator('.bar').first().evaluate((e) => e.getBoundingClientRect().width);
  expect(bars.length).toBeGreaterThan(2);
  expect(Math.abs(bars.reduce((a, b) => a + b, 0) - frame)).toBeLessThan(2);
  expect(problems).toEqual([]);
});

test('printing: four to seven A4 pages with the fonts inside, no buttons', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can save a PDF from a test');
  await page.goto(`/${SAMPLE}`);
  await page.evaluate(() => document.fonts.ready);
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  const pages = pdf.match(/\/Type\s*\/Page\b/g)!.length;
  expect(pages).toBeGreaterThanOrEqual(4);
  expect(pages).toBeLessThanOrEqual(7);
  expect(pdf).toMatch(/NotoSansKannada/);
  expect(pdf).toMatch(/\/MediaBox\s*\[0 0 59[45][.\d]* 84[12]/);
  await page.emulateMedia({ media: 'print' });
  for (const hidden of ['.actions', '.segments', 'nav', '.torana']) await expect(page.locator(hidden).first()).toBeHidden();
  await expect(page.locator('.kootas thead')).toBeVisible();
});
