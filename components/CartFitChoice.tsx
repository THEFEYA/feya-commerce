import {useId, useState} from 'react';
import {PAIRED_SET_SIZES} from '@/lib/payments/pairedSetSelection';
import {requiresPaidCustomMeasurements, type OwnerCartPreviewItem} from '@/lib/commerceOwnerCartReview';
import {StorefrontSelect} from './StorefrontSelect';

export function CartFitChoice({item, selected, toggle, apply, editing, setEditing, feeLabel}: {
  feeLabel: string; item: OwnerCartPreviewItem; selected: boolean; toggle: () => void;
  editing: boolean; setEditing: (value: boolean) => void;
  apply: (size: string, menSize: string | null) => Promise<boolean>;
}) {
  const panel = useId();
  const required = requiresPaidCustomMeasurements(item);
  const pair = item.paired_selection;
  const original = pair?.women.size ?? item.size;
  const [size, setSize] = useState(original);
  const [men, setMen] = useState(pair?.men.size ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function toggleFit() {
    if (!required) return toggle();
    setSize(original); setMen(pair?.men.size ?? ''); setError(''); setEditing(!editing);
  }
  async function save() {
    setBusy(true); setError('');
    try {
      if (await apply(size, pair ? men : null)) setEditing(false);
      else setError('Could not confirm this size. Check the selection and try again.');
    } catch { setError('Could not confirm the new price. Please try again.'); }
    finally { setBusy(false); }
  }
  const options = PAIRED_SET_SIZES.map(value => ({value, label:value}));
  return <div className="min-w-0">
    <label className="flex min-h-9 min-w-0 cursor-pointer items-center gap-2 text-[12px] text-[#d8d0c6]">
      <input type="checkbox" checked={selected && !editing} disabled={busy} aria-controls={required ? panel : undefined}
        onChange={toggleFit} className="h-4 w-4 shrink-0 accent-[#d4b26a]"/>
      <span className="min-w-0 flex-1 truncate" title={item.title}>{item.title}{required ? ' · Custom' : ''}</span>
    </label>
    {editing && <div id={panel} className="mb-2 rounded-md border border-white/15 p-3 text-[13px]">
      <p className="mb-2">Choose a standard size to remove the {feeLabel} fitting fee for that outfit.</p>
      {original === 'Custom' && <StorefrontSelect label={pair ? "Women's size" : 'Standard size'} value={size} options={options} onChange={setSize}/>}
      {pair?.men.size === 'Custom' && <StorefrontSelect label="Men’s size" value={men} options={options} onChange={setMen}/>}
      <div className="mt-2 flex gap-4">
        <button type="button" disabled={busy || (size === original && men === (pair?.men.size ?? ''))} onClick={save}
          className="min-h-10 text-[#e2c482] underline disabled:opacity-40">{busy ? 'Updating…' : 'Update size'}</button>
        <button type="button" disabled={busy} onClick={() => setEditing(false)} className="min-h-10">Cancel</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>}
  </div>;
}
