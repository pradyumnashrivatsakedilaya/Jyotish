import { useMemo, useRef, useState } from 'preact/hooks';
import { AYANAMSAS, type AyanamsaId } from '../engine/ayanamsa.ts';
import { type ChartOptions, type NodeType, computeChart } from '../engine/chart.ts';
import { addDays, toUtcMs } from '../engine/time.ts';
import type { Couple } from '../share/link.ts';
import { PlacePicker } from './PlacePicker.tsx';
import {
  type BirthError, type BirthField, type BirthInput, clockNotice, clockOf, fieldOf, needsNight, readBirth, readClock,
} from './birth.ts';
import { birthTime, date, shortDay } from './format.ts';
import { T, useText } from './lang.tsx';

export interface FormState {
  bride: BirthInput;
  groom: BirthInput;
  options: ChartOptions;
}

function ErrorText({ id, error }: { id: string; error?: BirthError }) {
  return <p id={id} class="error" hidden={!error}>{error && <T of={(w) => w.birthError[error]} />}</p>;
}

interface PersonProps {
  who: 'bride' | 'groom';
  input: BirthInput;
  options: ChartOptions;
  /** Set once someone tried to go on with something missing. */
  showMissing: boolean;
  onChange: (change: Partial<BirthInput>) => void;
}

function PersonForm({ who, input, options, showMissing, onChange }: PersonProps) {
  const text = useText();
  const [left, setLeft] = useState<Partial<Record<BirthField, true>>>({});
  const { birth, errors } = useMemo(() => readBirth(input), [input]);
  const typed = readClock(input);
  const chart = useMemo(
    () => birth && computeChart(toUtcMs(birth.local, birth.offsetMin), birth.place.lat, birth.place.lon, options),
    [birth, options],
  );
  const notice = birth && clockNotice(birth);

  /** Mistakes show once the field is left; what is merely missing, only after trying to go on. */
  const errorIn = (field: BirthField) =>
    errors.find((e) => fieldOf(e) === field && (showMissing || (left[field] && !e.endsWith('.missing'))));
  const group = (field: BirthField) => ({
    onFocusOut: (e: FocusEvent) => {
      const inside = (e.currentTarget as Element).contains(e.relatedTarget as Element | null);
      if (!inside) setLeft((old) => ({ ...old, [field]: true }));
    },
  });
  const number = (name: 'day' | 'year' | 'hour' | 'minute', field: BirthField, length: number) => (
    <label class="small">
      <T of={(w) => w.form[name]} />
      <input
        id={`${who}-${name}`} type="text" inputmode="numeric" autocomplete="off" maxLength={length} size={length}
        value={input[name]} aria-invalid={errorIn(field) !== undefined} aria-describedby={`${who}-${field}-error`}
        onInput={(e) => onChange({ [name]: e.currentTarget.value })}
      />
    </label>
  );

  return (
    <fieldset class="person">
      <legend><T of={(w) => w[who]} /></legend>

      <div class="field">
        <label for={`${who}-name`}><T of={(w) => <>{w.form.name} <span class="hint">({w.form.optional})</span></>} /></label>
        <input
          id={`${who}-name`} type="text" class="wide" autocomplete="off" maxLength={60} value={input.name}
          onInput={(e) => onChange({ name: e.currentTarget.value })}
        />
      </div>

      <div class="field" role="group" aria-labelledby={`${who}-date-label`} {...group('date')}>
        <p class="label" id={`${who}-date-label`}><T of={(w) => w.form.date} /></p>
        <div class="row">
          {number('day', 'date', 2)}
          <label class="small grow">
            <T of={(w) => w.form.month} />
            <select
              id={`${who}-month`} value={input.month} aria-invalid={errorIn('date') !== undefined} aria-describedby={`${who}-date-error`}
              onChange={(e) => onChange({ month: e.currentTarget.value })}
            >
              <option value="">–</option>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{text((w) => w.months[i])}</option>)}
            </select>
          </label>
          {number('year', 'date', 4)}
        </div>
        <ErrorText id={`${who}-date-error`} error={errorIn('date')} />
      </div>

      <div class="field" role="group" aria-labelledby={`${who}-time-label`} {...group('time')}>
        <p class="label" id={`${who}-time-label`}><T of={(w) => w.form.time} /></p>
        <div class="row">
          {number('hour', 'time', 2)}
          {number('minute', 'time', 2)}
          <div class="segments" role="radiogroup" aria-label={text((w) => `${w.form.am}, ${w.form.pm}, ${w.form.h24}`)}>
            {(['am', 'pm', 'h24'] as const).map((clock) => (
              <label key={clock}>
                <input
                  type="radio" name={`${who}-clock`} value={clock} checked={clockOf(input) === clock}
                  aria-invalid={errorIn('time') === 'time.clock'} onChange={() => onChange({ clock })}
                />
                <span><T of={(w) => w.form[clock]} /></span>
              </label>
            ))}
          </div>
        </div>
        <ErrorText id={`${who}-time-error`} error={errorIn('time')} />
      </div>

      {typed && needsNight(typed) && (
        <fieldset class="field night">
          <legend><T of={(w) => w.form.nightQuestion} /></legend>
          {(['dateIsRight', 'dateIsNext'] as const).map((answer, i) => (
            <label key={answer}>
              <input
                type="radio" name={`${who}-night`} value={answer} checked={input.night === answer}
                aria-invalid={errorIn('night') !== undefined} aria-describedby={`${who}-night-error`} onChange={() => onChange({ night: answer })}
              />
              <span><T of={(w) => w.form.nightBetween(shortDay(w, addDays(typed, i - 1)), shortDay(w, addDays(typed, i)))} /></span>
            </label>
          ))}
          <ErrorText id={`${who}-night-error`} error={errorIn('night')} />
          {input.night === 'dateIsNext' && <p class="hint"><T of={(w) => w.form.nightMoved(date(w, addDays(typed, 1)))} /></p>}
        </fieldset>
      )}

      <div class="field" {...group('place')}>
        <PlacePicker
          id={`${who}-place`} input={input} onChange={onChange} error={errorIn('place')} describedBy={`${who}-place-error`}
        />
        <ErrorText id={`${who}-place-error`} error={errorIn('place')} />
      </div>

      <div class="reading" aria-live="polite">
        {chart && birth && (
          <>
            <p><b><T of={(w) => w.form.reading(
              w.nakshatra[chart.grahas.chandra.nakshatra], chart.grahas.chandra.pada, w.rashi[chart.grahas.chandra.rashi], w.rashi[chart.lagna.rashi],
            )} /></b></p>
            <p><T of={(w) => birthTime(w, birth.local)} /></p>
            {notice && <p class="notice"><T of={(w) => w.clockNotice[notice]} /></p>}
          </>
        )}
      </div>
    </fieldset>
  );
}

