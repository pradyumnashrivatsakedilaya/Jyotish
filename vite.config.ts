import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { buildExtras } from './scripts/build-extras.ts';

/** The headers the host will send, so the local preview behaves like the real site. */
const headers = Object.fromEntries(
  readFileSync('public/_headers', 'utf8').split('/assets/*')[0].split('\n').slice(1).filter(Boolean)
    .map((line) => line.trim().split(/: (.*)/s, 2) as [string, string]),
);

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    // Small files turned into data: addresses would be blocked by the security headers.
    assetsInlineLimit: 0,
  },
  plugins: [buildExtras()],
  preview: { headers },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
