/** First screen of the report: does the match pass and why, who it is about, and how many points. */
import type { Words } from '../i18n/en.ts';
import type { KootaResult } from '../rules/kootas.ts';
import { type CheckId, type Concern, RESULTS, resultOf } from '../rules/verdict.ts';
import { Mark, RESULT_MARK, markOf } from './Mark.tsx';
import { kootaFacts } from './KootaTable.tsx';
import { birthTime, dayOf, placeName, points, titled } from './format.ts';
import { T, useText } from './lang.tsx';
import type { Person, Report } from './report.ts';

/** The kootas are worth 1 to 8 points, so the 36 grains form a staircase. Filled grains are points given. */
function Staircase({ kootas }: { kootas: KootaResult[] }) {
  const text = useText();
  const grain = (index: number, given: number) => (index + 1 <= given ? 'full' : index < given ? 'half' : 'none');
  return (
    <div
      class="staircase" role="img"
      aria-label={text((w) => kootas.map((k) => `${w.koota[k.id].name} ${points(k.points)}/${k.max}`).join(', '))}
    >
      {kootas.map((k) => (
        <div key={k.id}>
          <b>{points(k.points)}</b>
          {Array.from({ length: k.max }, (_, i) => <i key={i} class={grain(k.max - 1 - i, k.points)} />)}
          <span><T of={(w) => w.koota[k.id].short} /></span>
        </div>
      ))}
    </div>
  );
}

function Who({ role, person: { birth, chart } }: { role: 'bride' | 'groom'; person: Person }) {
  const moon = chart.grahas.chandra;
  return (
    <div class="who">
      <h3><T of={(w) => titled(w[role], birth.name)} /></h3>
      <p><T of={(w) => birthTime(w, birth.local)} /></p>
      <p><T of={(w) => placeName(w, birth.place)} /></p>
      <p><b><T of={(w) => w.form.reading(w.nakshatra[moon.nakshatra], moon.pada, w.rashi[moon.rashi], w.rashi[chart.lagna.rashi])} /></b></p>
    </div>
  );
}

/** Months in which both change their mahadasha, as far as the changes are close enough to count. */
const sandhiMonths = (w: Words, { match, bride }: Report): string[] =>
  match.dasha.sandhi.filter((s) => s.level === 'close').map((s) => {
    const { month, year } = dayOf(s.bride.ms, bride.birth.offsetMin);
    return `${w.months[month - 1]} ${year}`;
  });

/** What is named when it is fine. Yoni and Graha Maitri are only mentioned when they are not. */
const PASSED: Partial<Record<CheckId, (w: Words, report: Report) => string>> = {
  score: (w, { match }) => `${w.kootas.points} ${points(match.total)}/36`,
  nadi: (w) => w.koota.nadi.name, bhakoot: (w) => w.koota.bhakoot.name, gana: (w) => w.koota.gana.name,
  rajju: (w) => w.doshas.rajju, vedha: (w) => w.doshas.vedha, kuja: (w) => w.kuja.title, dashaSandhi: (w) => w.dasha.sandhi,
};

/** A check that did not pass is called by what was found, with who has it or when it comes. */
function found(id: CheckId, report: Report): (w: Words) => string {
  switch (id) {
    case 'kuja': {
      const [first, second] = report.match.verdict.concerns.filter((c) => c.id.startsWith('kuja') && resultOf(c) !== 'pass');
      return (w) => (second ? w.kuja.both : w.concern[first.id]);
    }
    case 'dashaSandhi': return (w) => `${w.concern[id]} (${w.list(sandhiMonths(w, report))})`;
    default: return (w) => w.concern[id];
  }
}

function OverallResult({ report, onGo }: { report: Report; onGo: (section: string) => void }) {
  const { result, checks, excusable } = report.match.verdict;
  return (
    <div class="verdict">
      <div>
        <h3><T of={(w) => w.verdict.title} /></h3>
        <p class={`result ${result}`}>
          <T of={(w) => (result === 'care' ? <>{w.verdict.pass}, <small>{w.verdict.withCare}</small></> : w.verdict[result])} />
        </p>
        <p><T of={(w) => w.verdict.advice[excusable ? 'excusable' : result]} /></p>
        {report.otherResults.length > 0 && <p class="hint"><T of={(w) => w.verdict.unsure} /></p>}
      </div>
      <div>
        <dl>
          {RESULTS.map((r) => {
            const here = checks.filter((c) => c.result === r)
              .flatMap(({ id }) => (r === 'pass' ? PASSED[id] ?? [] : found(id, report)));
            return here.length > 0 && (
              <div key={r}>
                <dt><Mark kind={RESULT_MARK[r]} /><span><T of={(w) => w.verdict.effect[r]} /></span></dt>
                <dd><T of={(w) => w.list(here.map((name) => name(w, report)))} /></dd>
              </div>
            );
          })}
        </dl>
        <button type="button" class="link" onClick={() => onGo('decided')}><T of={(w) => w.verdict.how} /></button>
      </div>
    </div>
  );
}

