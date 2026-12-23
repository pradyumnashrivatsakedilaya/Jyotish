import { type Page, expect } from '@playwright/test';

/** Prokerala's published sample couple. Raman's rules give 19, the common method 20. */
export const SAMPLE = '#v=1&b=1970-01-15T08:00,9.9399,76.2602,330,Kochi&g=1968-03-13T08:00,9.9399,76.2602,330,Kochi&ay=lahiri&nd=mean';

export interface Entry {
  name?: string;
  /** Day, month, year. */
  date: [number, number, number];
  hour: string;
  minute: string;
  clock: 'am' | 'pm' | 'h24';
  /** Text to search for and, when it is not the first result, what the result must contain. */
  place?: { type: string; pick?: string };
  coordinates?: [string, string];
}

export async function enter(page: Page, who: 'bride' | 'groom', e: Entry) {
  const field = (name: string) => page.locator(`#${who}-${name}`);
  if (e.name) await field('name').fill(e.name);
  await field('day').fill(String(e.date[0]));
  await field('month').selectOption(String(e.date[1]));
  await field('year').fill(String(e.date[2]));
  await field('hour').fill(e.hour);
  await field('minute').fill(e.minute);
  await page.locator(`input[name=${who}-clock][value=${e.clock}]`).check();
  if (e.place) {
    await field('place').fill(e.place.type);
    const options = page.locator(`#${who}-place-list [role=option]`);
    await (e.place.pick ? options.filter({ hasText: e.place.pick }) : options).first().click();
  }
  if (e.coordinates) {
    await field('place-where').selectOption('coordinates');
    await field('place-latitude').fill(e.coordinates[0]);
    await field('place-longitude').fill(e.coordinates[1]);
  }
}

export const submit = (page: Page) => page.locator('button[type=submit]').click();

export async function expectScore(page: Page, score: string) {
  await expect(page.locator('.total')).toContainText(`${score}/36`);
}

export async function setLanguage(page: Page, lang: 'kn' | 'en' | 'both') {
  await page.locator(`input[name=language][value=${lang}]`).check();
}

/** Collects everything that should never happen while a page is open. */
export function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    // WebKit says this about the font when a server sends no caching headers. The preview server does not; the real one does.
    const preload = /preloaded using link preload but not used/.test(m.text());
    if (!preload && (m.type() === 'error' || m.type() === 'warning')) problems.push(`console: ${m.text()}`);
  });
  return problems;
}
