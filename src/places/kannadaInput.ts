/** Reads a place name typed in Kannada script as Latin letters, for searching only. */

const CONSONANT: Record<string, string> = {
  ಕ: 'k', ಖ: 'kh', ಗ: 'g', ಘ: 'gh', ಙ: 'n', ಚ: 'ch', ಛ: 'ch', ಜ: 'j', ಝ: 'j', ಞ: 'n',
  ಟ: 't', ಠ: 'th', ಡ: 'd', ಢ: 'dh', ಣ: 'n', ತ: 't', ಥ: 'th', ದ: 'd', ಧ: 'dh', ನ: 'n',
  ಪ: 'p', ಫ: 'ph', ಬ: 'b', ಭ: 'bh', ಮ: 'm', ಯ: 'y', ರ: 'r', ಱ: 'r', ಲ: 'l', ಳ: 'l', ೞ: 'l', ವ: 'v',
  ಶ: 'sh', ಷ: 'sh', ಸ: 's', ಹ: 'h',
};
const VOWEL: Record<string, string> = {
  ಅ: 'a', ಆ: 'a', ಇ: 'i', ಈ: 'i', ಉ: 'u', ಊ: 'u', ಋ: 'ru', ಎ: 'e', ಏ: 'e', ಐ: 'ai', ಒ: 'o', ಓ: 'o', ಔ: 'au',
};
const SIGN: Record<string, string> = {
  'ಾ': 'a', 'ಿ': 'i', 'ೀ': 'i', 'ು': 'u', 'ೂ': 'u', 'ೃ': 'ru', 'ೆ': 'e', 'ೇ': 'e', 'ೈ': 'ai',
  'ೊ': 'o', 'ೋ': 'o', 'ೌ': 'au',
};
const VIRAMA = '್';
const LABIAL = new Set(['ಪ', 'ಫ', 'ಬ', 'ಭ', 'ಮ']);

export const hasKannada = (s: string): boolean => /[\u0c80-\u0cff]/.test(s);

export function kannadaToLatin(text: string): string {
  const chars = [...text.normalize('NFC')].filter((c) => c !== '\u200c' && c !== '\u200d' && c !== '\u0cbc');
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const next = chars[i + 1];
    if (CONSONANT[c]) {
      out += CONSONANT[c];
      if (next === VIRAMA) i++;
      else if (next !== undefined && SIGN[next]) {
        out += SIGN[next];
        i++;
      } else out += 'a';
    } else if (VOWEL[c]) out += VOWEL[c];
    else if (c === 'ಂ') out += next !== undefined && LABIAL.has(next) ? 'm' : 'n';
    else if (c === 'ಃ') out += 'h';
    else out += c;
  }
  return out;
}
