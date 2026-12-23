/** Place of birth: a search that works offline, or coordinates typed in. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { INDIA_ZONE } from '../engine/time.ts';
import { hasVillages, loadTowns, loadVillages, loadWorld } from '../places/load.ts';
import { HOME_STATE, type Place } from '../places/search.ts';
import type { BirthError, BirthInput } from './birth.ts';
import { coordinates, placeName } from './format.ts';
import { T, inWords, useText } from './lang.tsx';

const TOWN_LIMIT = 8;
const VILLAGE_LIMIT = 30;

/** Loads something the first time it is wanted, and again on request after a failure. */
function useLoaded<T>(name: string, wanted: boolean, load: () => Promise<T>) {
  const [result, setResult] = useState<{ name: string; value?: T; failed?: true }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    setResult(undefined);
    load().then(
      (value) => current && setResult({ name, value }),
      () => current && setResult({ name, failed: true }),
    );
    return () => { current = false; };
  }, [name, wanted, attempt]);
  const mine = result?.name === name ? result : undefined;
  return {
    value: mine?.value, failed: mine?.failed === true, loading: wanted && !mine,
    retry: () => setAttempt((n) => n + 1),
  };
}

interface SearchProps {
  id: string;
  abroad: boolean;
  place: Place | null;
  onPlace: (place: Place | null) => void;
  invalid: boolean;
  describedBy: string;
}

function SearchPlace({ id, abroad, place, onPlace, invalid, describedBy }: SearchProps) {
  const text = useText();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [withVillages, setWithVillages] = useState(false);
  const [state, setState] = useState(HOME_STATE);

  const towns = useLoaded('towns', touched, loadTowns);
  const world = useLoaded('world', touched && abroad, loadWorld);
  const villages = useLoaded(`villages ${state}`, touched && withVillages && !abroad, () => loadVillages(state));
  const source = abroad ? world : towns;
  const states = towns.value?.file.states.filter(([code]) => hasVillages(code)) ?? [];

  const listed = !place && query.trim() !== '';
  const { found, more, firstVillage } = useMemo(() => {
    const search = abroad ? world.value : towns.value?.search;
    const main = listed && search ? search(query, TOWN_LIMIT) : { places: [], more: false };
    const extra = listed && villages.value && !abroad ? villages.value(query, VILLAGE_LIMIT) : { places: [], more: false };
    return { found: [...main.places, ...extra.places], more: extra.more, firstVillage: main.places.length };
  }, [listed, query, abroad, towns.value, world.value, villages.value]);

  const loading = source.loading || villages.loading;
  const failed = [source, villages].find((s) => s.failed);
  const choose = (chosen: Place) => {
    onPlace(chosen);
    setQuery('');
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!found.length) return;
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (step) {
      e.preventDefault();
      const next = (active + step + found.length) % found.length;
      setActive(next);
      document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      if (e.key === 'Enter') e.preventDefault();
      choose(found[active]);
    } else if (e.key === 'Escape') setQuery('');
  };

  return (
    <>
      <input
        id={id} type="text" class="wide" autocomplete="off" autocorrect="off" spellcheck={false} enterkeyhint="done"
        role="combobox" aria-expanded={found.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={found.length ? `${id}-option-${active}` : undefined}
        aria-invalid={invalid} aria-describedby={describedBy}
        placeholder={text((w) => w.place.hint)}
        value={place ? text((w) => placeName(w, place)) : query}
        onFocus={(e) => { setTouched(true); if (place) e.currentTarget.select(); }}
        onInput={(e) => { setTouched(true); setQuery(e.currentTarget.value); setActive(0); onPlace(null); }}
        onKeyDown={onKeyDown}
      />
      {place && <p class="hint chosen"><T of={(w) => coordinates(w, place)} /></p>}
      <p class="sr-only" role="status">{listed && !loading && !failed ? text((w) => w.place.results(found.length)) : ''}</p>

      <ul id={`${id}-list`} class="places" role="listbox" aria-label={text((w) => w.form.place)} hidden={!found.length}>
        {found.map((p, i) => (
          <li
            key={`${p.lat},${p.lon},${p.name.en}`} id={`${id}-option-${i}`} role="option" aria-selected={i === active}
            data-heading={i === firstVillage ? text((w) => w.place.villagesHeading) : undefined}
            onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)}
          >
            <T of={(w) => (
              <>
                <b>{inWords(w, p.name)}</b>{' '}
                <small>
                  {p.within.map((label) => inWords(w, label)).join(', ')}
                  {p.near && ` · ${w.place.near(p.near.km, inWords(w, p.near.town))}`}
                </small>
              </>
            )} />
          </li>
        ))}
      </ul>

      {listed && loading && <p class="hint"><T of={(w) => w.place.loading} /></p>}
      {failed && (
        <p class="error">
          <T of={(w) => w.place.failed} /> <button type="button" class="link" onClick={failed.retry}><T of={(w) => w.place.retry} /></button>
        </p>
      )}
      {listed && !loading && !failed && !found.length && (
        <p class="hint"><T of={(w) => (abroad || withVillages ? w.place.none : `${w.place.none} ${w.place.tryVillages}`)} /></p>
      )}
      {listed && more && <p class="hint"><T of={(w) => w.place.more} /></p>}

      {!abroad && (
        <div class="villages">
          <label>
            <input type="checkbox" checked={withVillages} onChange={(e) => { setTouched(true); setWithVillages(e.currentTarget.checked); }} />
            <span><T of={(w) => w.place.villages} /></span>
          </label>
          <select aria-label={text((w) => w.place.state)} value={state} onChange={(e) => setState(e.currentTarget.value)} disabled={!withVillages}>
            {states.length
              ? states.map(([code, en, kn]) => <option key={code} value={code}>{text((w) => inWords(w, { en, kn }))}</option>)
              : <option value={HOME_STATE}>{text((w) => inWords(w, { en: 'Karnataka', kn: 'ಕರ್ನಾಟಕ' }))}</option>}
          </select>
        </div>
      )}
    </>
  );
}

