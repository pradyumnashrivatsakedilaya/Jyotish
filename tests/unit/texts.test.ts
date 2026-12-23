import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allTexts } from '../../scripts/text-samples.ts';
import { en } from '../../src/i18n/en.ts';
import { kn } from '../../src/i18n/kn.ts';

const KANNADA = /[\u0c80-\u0cff]/;

describe('texts', () => {
  const [english, kannada] = [allTexts(en), allTexts(kn)];

  it('exist in both languages, without gaps', () => {
    expect(kannada.map((e) => e.path)).toEqual(english.map((e) => e.path));
    const bad = [...english, ...kannada].filter((e) => !e.text.trim() || /undefined|NaN|null|\[object|\s{2}|\s[.,;]/.test(e.text));
    expect(bad).toEqual([]);
  });

  it('are each in their own script', () => {
    expect(english.filter((e) => KANNADA.test(e.text))).toEqual([]);
    expect(kannada.filter((e) => !KANNADA.test(e.text)).map((e) => e.path)).toEqual(['form.am', 'form.pm']);
    // Latin words that are meant to stay in the Kannada text.
    const latin = kannada.map((e) => ({ ...e, text: e.text.replace(/\b(AM|PM|UTC|PDF|VedAstro|Muhurtha|D1|D9)\b/g, '') }));
    expect(latin.filter((e) => /[A-Za-z]/.test(e.text))).toEqual([]);
  });

  it('use well-formed Kannada', () => {
    // A vowel sign or virama needs a consonant before it, and two vowel signs never follow each other.
    const broken = /(^|[^\u0c95-\u0cb9\u0cde\u0cbc\u0ccd])[\u0cbe-\u0ccc\u0ccd]|[\u0cbe-\u0ccc][\u0cbe-\u0ccd]/u;
    expect(kannada.filter((e) => broken.test(e.text.normalize('NFC')))).toEqual([]);
  });

  it('follow the glossary document', () => {
    const glossary = readFileSync('docs/KANNADA_GLOSSARY.md', 'utf8');
    expect(kannada.filter((e) => !glossary.includes(`| ${e.text} | \`${e.path}\` |`))).toEqual([]);
  });
});

describe('terminology', () => {
  it('says Kuja Dosha and nothing else, everywhere in the project', () => {
    // Put together from pieces so that this file passes its own test.
    const banned = [
      ['mang', 'lik'], ['mang', 'alik'], ['mang', 'al dosh'], ['sev', 'vai'], ['chev', 'vai'], ['bh', 'om dosh'], ['ang', 'arak'],
      ['ಮಂಗಳ', ' ದೋಷ'], ['ಮಾಂಗ', 'ಲಿಕ'], ['ಮಂಗ', 'ಲಿಕ'], ['ಅಂಗಾ', 'ರಕ'], ['ಚೊವ್ವಾ', ' ದೋಷ'], ['ಮಂಗಳ', 'ದೋಷ'],
    ].map((parts) => parts.join(''));
    const own = ['src', 'tests', 'scripts', 'docs', 'public'].flatMap((dir) =>
      readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && /\.(ts|tsx|js|css|md|html|json|webmanifest|svg|txt)$/.test(f.name))
        .map((f) => join(f.parentPath, f.name)));
    // Place names are data: many villages are called something with "Mangal".
    const files = ['index.html', 'package.json', ...own.filter((f) => !f.includes('generated') && !f.includes('places-fixes'))];
    expect(files.length).toBeGreaterThan(50);
    const found = files.flatMap((file) => {
      const text = readFileSync(file, 'utf8').toLowerCase();
      return banned.filter((word) => text.includes(word)).map((word) => `${file}: ${word}`);
    });
    expect(found).toEqual([]);
  });
});
