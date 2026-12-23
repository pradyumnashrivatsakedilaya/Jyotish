import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { enter, expectScore, submit } from './helpers.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
};

/** A server the test can switch off, which is the most honest way of being offline. */
function serve(root: string): Promise<Server> {
  const server = createServer((request, response) => {
    const path = join(root, request.url === '/' ? 'index.html' : request.url!.split('?')[0]);
    if (!existsSync(path) || !statSync(path).isFile()) return void response.writeHead(404).end();
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(response);
  });
  return new Promise((resolve) => { server.listen(0, 'localhost', () => resolve(server)); });
}

test('after one visit everything works with the server gone, villages already used included', async ({ page }) => {
  const root = '.cache/e2e';
  const server = await serve(root);
  const url = `http://localhost:${(server.address() as AddressInfo).port}/`;
  await page.goto(url);
  // Stored completely and in charge of this page.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.locator('.person').first().locator('.villages input').check();
  await page.locator('#bride-place').fill('Hosahalli, Tiptur');
  await expect(page.locator('#bride-place-option-0')).toContainText('Hosahalli');

  server.closeAllConnections();
  await new Promise((done) => { server.close(done); });
  await expect(page.evaluate(() => fetch('not-stored').then(() => 'answered', () => 'no server'))).resolves.toBe('no server');

  await page.reload();
  await page.locator('.person').first().locator('.villages input').check();
  await enter(page, 'bride', { date: [14, 8, 1996], hour: '6', minute: '45', clock: 'am', place: { type: 'Hosahalli, Tiptur' } });
  await enter(page, 'groom', { date: [3, 2, 1993], hour: '9', minute: '10', clock: 'pm', place: { type: 'Karkala' } });
  await submit(page);
  await expectScore(page, '20');
  // Pictures and letters come from storage too.
  expect(await page.evaluate(() => document.fonts.check("17px 'Noto Sans Kannada'", 'ಕ'))).toBe(true);
  await page.locator('#groom-place, .torana').first().waitFor();
  await page.goto(`${url}licences.txt`);
  await expect(page.locator('body')).toContainText('SIL OPEN FONT LICENSE');
});

test('the service worker lists every file the app needs', () => {
  const worker = readFileSync('.cache/e2e/sw.js', 'utf8');
  const html = readFileSync('.cache/e2e/index.html', 'utf8');
  for (const [, file] of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) expect(worker).toContain(`"${file}"`);
  expect(worker).not.toContain('__');
});
