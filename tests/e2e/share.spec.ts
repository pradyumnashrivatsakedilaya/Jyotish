import { expect, test } from '@playwright/test';
import { SAMPLE, enter, expectScore, setLanguage, submit, watch } from './helpers.ts';

test('a shared link gives the same report on another device', async ({ page, browser, browserName }) => {
  await page.goto('/');
  await enter(page, 'bride', { name: 'Asha', date: [14, 8, 1996], hour: '6', minute: '45', clock: 'am', place: { type: 'Mysuru' } });
  await enter(page, 'groom', { name: 'ರವಿ', date: [3, 2, 1993], hour: '9', minute: '10', clock: 'pm', place: { type: 'Karkala' } });
  await submit(page);
  const report = await page.locator('.report').innerText();
  await page.locator('.actions button').first().click();
  const link = page.locator('#share-link');
  expect(await link.inputValue()).not.toMatch(/Asha|bn=|gn=/);
  await page.locator('dialog input[type=checkbox]').check();
  await expect(link).toHaveValue(/&bn=Asha&gn=/);
  const url = await link.inputValue();
  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.locator('dialog button.primary').click();
    await expect(page.locator('dialog [role=status]')).toHaveText('ನಕಲಾಗಿದೆ');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  }

  const other = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
  const opened = await other.newPage();
  await opened.goto(url);
  // The link has only English place names; the Kannada ones and the district are looked up again.
  await expect(opened.locator('.hero')).toContainText('ಮೈಸೂರು, ಮೈಸೂರು, ಕರ್ನಾಟಕ');
  await expect(opened.locator('.hero')).toContainText('ಕಾರ್ಕಳ');
  expect((await opened.locator('.report').innerText())).toBe(report);

  // Changing details starts from the link's values and takes them out of the address.
  await opened.locator('.actions button').last().click();
  await expect(opened.locator('#groom-name')).toHaveValue('ರವಿ');
  await expect(opened.locator('#bride-place')).toHaveValue('ಮೈಸೂರು, ಮೈಸೂರು, ಕರ್ನಾಟಕ');
  expect(new URL(opened.url()).hash).toBe('');
  await opened.goBack();
  await expect(opened.locator('.hero')).toContainText('Asha');
  await other.close();
});

test('damaged and newer links are explained', async ({ page }) => {
  await page.goto(`/${SAMPLE.slice(0, 60)}`);
  await expect(page.locator('main [role=alert]').first()).toContainText('ಈ ಲಿಂಕ್ ಅಪೂರ್ಣವಾಗಿದೆ');
  await page.goto('about:blank');
  await page.goto(`/${SAMPLE.replace('v=1', 'v=2')}`);
  await expect(page.locator('main [role=alert]').first()).toContainText('ಈ ಲಿಂಕ್ ಹೊಸ ಆವೃತ್ತಿಯದು');
  await page.goto(`/${SAMPLE}`);
  await expectScore(page, '19');
});

test('birth details never leave the device', async ({ page, baseURL }) => {
  const problems = watch(page);
  const requests: string[] = [];
  page.context().on('request', (r) => requests.push([r.method(), r.url(), r.postData() ?? '', JSON.stringify(r.headers())].join(' ')));
  await page.goto('/');
  await enter(page, 'bride', { name: 'Asha', date: [14, 8, 1996], hour: '6', minute: '45', clock: 'am', place: { type: 'Mysuru' } });
  await page.locator('.person').last().locator('.villages input').check();
  await enter(page, 'groom', { name: 'Ravi', date: [3, 2, 1993], hour: '9', minute: '10', clock: 'pm', place: { type: 'Hosahalli, Tiptur' } });
  await submit(page);
  await setLanguage(page, 'both');
  await page.locator('.actions button').first().click();
  const link = await page.locator('#share-link').inputValue();
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.locator('#positions')).toBeVisible();

  expect(requests.length).toBeGreaterThan(5);
  for (const request of requests.filter((r) => !r.startsWith('GET about:'))) {
    const [method, url] = request.split(' ');
    expect(method).toBe('GET');
    expect(url.startsWith(baseURL!)).toBe(true);
    expect(new URL(url).search).toBe('');
    expect(request).not.toMatch(/Asha|Ravi|Mysuru|Hosahalli|1996|1993|12\.298|v=1/);
  }
  expect(problems).toEqual([]);
});