/** Every time zone this browser knows. Some still list India's under its old name. */
function timeZones(): string[] {
  const all = Intl.supportedValuesOf?.('timeZone') ?? ['UTC'];
  return [INDIA_ZONE, ...all.filter((z) => z !== INDIA_ZONE && z !== 'Asia/Calcutta')];
}

interface Props {
  id: string;
  input: BirthInput;
  onChange: (change: Partial<BirthInput>) => void;
  error?: BirthError;
  describedBy: string;
}

export function PlacePicker({ id, input, onChange, error, describedBy }: Props) {
  const text = useText();
  const zones = useMemo(timeZones, []);
  const wrong = (name: 'latitude' | 'longitude') =>
    error === `place.${name}` || (error === 'place.coordinates.missing' && input[name].trim() === '');
  return (
    <>
      <div class="label-row">
        <label for={input.where === 'coordinates' ? `${id}-latitude` : id}><T of={(w) => w.form.place} /></label>
        <select
          id={`${id}-where`} class="quiet" aria-label={text((w) => w.place.where)} value={input.where}
          onChange={(e) => onChange({ where: e.currentTarget.value as BirthInput['where'], place: null })}
        >
          {(['india', 'abroad', 'coordinates'] as const).map((where) => (
            <option key={where} value={where}>{text((w) => w.place[where])}</option>
          ))}
        </select>
      </div>
      {input.where !== 'coordinates' ? (
        <SearchPlace
          key={input.where} id={id} abroad={input.where === 'abroad'} place={input.place}
          onPlace={(place) => onChange({ place })} invalid={error !== undefined} describedBy={describedBy}
        />
      ) : (
        <>
          <div class="row">
            {(['latitude', 'longitude'] as const).map((name) => (
              <label key={name} class="small grow">
                <T of={(w) => w.place[name]} />
                <input
                  id={`${id}-${name}`} type="text" inputmode="text" autocomplete="off" value={input[name]}
                  placeholder={name === 'latitude' ? '12.2958' : '76.6394'} aria-invalid={wrong(name)} aria-describedby={describedBy}
                  onInput={(e) => onChange({ [name]: e.currentTarget.value })}
                />
              </label>
            ))}
          </div>
          <p class="hint"><T of={(w) => w.place.signs} /></p>
          <label class="small">
            <T of={(w) => w.place.zone} />
            <select id={`${id}-zone`} class="wide" value={input.zone} onChange={(e) => onChange({ zone: e.currentTarget.value })}>
              {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
            </select>
          </label>
        </>
      )}
    </>
  );
}
