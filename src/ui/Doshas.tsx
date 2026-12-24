/** Doshas between the two charts, the checks without points, and Kuja Dosha for each partner. */
import type { ComponentChildren } from 'preact';
import type { Words } from '../i18n/en.ts';
import { KUJA_REFERENCES } from '../rules/kujaDosha.ts';
import { EXCUSE_SOURCE, type ExcuseId } from '../rules/parihara.ts';
import type { ConcernId } from '../rules/verdict.ts';
import { kootaFacts } from './KootaTable.tsx';
import { Mark, type MarkKind, markOf } from './Mark.tsx';
import { T } from './lang.tsx';
import type { Report } from './report.ts';

export function Excuses({ list }: { list: readonly ExcuseId[] }) {
  if (!list.length) return null;
  return (
    <div class="excuses">
      <p><T of={(w) => w.doshas.exceptions} /></p>
      <ul>
        {list.map((id) => (
          <li key={id}><T of={(w) => <>{w.excuse[id]} <small>({w.source[EXCUSE_SOURCE[id]]})</small></>} /></li>
        ))}
      </ul>
    </div>
  );
}

interface CheckProps {
  mark: MarkKind;
  name: (w: Words) => string;
  status: (w: Words) => string;
  children?: ComponentChildren;
}

const Check = ({ mark, name, status, children }: CheckProps) => (
  <li>
    <Mark kind={mark} />
    <div>
      <h3><T of={(w) => <>{name(w)}: <span class={mark === 'flag' ? 'flagged' : undefined}>{status(w)}</span></>} /></h3>
      {children}
    </div>
  </li>
);

export function DoshaList({ report }: { report: Report }) {
  const { match, bride, groom, policy } = report;
  const { extra, excuses } = match;
  const facts = kootaFacts(bride.chart, groom.chart);
  const star = bride.chart.grahas.chandra.nakshatra;
  const outcomeOf = (id: 'nadi' | 'bhakoot' | 'gana' | 'maitri') => match.kootas.find((k) => k.id === id)!.outcome;
  const concern = (id: ConcernId) => match.verdict.concerns.find((c) => c.id === id);
  const enemyLords = concern('maitri');
  /** A dosha is either in the list of concerns or absent. */
  const state = (id: ConcernId): Pick<CheckProps, 'mark' | 'status'> => {
    const found = concern(id);
    if (!found) return { mark: 'good', status: (w) => w.doshas.none };
    return { mark: markOf(found), status: (w) => w.state[found.state] };
  };

  return (
    <section id="doshas" aria-labelledby="doshas-title">
      <h2 id="doshas-title" tabIndex={-1}><T of={(w) => w.doshas.title} /></h2>
      <p><T of={(w) => w.doshas[`${policy}Note`]} /></p>
      <ul class="checks">
        {(['nadi', 'bhakoot', 'gana'] as const).map((id) => (
          <Check key={id} name={(w) => w.concern[id]} {...state(id)}>
            {concern(id) && <p><T of={(w) => w.outcome[outcomeOf(id)](facts)} /></p>}
            <Excuses list={excuses[id]} />
          </Check>
        ))}
        <Check name={(w) => w.concern.rajju} {...state('rajju')}>
          <p>
            <T of={(w) => (extra.rajju.same
              ? w.doshas.rajjuSame(w.rajju[extra.rajju.bride])
              : w.doshas.rajjuDifferent(w.rajju[extra.rajju.bride], w.rajju[extra.rajju.groom]))} />
          </p>
          <Excuses list={excuses.rajju} />
        </Check>
        <Check name={(w) => w.doshas.vedha} {...state('vedha')}>
          <p><T of={(w) => (extra.vedha.afflicted ? w.doshas.vedhaYes : w.doshas.vedhaNo)} /></p>
        </Check>
        <Check
          name={(w) => w.doshas.mahendra} mark={extra.mahendra.good ? 'good' : 'plain'}
          status={(w) => (extra.mahendra.good ? w.doshas.present : w.doshas.absent)}
        >
          <p><T of={(w) => w.doshas[extra.mahendra.good ? 'mahendraYes' : 'mahendraNo'](extra.mahendra.count)} /></p>
        </Check>
        <Check
          name={(w) => w.doshas.streeDeergha} mark={extra.streeDeergha.level === 'good' ? 'good' : 'plain'}
          status={(w) => ({ good: w.doshas.favourable, partial: w.doshas.partly, low: w.doshas.notFavourable })[extra.streeDeergha.level]}
        >
          <p><T of={(w) => w.streeDeergha[extra.streeDeergha.level](extra.streeDeergha.count)} /></p>
          <Excuses list={excuses.streeDeergha} />
        </Check>
        {excuses.maitri.length > 0 && (
          <Check
            name={(w) => w.koota.maitri.name} mark={enemyLords ? markOf(enemyLords) : 'plain'}
            status={(w) => w.doshas.notFavourable}
          >
            <p><T of={(w) => w.outcome[outcomeOf('maitri')](facts)} /></p>
            <Excuses list={excuses.maitri} />
          </Check>
        )}
        {match.sharedStar && (
          <Check
            name={(w) => w.doshas.sharedStar} mark={match.sharedStar === 'approved' ? 'good' : 'plain'} status={(w) => w.nakshatra[star]}
          >
            <p><T of={(w) => w.sharedStar[match.sharedStar!](w.nakshatra[star])} /></p>
          </Check>
        )}
        {match.brideStarFirst && (
          <Check name={(w) => w.doshas.starOrder} mark="plain" status={(w) => w.doshas.partly}>
            <p><T of={(w) => w.doshas.brideStarFirst} /></p>
          </Check>
        )}
      </ul>
    </section>
  );
}

export function KujaDosha({ report: { match } }: { report: Report }) {
  const people = ['bride', 'groom'] as const;
  const excusesOf = (who: 'bride' | 'groom') =>
    match.verdict.concerns.find((c) => c.id === (who === 'bride' ? 'kujaBride' : 'kujaGroom'))?.excuses ?? [];
  return (
    <section id="kuja" aria-labelledby="kuja-title">
      <h2 id="kuja-title" tabIndex={-1}><T of={(w) => w.kuja.title} /></h2>
      <p><T of={(w) => w.kuja.rule} /></p>
      <table class="kuja">
        <thead>
          <tr>
            <td />
            {people.map((who) => (
              <th key={who} scope="col"><T of={(w) => w[who]} /><small><T of={(w) => w.kuja.position(w.rashi[match.kuja[who].rashi])} /></small></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {KUJA_REFERENCES.map((from, i) => (
            <tr key={from}>
              <th scope="row"><T of={(w) => w.kujaFrom[from]} /></th>
              {people.map((who) => {
                const { house, status } = match.kuja[who].points[i];
                return (
                  <td key={who} class={status === 'dosha' ? 'flagged' : undefined}>
                    <Mark kind={status === 'dosha' ? 'care' : 'good'} />
                    <span><T of={(w) => w.kujaStatus[status](house, w.rashi[match.kuja[who].rashi])} /></span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {people.map((who) => excusesOf(who).length > 0 && (
        <div key={who} class="kuja-excuses"><h3><T of={(w) => w[who]} /></h3><Excuses list={excusesOf(who)} /></div>
      ))}
      <p><T of={(w) => w.kuja.common} /></p>
      <blockquote>
        <p><T of={(w) => w.kuja.quote} /></p>
        <footer><T of={(w) => w.kuja.quoteSource} /></footer>
      </blockquote>
    </section>
  );
}
