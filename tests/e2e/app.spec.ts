import { expect, test } from '@playwright/test';
import { SAMPLE, enter, expectScore, setLanguage, submit, watch } from './helpers.ts';

const COORDINATES: [string, string] = ['9.93988', '76.2602'];

test('the sample couple, typed in, gives the published result', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('ವಿವಾಹ ಹೊಂದಾಣಿಕೆ');
  await enter(page, 'bride', { date: [15, 1, 1970], hour: '8', minute: '00', clock: 'am', coordinates: COORDINATES });
  await enter(page, 'groom', { date: [13, 3, 1968], hour: '08', minute: '00', clock: 'h24', coordinates: COORDINATES });
  await expect(page.locator('.person').first().locator('.reading')).toContainText('ಅಶ್ವಿನಿ ನಕ್ಷತ್ರ, 3ನೇ ಪಾದ · ಮೇಷ ರಾಶಿ · ಮಕರ ಲಗ್ನ');
  await submit(page);

  await expectScore(page, '19');
  await setLanguage(page, 'en');
  await expect(page.locator('.result')).toHaveText('Fail');
  await expect(page.locator('.websites')).toContainText('Most websites would show 20 of 36');
  const given = page.locator('.kootas tbody .number');
  await expect(given).toHaveText(['1/1', '2/2', '0/3', '2/4', '5/5', '1/6', '0/7', '8/8']);
  await expect(page.locator('.concerns li button')).toHaveText(['Bhakoot Dosha', 'Rajju Dosha', 'Kuja Dosha (groom)']);
  await expect(page.locator('.kuja tbody tr').nth(2)).toContainText('Kuja Dosha (2nd house)');
  await expect(page.locator('.checks')).toContainText('The groom’s star is the 10th from the bride’s.');
  await expect(page.locator('.policy')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('South Indian chart: Mesha is second in the top row and the rest follow clockwise', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  const chart = page.locator('.chart').first();
  const at = await chart.locator('.box').evaluateAll((boxes) => {
    const frame = boxes[0].parentElement!.getBoundingClientRect();
    return boxes.map((b) => {
      const r = b.getBoundingClientRect();
      return [Math.floor((4 * (r.x + r.width / 2 - frame.x)) / frame.width), Math.floor((4 * (r.y + r.height / 2 - frame.y)) / frame.height)];
    });
  });
  // Column and row of Mesha, Vrishabha, … Meena.
  expect(at).toEqual([[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]]);
  await expect(chart.locator('.r0')).toHaveText('ಮೇಷಚಶ');
  await expect(chart.locator('.lagna')).toHaveText('ಮಕರಲರ');
});

test('language: Kannada first, then English, then both, and the choice is kept', async ({ page }) => {
  await page.goto(`/${SAMPLE}`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'kn');
  await expect(page.locator('#kuja-title')).toHaveText('ಕುಜ ದೋಷ');
  await setLanguage(page, 'en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#kuja-title')).toHaveText('Kuja Dosha');
  expect(await page.locator('main').innerText()).not.toMatch(/[\u0c80-\u0cff]/);
  await setLanguage(page, 'both');
  await expect(page.locator('#kuja-title')).toContainText('ಕುಜ ದೋಷ');
  await expect(page.locator('#kuja-title')).toContainText('Kuja Dosha');
  await page.reload();
  await expect(page.locator('#kuja-title')).toContainText('Kuja Dosha');
});

test('Kannada and English spellings find places, villages included', async ({ page }) => {
  await page.goto('/');
  const place = page.locator('#bride-place');
  const first = page.locator('#bride-place-option-0');
  await place.fill('ಶಿವಮೊಗ್ಗ');
  await expect(first).toContainText('ಶಿವಮೊಗ್ಗ');
  await place.fill('Shimoga');
  await expect(first).toContainText('ಶಿವಮೊಗ್ಗ');
  await place.fill('Hosahalli, Tiptur');
  await page.locator('.person').first().locator('.villages input').check();
  await expect(page.locator('#bride-place-list')).toContainText('Hosahalli');
  await place.press('Enter');
  await expect(place).toHaveValue(/Hosahalli/);
  await page.locator('#groom-place-where').selectOption('abroad');
  await page.locator('#groom-place').fill('boston');
  await expect(page.locator('#groom-place-option-0')).toContainText('Boston');
});

test('typing over a chosen place forgets it', async ({ page }) => {
  await page.goto('/');
  const place = page.locator('#bride-place');
  await place.fill('Mysuru');
  await page.locator('#bride-place-option-0').click();
  await expect(place).toHaveValue('ಮೈಸೂರು, ಮೈಸೂರು, ಕರ್ನಾಟಕ');
  await expect(page.locator('.chosen')).toContainText('12.30°');
  await place.pressSequentially('x');
  await expect(page.locator('.chosen')).toHaveCount(0);
  await submit(page);
  await expect(page.locator('#bride-place-error')).toHaveText('ಪಟ್ಟಿಯಿಂದ ಊರನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.');
});

