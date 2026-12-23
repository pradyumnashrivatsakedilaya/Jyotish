/** Shows every text in Kannada, in English, or in both with Kannada first. */
import { type ComponentChildren, createContext } from 'preact';
import { useCallback, useContext } from 'preact/hooks';
import { type Words, en } from '../i18n/en.ts';
import { kn } from '../i18n/kn.ts';
import type { Label } from '../places/search.ts';

export const LANGS = ['kn', 'en', 'both'] as const;
export type Lang = (typeof LANGS)[number];
export const LangContext = createContext<Lang>('kn');

/**
 * A piece of text. Give it everything that belongs on one line, markup included: when both
 * languages are shown, English goes on a line of its own below the Kannada.
 */
export function T({ of }: { of: (w: Words) => ComponentChildren }) {
  const lang = useContext(LangContext);
  if (lang !== 'both') return <>{of(lang === 'en' ? en : kn)}</>;
  const [first, second] = [of(kn), of(en)];
  if (first === second) return <>{first}</>;
  return <><span lang="kn">{first}</span> <span lang="en" class="en">{second}</span></>;
}

/** The same as plain text, for labels, options and titles, which cannot hold markup. */
export function useText(): (of: (w: Words) => string) => string {
  const lang = useContext(LangContext);
  return useCallback((of) => {
    if (lang !== 'both') return of(lang === 'en' ? en : kn);
    const [first, second] = [of(kn), of(en)];
    return first === second ? first : `${first} / ${second}`;
  }, [lang]);
}

/** A place name in the language of `w`; Latin letters when no Kannada name is known. */
export const inWords = (w: Words, label: Label): string => (w === kn && label.kn) || label.en;
