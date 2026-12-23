/** The eight kootas: what each partner has, the points, and what the count means. */
import type { Chart } from '../engine/chart.ts';
import { type Placement, countFrom } from '../engine/zodiac.ts';
import type { KootaFacts, Words } from '../i18n/en.ts';
import type { KootaId } from '../rules/kootas.ts';
import { RAMAN_VARNA } from '../rules/tables/raman.ts';
import { GANA, RASHI_LORD, YONI, nadiOfStar } from '../rules/tables/shared.ts';
import { points } from './format.ts';
import { T } from './lang.tsx';
import type { Report } from './report.ts';

export function kootaFacts(bride: Chart, groom: Chart): KootaFacts {
  const [b, g] = [bride.grahas.chandra, groom.grahas.chandra];
  return {
    starCount: countFrom(b.nakshatra, g.nakshatra, 27), rashiCount: countFrom(b.rashi, g.rashi, 12),
    star: b.nakshatra, nadi: nadiOfStar(b.nakshatra),
  };
}

/** What a koota reads from one Moon. */
const VALUE: Record<KootaId, (w: Words, moon: Placement) => string> = {
  varna: (w, m) => w.varna[RAMAN_VARNA[m.rashi]],
  vashya: (w, m) => w.rashi[m.rashi],
  tara: (w, m) => w.nakshatra[m.nakshatra],
  yoni: (w, m) => w.yoni[YONI[m.nakshatra]],
  maitri: (w, m) => w.graha[RASHI_LORD[m.rashi]],
  gana: (w, m) => w.gana[GANA[m.nakshatra]],
  bhakoot: (w, m) => w.rashi[m.rashi],
  nadi: (w, m) => w.nadi[nadiOfStar(m.nakshatra)],
};

export function KootaTable({ report: { match, bride, groom } }: { report: Report }) {
  const facts = kootaFacts(bride.chart, groom.chart);
  return (
    <section id="kootas" aria-labelledby="kootas-title">
      <h2 id="kootas-title" tabIndex={-1}><T of={(w) => w.kootas.title} /></h2>
      <table class="kootas">
        <thead>
          <tr>
            <th scope="col"><T of={(w) => w.kootas.koota} /></th>
            <th scope="col"><T of={(w) => w.bride} /></th>
            <th scope="col"><T of={(w) => w.groom} /></th>
            <th scope="col" class="number"><T of={(w) => w.kootas.points} /></th>
            <th scope="col"><T of={(w) => w.kootas.meaning} /></th>
          </tr>
        </thead>
        <tbody>
          {match.kootas.map((k) => (
            <tr key={k.id}>
              <th scope="row"><T of={(w) => w.koota[k.id].name} /><small><T of={(w) => w.koota[k.id].about} /></small></th>
              <td class="bride">
                <small><T of={(w) => w.bride} /></small>
                <T of={(w) => VALUE[k.id](w, bride.chart.grahas.chandra)} />
              </td>
              <td class="groom">
                <small><T of={(w) => w.groom} /></small>
                <T of={(w) => VALUE[k.id](w, groom.chart.grahas.chandra)} />
              </td>
              <td class="number"><b>{points(k.points)}</b>/{k.max}</td>
              <td class="meaning"><T of={(w) => w.outcome[k.outcome](facts)} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}><T of={(w) => w.kootas.total} /></th>
            <td class="number"><b>{points(match.total)}</b>/36</td>
            <td class="meaning" />
          </tr>
        </tfoot>
      </table>
      <p class="hint"><T of={(w) => w.kootas.varnaNote} /></p>
      <p class="hint"><T of={(w) => w.kootas.ganaNote} /></p>
    </section>
  );
}
