/** The whole report. Nothing in it is folded away, so what is printed is complete. */
import { useState } from 'preact/hooks';
import { GRAHAS } from '../engine/zodiac.ts';
import type { Words } from '../i18n/en.ts';
import { Dasha } from './Dasha.tsx';
import { DoshaList, KujaDosha } from './Doshas.tsx';
import { KootaTable } from './KootaTable.tsx';
import { ShareDialog } from './ShareDialog.tsx';
import { SouthIndianChart } from './SouthIndianChart.tsx';
import { Concerns, Hero } from './Summary.tsx';
import { date, dayOf, degrees, points, resultText, titled } from './format.ts';
import { T } from './lang.tsx';
import type { Report } from './report.ts';

const WHO = ['bride', 'groom'] as const;

const PersonTitle = ({ report, who }: { report: Report; who: 'bride' | 'groom' }) => (
  <h3><T of={(w) => titled(w[who], report[who].birth.name)} /></h3>
);

function Charts({ report }: { report: Report }) {
  return (
    <section id="charts" aria-labelledby="charts-title">
      <h2 id="charts-title" tabIndex={-1}><T of={(w) => w.charts.title} /></h2>
      <div class="couple">{WHO.map((who) => {
        const { chart } = report[who];
        const moon = chart.grahas.chandra;
        return (
          <div key={who} class="charts">
            <PersonTitle report={report} who={who} />
            <SouthIndianChart chart={chart} division="d1">
              <b><T of={(w) => w.charts.rashiShort} /></b>
              <span><T of={(w) => w.charts.star(w.nakshatra[moon.nakshatra], moon.pada)} /></span>
            </SouthIndianChart>
            <SouthIndianChart chart={chart} division="d9">
              <b><T of={(w) => w.charts.navamsaShort} /></b>
              <span><T of={(w) => titled(w[who], report[who].birth.name)} /></span>
            </SouthIndianChart>
          </div>
        );
      })}</div>
    </section>
  );
}

function Accuracy({ report }: { report: Report }) {
  const { range: { min, max }, otherResults } = report;
  return (
    <section id="accuracy" aria-labelledby="accuracy-title">
      <h2 id="accuracy-title" tabIndex={-1}><T of={(w) => w.accuracy.title} /></h2>
      <ul>
        <li><T of={(w) => (min === max ? w.accuracy.rangeSame(points(min)) : w.accuracy.range(points(min), points(max)))} /></li>
        <li><T of={(w) => (otherResults.length ? w.accuracy.result(otherResults.map((r) => resultText(w, r))) : w.accuracy.resultSame)} /></li>
        {WHO.map((who) => {
          const { changes } = report[who].shifts;
          return (
            <li key={who}>
              <T of={(w) => `${w[who]}: ${changes.length ? w.accuracy.changes(changes.map((c) => w.sensitive[c])) : w.accuracy.steady}`} />
            </li>
          );
        })}
      </ul>
      <p class="hint"><T of={(w) => w.accuracy.navamsa} /></p>
    </section>
  );
}

function Positions({ report }: { report: Report }) {
  const column = (of: (w: Words) => string) => <th scope="col"><T of={of} /></th>;
  return (
    <section id="positions" aria-labelledby="positions-title">
      <h2 id="positions-title" tabIndex={-1}><T of={(w) => w.positions.title} /></h2>
      <div class="couple">
        {WHO.map((who) => {
          const { chart } = report[who];
          const rows = [
            { id: 'lagna', name: (w: Words) => w.lagna, at: chart.lagna, retrograde: false },
            // Rahu and Ketu always move backwards, so it is not worth a remark.
            ...GRAHAS.map((g) => ({
              id: g, name: (w: Words) => w.grahaLong[g], at: chart.grahas[g],
              retrograde: chart.grahas[g].retrograde && g !== 'rahu' && g !== 'ketu',
            })),
          ];
          return (
            <div key={who}>
              <PersonTitle report={report} who={who} />
              <table class="positions">
                <thead>
                  <tr>
                    {column((w) => w.positions.graha)}{column((w) => w.positions.rashi)}
                    {column((w) => w.positions.star)}{column((w) => w.positions.navamsa)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ id, name, at, retrograde }) => (
                    <tr key={id}>
                      <th scope="row"><T of={name} />{retrograde && <small><T of={(w) => w.positions.retrograde} /></small>}</th>
                      <td class="number"><T of={(w) => `${w.rashi[at.rashi]} ${degrees(at.degree)}`} /></td>
                      <td><T of={(w) => `${w.nakshatra[at.nakshatra]}, ${at.pada}`} /></td>
                      <td><T of={(w) => w.rashi[at.navamsa]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p class="hint">
                <T of={(w) => w.positions.ayanamsa(w.ayanamsa[report.couple.options.ayanamsa], degrees(chart.ayanamsa))} />
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const SECTIONS: [string, (w: Words) => string][] = [
  ['charts', (w) => w.charts.title], ['kootas', (w) => w.kootas.title], ['doshas', (w) => w.doshas.title],
  ['kuja', (w) => w.kuja.title], ['dasha', (w) => w.dasha.title], ['positions', (w) => w.positions.title],
];

/** Jumps with a script because everything after "#" in the address belongs to share links. */
function goTo(section: string) {
  document.getElementById(section)?.scrollIntoView();
  document.getElementById(`${section}-title`)?.focus({ preventScroll: true });
}

export function ReportPage({ report, onEdit }: { report: Report; onEdit: () => void }) {
  const [sharing, setSharing] = useState(false);
  const today = dayOf(report.nowMs, -new Date(report.nowMs).getTimezoneOffset());
  return (
    <>
      <div class="field-of-turmeric">
        <Hero report={report} onGo={goTo} />
        <div class="wrap actions">
          <button type="button" class="primary" onClick={() => setSharing(true)}><T of={(w) => w.report.share} /></button>
          <button type="button" onClick={() => print()}><T of={(w) => w.report.print} /></button>
          <button type="button" onClick={onEdit}><T of={(w) => w.report.edit} /></button>
        </div>
      </div>
      <div class="torana" />
      <div class="wrap report">
        <Concerns report={report} onGo={goTo} />
        <nav aria-labelledby="sections-title">
          <h2 id="sections-title"><T of={(w) => w.report.sections} /></h2>
          <ul>
            {SECTIONS.map(([id, name]) => (
              <li key={id}><button type="button" class="link" onClick={() => goTo(id)}><T of={name} /></button></li>
            ))}
          </ul>
        </nav>
        <Charts report={report} />
        <KootaTable report={report} />
        <DoshaList report={report} />
        <KujaDosha report={report} />
        <Dasha report={report} />
        <Positions report={report} />
        <Accuracy report={report} />
        <section id="decided" aria-labelledby="decided-title">
          <h2 id="decided-title" tabIndex={-1}><T of={(w) => w.verdict.how} /></h2>
          <p><T of={(w) => w.verdict.rule} /></p>
          <p><T of={(w) => w.doshas[`${report.policy}Note`]} /></p>
        </section>
        <section class="limits" aria-labelledby="limits-title">
          <h2 id="limits-title"><T of={(w) => w.limits.title} /></h2>
          <p><T of={(w) => w.limits.text} /></p>
          <p><T of={(w) => w.limits.decision} /></p>
          <p class="hint"><T of={(w) => w.report.made(date(w, today))} /></p>
        </section>
      </div>
      {sharing && <ShareDialog couple={report.couple} onClose={() => setSharing(false)} />}
    </>
  );
}
