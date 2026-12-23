/**
 * South Indian chart: every rashi has a fixed box. Mesha is the second box of the top
 * row and the rest follow clockwise. The boxes are placed by class in styles.css.
 */
import type { ComponentChildren } from 'preact';
import type { Chart } from '../engine/chart.ts';
import { GRAHAS } from '../engine/zodiac.ts';
import type { Words } from '../i18n/en.ts';
import { T, useText } from './lang.tsx';

type Division = 'd1' | 'd9';

interface Props {
  chart: Chart;
  division: Division;
  children: ComponentChildren;
}

export function SouthIndianChart({ chart, division, children }: Props) {
  const text = useText();
  const rashiOf = (p: { rashi: number; navamsa: number }) => (division === 'd1' ? p.rashi : p.navamsa);
  const lagna = rashiOf(chart.lagna);
  const inRashi = (rashi: number) => GRAHAS.filter((g) => rashiOf(chart.grahas[g]) === rashi);
  const describe = (w: Words) => w.rashi
    .map((name, rashi) => [name, [...(rashi === lagna ? [w.lagna] : []), ...inRashi(rashi).map((g) => w.graha[g])]] as const)
    .filter(([, names]) => names.length)
    .map(([name, names]) => `${name}: ${names.join(', ')}`)
    .join('; ');

  return (
    <div class="chart" role="img" aria-label={text((w) => `${w.charts[division]}. ${describe(w)}`)}>
      {Array.from({ length: 12 }, (_, rashi) => (
        <div key={rashi} class={`box r${rashi}${rashi === lagna ? ' lagna' : ''}`}>
          <small><T of={(w) => w.rashi[rashi]} /></small>
          <p>
            {rashi === lagna && <b><Short of={(w) => w.lagnaShort} /></b>}
            {inRashi(rashi).map((g) => <span key={g}><Short of={(w) => w.grahaShort[g]} /></span>)}
          </p>
        </div>
      ))}
      <div class="middle">{children}</div>
    </div>
  );
}

/** Chart letters. When both languages are shown the boxes only have room for the Kannada ones. */
const Short = ({ of }: { of: (w: Words) => string }) => <span class="short"><T of={of} /></span>;
