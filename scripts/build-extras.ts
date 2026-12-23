/** Adds the last two files to a build: the service worker, which lists all others, and the licences. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

function licences(): string {
  const astronomy = /MIT License[\s\S]*?(?=\*\/)/.exec(read('node_modules/astronomy-engine/astronomy.js'))![0].replace(/^ {4}/gm, '');
  const parts: [string, string][] = [
    ['Places: GeoNames, https://www.geonames.org/', 'Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/\nChanged: selected, corrected, shortened and merged with Kannada names. See docs/PLACES.md in the source.'],
    ['Kannada place names: Wikidata, https://www.wikidata.org/', 'Creative Commons CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/'],
    ['Font: Noto Sans Kannada, https://github.com/notofonts/kannada', read('node_modules/@fontsource-variable/noto-sans-kannada/LICENSE')],
    ['Astronomy Engine, https://github.com/cosinekitty/astronomy', astronomy],
    ['Preact, https://preactjs.com/', read('node_modules/preact/LICENSE')],
  ];
  return parts.map(([name, text]) => `${name}\n\n${text.trim()}\n`).join(`\n${'-'.repeat(72)}\n\n`);
}

export function buildExtras(): Plugin {
  return {
    name: 'build-extras',
    apply: 'build',
    writeBundle({ dir }) {
      writeFileSync(join(dir!, 'licences.txt'), licences());
      const files = readdirSync(dir!, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && !/^(_headers|sw\.js|\.DS_Store)$/.test(f.name))
        .map((f) => join(f.parentPath, f.name).slice(dir!.length + 1).replaceAll('\\', '/'))
        .sort();
      const isPlace = (file: string) => file.endsWith('.json');
      // The server sends index.html for the bare address and may redirect its full name.
      const app = files.filter((f) => !isPlace(f)).map((f) => (f === 'index.html' ? './' : f));
      const version = createHash('sha256');
      for (const file of files) version.update(file).update(readFileSync(join(dir!, file)));
      const worker = read('src/sw.js')
        .replace('__VERSION__', version.digest('hex').slice(0, 12))
        .replace("['__APP_FILES__']", JSON.stringify(app))
        .replace("['__PLACE_FILES__']", JSON.stringify(files.filter(isPlace)));
      writeFileSync(join(dir!, 'sw.js'), worker);
    },
  };
}
