import { expect, test } from '@playwright/test';
import { setLanguage, watch } from './helpers.ts';

/** The same couples every time. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

for (const part of [1, 2, 3, 4]) {
  test(`reports for many couples have no gaps in the text, part ${part}`, async ({ page }) => {
    const problems = watch(page);
    const next = random(part);
    const two = (n: number) => String(n).padStart(2, '0');
    const birth = () => {
      const day = `${1950 + Math.floor(next() * 57)}-${two(1 + Math.floor(next() * 12))}-${two(1 + Math.floor(next() * 28))}`;
      return `${day}T${two(Math.floor(next() * 24))}:${two(Math.floor(next() * 60))},${(8 + next() * 24).toFixed(3)},${(70 + next() * 24).toFixed(3)},330,`;
    };
    const seen = new Set<string>();
    await page.goto('/');
    for (let i = 0; i < 25; i++) {
      await page.evaluate((hash) => { location.hash = hash; }, `v=1&b=${birth()}&g=${birth()}&ay=lahiri&nd=mean`);
      for (const lang of ['kn', 'en'] as const) {
        await setLanguage(page, lang);
        const text = await page.locator('main').innerText();
        expect(text).not.toMatch(/undefined|NaN|null|\[object|Invalid/);
        if (lang === 'en') expect(text).not.toMatch(/[\u0c80-\u0cff]/);
        else expect(text.replace(/PDF|D1|D9|VedAstro|Muhurtha/g, '')).not.toMatch(/[A-Za-z]{3,}/);
        for (const name of await page.locator('.concerns li button').allInnerTexts()) seen.add(name);
      }
    }
    expect(seen.size).toBeGreaterThan(8);
    expect(problems).toEqual([]);
  });
}