export function Hero({ report, onGo }: { report: Report; onGo: (section: string) => void }) {
  const { match, bride, groom } = report;
  const { band } = match.verdict;
  const differing = match.kootas.filter((k) => k.points !== k.common);
  return (
    <div class="wrap hero">
      <h2 id="report-title" tabIndex={-1}><T of={(w) => w.report.title} /></h2>
      <OverallResult report={report} onGo={onGo} />
      <div class="couple">
        <Who role="bride" person={bride} />
        <Who role="groom" person={groom} />
      </div>
      <div class="score">
        <p class="total">
          <span aria-hidden="true">{points(match.total)}<small>/36</small></span>
          <span class="sr-only"><T of={(w) => w.report.score(points(match.total))} /></span>
        </p>
        <p class="band"><T of={(w) => <><b>{w.band[band].word}</b> ({w.band[band].range})</>} /></p>
        <p class="websites">
          <T of={(w) => (differing.length
            ? w.report.websites(points(match.commonTotal), differing.map((k) => w.koota[k.id].short))
            : w.report.websitesSame)} />
        </p>
      </div>
      <Staircase kootas={match.kootas} />
    </div>
  );
}

/** One sentence on what was found. */
function finding(report: Report, { id }: Concern): (w: Words) => string {
  const { match, bride, groom } = report;
  const facts = kootaFacts(bride.chart, groom.chart);
  switch (id) {
    case 'score': return (w) => w.report.lowScore(points(match.total));
    case 'nadi': case 'bhakoot': case 'gana': case 'yoni': case 'maitri': {
      const { outcome } = match.kootas.find((k) => k.id === id)!;
      return (w) => w.outcome[outcome](facts);
    }
    case 'rajju': return (w) => w.doshas.rajjuSame(w.rajju[match.extra.rajju.bride]);
    case 'vedha': return (w) => w.doshas.vedhaYes;
    case 'kujaBride': case 'kujaGroom': {
      const { points: from } = match.kuja[id === 'kujaBride' ? 'bride' : 'groom'];
      const found = from.filter((p) => p.status === 'dosha');
      return (w) => w.kuja.found(found.map((p) => w.kujaHouse[p.from](p.house)));
    }
    case 'dashaSandhi': return (w) => w.dasha.sandhiWhen(sandhiMonths(w, report));
  }
}

const SECTION: Record<Concern['id'], string> = {
  score: 'kootas', nadi: 'doshas', bhakoot: 'doshas', gana: 'doshas', rajju: 'doshas', vedha: 'doshas',
  kujaBride: 'kuja', kujaGroom: 'kuja', dashaSandhi: 'dasha', yoni: 'kootas', maitri: 'kootas',
};

export function Concerns({ report, onGo }: { report: Report; onGo: (section: string) => void }) {
  const { concerns } = report.match.verdict;
  if (!concerns.length) return null;
  const worstFirst = RESULTS.flatMap((r) => concerns.filter((c) => resultOf(c) === r));
  const weight = (w: Words, c: Concern) => (c.state === 'active' ? w.verdict.effect[resultOf(c)] : w.state[c.state]);
  return (
    <section class="concerns" aria-labelledby="concerns-title">
      <h2 id="concerns-title"><T of={(w) => w.report.toDiscuss} /></h2>
      <ul>
        {worstFirst.map((c) => (
          <li key={c.id}>
            <Mark kind={markOf(c)} />
            <div>
              <button type="button" class="link" onClick={() => onGo(SECTION[c.id])}><T of={(w) => w.concern[c.id]} /></button>
              <p><T of={finding(report, c)} /></p>
              <p class="hint">
                <T of={(w) => [weight(w, c), ...(c.excuses.length ? [w.report.exceptions(c.excuses.length)] : [])].join(' · ')} />
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
