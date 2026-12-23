/** First screen of the report: who, how many points, and what needs talking over. */
import type { Words } from '../i18n/en.ts';
import type { KootaResult } from '../rules/kootas.ts';
import type { Concern } from '../rules/verdict.ts';
import { Mark } from './Mark.tsx';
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

export function Hero({ report }: { report: Report }) {
  const { match, bride, groom } = report;
  const { band, discuss } = match.verdict;
  const differing = match.kootas.filter((k) => k.points !== k.common);
  return (
    <div class="wrap hero">
      <h2 id="report-title" tabIndex={-1}><T of={(w) => w.report.title} /></h2>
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
        <p class="sentence"><T of={(w) => w.summary[band][discuss ? 'flagged' : 'clear']} /></p>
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
    case 'nadi': case 'bhakoot': case 'gana': {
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
    case 'dashaSandhi': {
      const close = match.dasha.sandhi.filter((s) => s.level === 'close');
      const month = (w: Words, ms: number) => {
        const day = dayOf(ms, bride.birth.offsetMin);
        return `${w.months[day.month - 1]} ${day.year}`;
      };
      return (w) => w.dasha.sandhiWhen(close.map((s) => month(w, s.bride.ms)));
    }
  }
}

const SECTION: Record<Concern['id'], string> = {
  nadi: 'doshas', bhakoot: 'doshas', gana: 'doshas', rajju: 'doshas', vedha: 'doshas',
  kujaBride: 'kuja', kujaGroom: 'kuja', dashaSandhi: 'dasha',
};

export function Concerns({ report, onGo }: { report: Report; onGo: (section: string) => void }) {
  const { concerns } = report.match.verdict;
  if (!concerns.length) return null;
  return (
    <section class="concerns" aria-labelledby="concerns-title">
      <h2 id="concerns-title"><T of={(w) => w.report.toDiscuss} /></h2>
      <ul>
        {concerns.map((c) => (
          <li key={c.id}>
            <Mark kind={c.state === 'active' ? 'flag' : 'plain'} />
            <div>
              <button type="button" class="link" onClick={() => onGo(SECTION[c.id])}>
                <T of={(w) => (c.state === 'active' ? w.concern[c.id] : `${w.concern[c.id]} (${w.state[c.state]})`)} />
              </button>
              <p><T of={finding(report, c)} /></p>
              {c.excuses.length > 0 && <p class="hint"><T of={(w) => w.report.exceptions(c.excuses.length)} /></p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