function Settings({ options, onChange }: { options: ChartOptions; onChange: (options: ChartOptions) => void }) {
  const text = useText();
  return (
    <details class="settings">
      <summary><T of={(w) => w.settings.title} /></summary>
      <div class="row">
        <label class="small grow">
          <T of={(w) => w.settings.ayanamsa} />
          <select id="ayanamsa" value={options.ayanamsa} onChange={(e) => onChange({ ...options, ayanamsa: e.currentTarget.value as AyanamsaId })}>
            {AYANAMSAS.map((id) => <option key={id} value={id}>{text((w) => w.ayanamsa[id])}</option>)}
          </select>
        </label>
        <label class="small grow">
          <T of={(w) => w.settings.node} />
          <select id="node" value={options.node} onChange={(e) => onChange({ ...options, node: e.currentTarget.value as NodeType })}>
            {(['mean', 'true'] as const).map((id) => <option key={id} value={id}>{text((w) => w.node[id])}</option>)}
          </select>
        </label>
      </div>
      <p class="hint"><T of={(w) => w.settings.note} /></p>
    </details>
  );
}

interface Props {
  form: FormState;
  onChange: (update: (old: FormState) => FormState) => void;
  onSubmit: (couple: Couple) => void;
}

export function BirthForm({ form, onChange, onSubmit }: Props) {
  const [failed, setFailed] = useState(false);
  const element = useRef<HTMLFormElement>(null);

  const submit = (e: Event) => {
    e.preventDefault();
    const [bride, groom] = [readBirth(form.bride).birth, readBirth(form.groom).birth];
    if (bride && groom) return onSubmit({ bride, groom, options: form.options });
    setFailed(true);
    requestAnimationFrame(() => element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };
  const stillWrong = failed && !(readBirth(form.bride).birth && readBirth(form.groom).birth);

  return (
    <form ref={element} class="wrap" noValidate onSubmit={submit}>
      <div class="couple">
        {(['bride', 'groom'] as const).map((who) => (
          <PersonForm
            key={who} who={who} input={form[who]} options={form.options} showMissing={failed}
            onChange={(change) => onChange((old) => ({ ...old, [who]: { ...old[who], ...change } }))}
          />
        ))}
      </div>
      <Settings options={form.options} onChange={(options) => onChange((old) => ({ ...old, options }))} />
      <div class="submit">
        <button type="submit" class="primary"><T of={(w) => w.form.submit} /></button>
        <p class="error" role="alert">{stillWrong && <T of={(w) => w.form.fix} />}</p>
        <p class="hint"><T of={(w) => w.privacy} /></p>
      </div>
    </form>
  );
}