test('a birth after midnight asks which night it was', async ({ page }) => {
  await page.goto('/');
  await enter(page, 'bride', { date: [14, 8, 1996], hour: '1', minute: '30', clock: 'am', place: { type: 'Mysuru' } });
  await enter(page, 'groom', { date: [3, 2, 1993], hour: '9', minute: '10', clock: 'pm', place: { type: 'Karkala' } });
  await submit(page);
  await expect(page.locator('#bride-night-error')).toBeVisible();
  await expect(page.locator('input[name=bride-night]').first()).toBeFocused();
  await expect(page.locator('.night label')).toHaveText([
    /13 ಆಗಸ್ಟ್ \(ಮಂಗಳವಾರ\).*14 ಆಗಸ್ಟ್ \(ಬುಧವಾರ\)/, /14 ಆಗಸ್ಟ್ \(ಬುಧವಾರ\).*15 ಆಗಸ್ಟ್ \(ಗುರುವಾರ\)/,
  ]);
  await page.locator('input[name=bride-night][value=dateIsNext]').check();
  await expect(page.locator('.person').first().locator('.reading')).toContainText('15 ಆಗಸ್ಟ್ 1996');
  await submit(page);
  await expect(page.locator('.hero .who').first()).toContainText('ಗುರುವಾರ, 15 ಆಗಸ್ಟ್ 1996');
});

test('missing and impossible entries are named, and the first one gets the cursor', async ({ page }) => {
  await page.goto('/');
  await setLanguage(page, 'en');
  await submit(page);
  await expect(page.locator('#bride-day')).toBeFocused();
  await expect(page.locator('.error:visible')).toHaveCount(7);
  await page.locator('#bride-day').fill('31');
  await page.locator('#bride-month').selectOption('2');
  await page.locator('#bride-year').fill('1995');
  await expect(page.locator('#bride-date-error')).toHaveText('There is no such date. Please check it.');
});

test('typing 07 asks for morning or evening, typing 19 does not', async ({ page }) => {
  await page.goto('/');
  const hour = page.locator('#bride-hour');
  const chosen = page.locator('input[name=bride-clock]:checked');
  const error = page.locator('#bride-time-error');
  await hour.pressSequentially('07');
  await page.locator('#bride-minute').fill('30');
  await expect(chosen).toHaveCount(0);
  await submit(page);
  // The cursor goes to the first problem a moment later. Typing before that would end up there.
  await expect(page.locator('#bride-day')).toBeFocused();
  await expect(error).toHaveText('AM, PM ಅಥವಾ 24 ಗಂಟೆ ಆಯ್ಕೆ ಮಾಡಿ.');
  await hour.fill('');
  await hour.pressSequentially('19');
  await expect(chosen).toHaveValue('h24');
  await expect(error).toBeHidden();
  await hour.press('Backspace');
  await expect(chosen).toHaveCount(0);
});

test('coordinates: asked for only after trying to go on, and only the wrong one is marked', async ({ page }) => {
  await page.goto('/');
  await setLanguage(page, 'en');
  await page.locator('#bride-place-where').selectOption('coordinates');
  const [latitude, longitude] = [page.locator('#bride-place-latitude'), page.locator('#bride-place-longitude')];
  const error = page.locator('#bride-place-error');
  await latitude.focus();
  await page.locator('#bride-name').focus();
  await expect(error).toBeHidden();
  await submit(page);
  await expect(page.locator('#bride-day')).toBeFocused();
  await expect(error).toHaveText('Enter the latitude and longitude.');
  await latitude.fill('95');
  await longitude.fill('76.64');
  await expect(error).toHaveText('Latitude must be between -66 and 66.');
  await expect(latitude).toHaveAttribute('aria-invalid', 'true');
  await expect(longitude).toHaveAttribute('aria-invalid', 'false');
  await latitude.fill('12.3');
  await expect(error).toBeHidden();
});

test('a 1943 birth in India is read as UTC+6:30', async ({ page }) => {
  await page.goto('/');
  await setLanguage(page, 'en');
  await enter(page, 'bride', { date: [10, 6, 1943], hour: '10', minute: '00', clock: 'am', place: { type: 'Mysuru' } });
  await enter(page, 'groom', { date: [10, 6, 1941], hour: '10', minute: '00', clock: 'am', place: { type: 'Mysuru' } });
  await expect(page.locator('.notice')).toHaveCount(1);
  await expect(page.locator('.notice')).toContainText('UTC+6:30');
  await submit(page);
  await page.locator('.actions button').first().click();
  const link = await page.locator('#share-link').inputValue();
  expect(link).toContain('b=1943-06-10T10:00,12.298,76.639,390,Mysuru');
  expect(link).toContain('g=1941-06-10T10:00,12.298,76.639,330,Mysuru');
});

test('back, forward, reload and "change details" keep what was typed', async ({ page }) => {
  await page.goto('/');
  await enter(page, 'bride', { name: 'Asha', date: [14, 8, 1996], hour: '6', minute: '45', clock: 'am', place: { type: 'Mysuru' } });
  await enter(page, 'groom', { name: 'Ravi', date: [3, 2, 1993], hour: '9', minute: '10', clock: 'pm', place: { type: 'Karkala' } });
  await submit(page);
  await expect(page.locator('.hero')).toContainText('Asha');
  const score = (await page.locator('.total').textContent())!;
  await expect(page).toHaveTitle('ವಿವಾಹ ಹೊಂದಾಣಿಕೆ: Asha – Ravi');
  await page.goBack();
  await expect(page.locator('#bride-name')).toHaveValue('Asha');
  await expect(page.locator('#groom-place')).toHaveValue(/ಕಾರ್ಕಳ/);
  await page.goForward();
  await expect(page.locator('.total')).toHaveText(score);
  await page.reload();
  await expect(page.locator('.total')).toHaveText(score);
  await page.locator('.actions button').last().click();
  await expect(page.locator('#groom-name')).toHaveValue('Ravi');
});
