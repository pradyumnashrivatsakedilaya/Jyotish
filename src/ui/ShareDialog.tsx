/** Makes a link that holds the inputs. The report is calculated again wherever it is opened. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { type Couple, encodeLink } from '../share/link.ts';
import { T, useText } from './lang.tsx';

export function ShareDialog({ couple, onClose }: { couple: Couple; onClose: () => void }) {
  const text = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [withNames, setWithNames] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  useEffect(() => dialog.current?.showModal(), []);

  const url = location.href.split('#')[0] + encodeLink(couple, withNames);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      field.current?.select();
      setCopied(false);
    }
  };
  // Closing the phone's share sheet without choosing anything also counts as a failure.
  const send = () => navigator.share({ title: text((w) => w.appName), url }).catch(() => {});

  return (
    <dialog ref={dialog} class="share" aria-labelledby="share-title" onClose={onClose}>
      <h2 id="share-title"><T of={(w) => w.share.title} /></h2>
      <p class="warning"><T of={(w) => w.share.warning} /></p>
      {(couple.bride.name || couple.groom.name) && (
        <label class="tick">
          <input type="checkbox" checked={withNames} onChange={(e) => { setWithNames(e.currentTarget.checked); setCopied(null); }} />
          <span><T of={(w) => w.share.names} /></span>
        </label>
      )}
      <label class="label" for="share-link"><T of={(w) => w.share.link} /></label>
      <input ref={field} id="share-link" type="text" class="wide" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      <div class="actions">
        <button type="button" class="primary" onClick={copy}><T of={(w) => w.share.copy} /></button>
        {'share' in navigator && <button type="button" onClick={send}><T of={(w) => w.share.send} /></button>}
        <button type="button" onClick={() => dialog.current?.close()}><T of={(w) => w.share.close} /></button>
      </div>
      <p role="status">{copied !== null && <T of={(w) => (copied ? w.share.copied : w.share.copyFailed)} />}</p>
    </dialog>
  );
}
