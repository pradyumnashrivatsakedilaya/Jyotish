import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_OPTIONS } from '../engine/chart.ts';
import { identify } from '../places/identify.ts';
import { DEFAULT_POLICY, PARIHARA_POLICIES, type PariharaPolicy } from '../rules/parihara.ts';
import { type Couple, type LinkError, decodeLink } from '../share/link.ts';
import { BirthForm, type FormState } from './BirthForm.tsx';
import { ReportPage } from './ReportPage.tsx';
import { EMPTY_INPUT, readBirth, toInput } from './birth.ts';
import { LANGS, type Lang, LangContext, T, useText } from './lang.tsx';
import { makeReport } from './report.ts';

/** The build for reviewing the rules can switch how exceptions count. The public one cannot. */
const REVIEW = import.meta.env.MODE === 'review';

type View =
  | { page: 'form'; linkError?: LinkError }
  | { page: 'report'; couple: Couple; fromLink: boolean; nowMs: number };

const EMPTY_FORM: FormState = { bride: EMPTY_INPUT, groom: EMPTY_INPUT, options: DEFAULT_OPTIONS };

/** Browsers may refuse storage, for example in private windows. The app works without it. */
function recall<T>(storage: () => Storage, key: string): T | null {
  try {
    return JSON.parse(storage().getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function remember(storage: () => Storage, key: string, value: unknown) {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch { /* nothing depends on it */ }
}
/** Language stays on this device. The form is forgotten when the tab is closed. */
const [device, tab] = [() => localStorage, () => sessionStorage];

/** What the address and history say should be on screen. */
function readView(form: FormState): View {
  const linked = decodeLink(location.hash);
  if (typeof linked === 'string') return { page: 'form', linkError: linked };
  if (linked) return { page: 'report', couple: linked, fromLink: true, nowMs: Date.now() };
  if (history.state?.report) {
    const [bride, groom] = [readBirth(form.bride).birth, readBirth(form.groom).birth];
    if (bride && groom) {
      return { page: 'report', couple: { bride, groom, options: form.options }, fromLink: false, nowMs: Date.now() };
    }
  }
  return { page: 'form' };
}

const LANG_NAMES: Record<Lang, string> = { kn: 'ಕನ್ನಡ', en: 'English', both: 'ಕನ್ನಡ + English' };

function Header({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const text = useText();
  return (
    <header class="field-of-turmeric">
      <div class="wrap top">
        <div>
          <h1><T of={(w) => w.appName} /></h1>
          <p><T of={(w) => w.tagline} /></p>
        </div>
        <div class="corner">
          <div class="segments" role="radiogroup" aria-label={text((w) => w.language)}>
            {LANGS.map((l) => (
              <label key={l}>
                <input type="radio" name="language" value={l} checked={lang === l} onChange={() => onLang(l)} />
                <span lang={l === 'en' ? 'en' : 'kn'}>{LANG_NAMES[l]}</span>
              </label>
            ))}
          </div>
          <p class="wish"><T of={(w) => <>{w.wish.text} <b>– {w.wish.from}</b></>} /></p>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer>
      <div class="wrap">
        <p><T of={(w) => w.footer.offline} /></p>
        <p class="credits">
          <T of={(w) => w.footer.places} />: <a href="https://www.geonames.org/" rel="noreferrer">GeoNames</a> (CC BY 4.0).{' '}
          <T of={(w) => w.footer.kannadaNames} />: GeoNames, <a href="https://www.wikidata.org/" rel="noreferrer">Wikidata</a> (CC0).{' '}
          <T of={(w) => w.footer.astronomy} />: <a href="https://github.com/cosinekitty/astronomy" rel="noreferrer">Astronomy Engine</a> (MIT).{' '}
          <T of={(w) => w.footer.font} />: Noto Sans Kannada (OFL).{' '}
          <a href="licences.txt"><T of={(w) => w.footer.licences} /></a>
        </p>
      </div>
    </footer>
  );
}

function PolicySwitch({ policy, onPolicy }: { policy: PariharaPolicy; onPolicy: (policy: PariharaPolicy) => void }) {
  return (
    <div class="field-of-turmeric policy">
      <fieldset class="wrap">
        <legend><T of={(w) => w.policyTitle} /></legend>
        <div class="segments">
          {PARIHARA_POLICIES.map((p) => (
            <label key={p}>
              <input type="radio" name="policy" value={p} checked={policy === p} onChange={() => onPolicy(p)} />
              <span><T of={(w) => w.policy[p]} /></span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function Title({ couple }: { couple?: Couple }) {
  const text = useText();
  const names = couple && [couple.bride.name, couple.groom.name].filter(Boolean).join(' – ');
  // Browsers suggest the title as the name of the saved PDF.
  const title = [text((w) => w.appName), names].filter(Boolean).join(': ');
  useEffect(() => { document.title = title; }, [title]);
  return null;
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => LANGS.find((l) => l === recall(device, 'language')) ?? 'kn');
  const [form, setForm] = useState<FormState>(() => ({ ...EMPTY_FORM, ...recall<FormState>(tab, 'form') }));
  const [view, setView] = useState<View>(() => readView(form));
  const [policy, setPolicy] = useState<PariharaPolicy>(DEFAULT_POLICY);
  const main = useRef<HTMLElement>(null);
  const latestForm = useRef(form);
  latestForm.current = form;

  useEffect(() => {
    remember(device, 'language', lang);
    document.documentElement.lang = lang === 'en' ? 'en' : 'kn';
  }, [lang]);
  useEffect(() => remember(tab, 'form', form), [form]);

  const show = (next: View) => {
    setView(next);
    requestAnimationFrame(() => {
      scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    });
  };
  useEffect(() => {
    const onMove = () => show(readView(latestForm.current));
    addEventListener('popstate', onMove);
    return () => removeEventListener('popstate', onMove);
  }, []);

  // A link holds only English place names. Look up the rest once the report is on screen.
  const couple = view.page === 'report' ? view.couple : undefined;
  const fromLink = view.page === 'report' && view.fromLink;
  useEffect(() => {
    if (!couple || !fromLink || couple.bride.place.within.length || couple.groom.place.within.length) return;
    let current = true;
    Promise.all([identify(couple.bride.place), identify(couple.groom.place)]).then(([b, g]) => {
      if (!current || (b === couple.bride.place && g === couple.groom.place)) return;
      setView((old) => (old.page === 'report'
        ? { ...old, couple: { ...couple, bride: { ...couple.bride, place: b }, groom: { ...couple.groom, place: g } } }
        : old));
    }, () => { /* the English names stay */ });
    return () => { current = false; };
  }, [couple, fromLink]);

  const report = useMemo(
    () => (view.page === 'report' ? makeReport(view.couple, policy, view.nowMs) : null),
    [view, policy],
  );

  const submit = (entered: Couple) => {
    history.pushState({ report: true }, '');
    show({ page: 'report', couple: entered, fromLink: false, nowMs: Date.now() });
  };
  const edit = () => {
    if (!fromLink || !couple) return history.back();
    setForm({ bride: toInput(couple.bride), groom: toInput(couple.groom), options: couple.options });
    history.pushState(null, '', location.pathname + location.search);
    show({ page: 'form' });
  };

  return (
    <LangContext.Provider value={lang}>
      <Title couple={couple} />
      <Header lang={lang} onLang={setLang} />
      <main ref={main} tabIndex={-1}>
        {report ? (
          <>
            {REVIEW && <PolicySwitch policy={policy} onPolicy={setPolicy} />}
            <ReportPage report={report} onEdit={edit} />
          </>
        ) : (
          <>
            <div class="torana" />
            {view.page === 'form' && view.linkError && (
              <p class="wrap error" role="alert"><T of={(w) => w.linkError[(view as { linkError: LinkError }).linkError]} /></p>
            )}
            <BirthForm form={form} onChange={setForm} onSubmit={submit} />
          </>
        )}
      </main>
      <Footer />
    </LangContext.Provider>
  );
}
