/** Vimshottari Dasha: balance at birth, the next 50 years side by side, and Dasha Sandhi. */
import { DASHA_YEAR_MS, type DashaPeriod } from '../engine/dasha.ts';
import type { Words } from '../i18n/en.ts';
import { type DashaChange, LOOK_AHEAD_YEARS, type SandhiPair, namedJunction } from '../rules/dashaSandhi.ts';
import { date, dayOf, daysBetween } from './format.ts';
import { T, useText } from './lang.tsx';
import type { Report } from './report.ts';

const WHO = ['bride', 'groom'] as const;
/** A shorter stretch than this has no room for the name of its lord. */
const LABEL_YEARS = 5;

export function Dasha({ report }: { report: Report }) {
  const text = useText();
  const { match: { dasha }, nowMs } = report;
  const endMs = nowMs + LOOK_AHEAD_YEARS * DASHA_YEAR_MS;
  const at = (ms: number) => (100 * (ms - nowMs)) / (endMs - nowMs);
  const dayAt = (who: 'bride' | 'groom', ms: number) => dayOf(ms, report[who].birth.offsetMin);
  const day = (w: Words, who: 'bride' | 'groom', ms: number) => date(w, dayAt(who, ms));
  const gap = (s: SandhiPair) => daysBetween(dayAt('bride', s.bride.ms), dayAt('groom', s.groom.ms));
  const runs = (p: DashaPeriod) => p.startMs <= nowMs && nowMs < p.endMs;
  const change = (w: Words, who: 'bride' | 'groom', c: DashaChange) => {
    const name = namedJunction(c);
    return `${w.dasha.change(w.graha[c.from], w.graha[c.to])}, ${day(w, who, c.ms)}${name ? ` (${w.junction[name]})` : ''}`;
  };
  const firstYear = new Date(nowMs).getUTCFullYear() + 1;
  const decades = Array.from({ length: LOOK_AHEAD_YEARS }, (_, i) => firstYear + i).filter((year) => year % 10 === 0);

  return (
    <section id="dasha" aria-labelledby="dasha-title">
      <h2 id="dasha-title" tabIndex={-1}><T of={(w) => w.dasha.title} /></h2>
      <dl class="balance">
        {WHO.map((who) => {
          const { lord, years, months, days } = dasha[who].balance;
          const now = dasha[who].periods.find(runs);
          return (
            <div key={who}>
              <dt><T of={(w) => w[who]} /></dt>
              <dd>
                <T of={(w) => `${w.dasha.balance}: ${w.dasha.balanceOf(w.graha[lord])}, ${w.duration(years, months, days)}`} />
              </dd>
              {now && <dd><T of={(w) => `${w.dasha.now}: ${w.dasha.nowUntil(w.graha[now.lord], day(w, who, now.endMs))}`} /></dd>}
            </div>
          );
        })}
      </dl>

      <h3><T of={(w) => w.dasha.timeline} /></h3>
      <div class={`timeline${dasha.sandhi.length ? ' crossed' : ''}`} aria-hidden="true">
        {WHO.map((who) => (
          <div key={who} class="track">
            <span class="who"><T of={(w) => w[who]} /></span>
            <div class="bar">
              {dasha[who].periods.filter((p) => p.endMs > nowMs && p.startMs < endMs).map((p) => {
                const [from, to] = [Math.max(p.startMs, nowMs), Math.min(p.endMs, endMs)];
                return (
                  <i
                    key={p.startMs} style={{ left: `${at(from)}%`, width: `${at(to) - at(from)}%` }}
                    title={text((w) => `${w.dasha.balanceOf(w.graha[p.lord])}: ${day(w, who, p.startMs)} – ${day(w, who, p.endMs)}`)}
                  >
                    {to - from >= LABEL_YEARS * DASHA_YEAR_MS && <T of={(w) => w.graha[p.lord]} />}
                  </i>
                );
              })}
            </div>
          </div>
        ))}
        <div class="years">
          {decades.map((year) => <span key={year} style={{ left: `${at(Date.UTC(year, 0, 1))}%` }}>{year}</span>)}
        </div>
        <div class="crossings">
          {dasha.sandhi.map((s, i) => {
            const [from, to] = [Math.min(s.bride.ms, s.groom.ms), Math.max(s.bride.ms, s.groom.ms)];
            return <b key={s.bride.ms} class={s.level} style={{ left: `${at(from)}%`, width: `${at(to) - at(from)}%` }}><span>{i + 1}</span></b>;
          })}
        </div>
      </div>

      <h3><T of={(w) => w.dasha.sandhi} /></h3>
      <p><T of={(w) => w.dasha.sandhiRule} /></p>
      {dasha.sandhi.length === 0 ? <p><T of={(w) => w.dasha.sandhiNone} /></p> : (
        <ol class="sandhi">
          {dasha.sandhi.map((s) => (
            <li key={s.bride.ms} class={s.level}>
              <p><T of={(w) => <><b>{w.dasha[s.level]}</b> ({w.dasha.gap}: {w.days(gap(s))})</>} /></p>
              {WHO.map((who) => <p key={who}><T of={(w) => `${w[who]}: ${change(w, who, s[who])}`} /></p>)}
            </li>
          ))}
        </ol>
      )}

      <h3><T of={(w) => w.dasha.dates} /></h3>
      <div class="couple">
        {WHO.map((who) => (
          <div key={who}>
            <table class="dates">
              <caption><T of={(w) => w[who]} /></caption>
              <thead>
                <tr>
                  <th scope="col"><T of={(w) => w.dasha.lord} /></th>
                  <th scope="col"><T of={(w) => w.dasha.from} /></th>
                  <th scope="col"><T of={(w) => w.dasha.to} /></th>
                </tr>
              </thead>
              <tbody>
                {dasha[who].periods.filter((p) => p.startMs < endMs).map((p) => (
                  <tr key={p.startMs} class={runs(p) ? 'now' : undefined}>
                    <th scope="row"><T of={(w) => w.graha[p.lord]} />{runs(p) && <small><T of={(w) => w.dasha.now} /></small>}</th>
                    <td><T of={(w) => day(w, who, p.startMs)} /></td>
                    <td><T of={(w) => day(w, who, p.endMs)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <p class="hint"><T of={(w) => w.dasha.shift} /></p>
    </section>
  );
}
