import { inputClass } from '../ui/Field.jsx';

// Common answers, offered as suggestions (the doctor can still type anything)
const FREQUENCIES = ['Once a day', 'Twice a day', 'Three times a day', 'At night', 'When needed'];

// Each row needs a key that never changes, even when rows above it are removed.
// The position in the list (0, 1, 2...) would shift, and React would mix up the rows' boxes.
let lastKey = 0;
export function newMedicineRow(values = {}) {
  lastKey += 1;
  return { key: lastKey, medicine: '', dose: '', frequency: '', durationDays: '', instructions: '', ...values };
}

// A row the doctor added but never typed in
export function isBlankRow(row) {
  return ['medicine', 'dose', 'frequency', 'durationDays', 'instructions'].every((f) => String(row[f]).trim() === '');
}

// One box of a medicine row, with its error underneath.
// aria-label gives each box a name for screen readers, since the column titles are only a picture of a header.
function RowInput({ row, index, field, label, errors, onChange, className = '', ...props }) {
  const error = errors[`items.${index}.${field}`]; // same keys as the server: "items.1.dose"
  return (
    <div className={className}>
      <input
        aria-label={`${label}, medicine ${index + 1}`}
        aria-invalid={Boolean(error)}
        value={row[field]}
        onChange={(e) => onChange(index, field, e.target.value)}
        className={`${inputClass} ${error ? 'border-red-400' : ''}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

// The editable list of medicines inside the notes form.
// The rows live in the parent's form state; this component only shows them and reports changes.
// onRowsChange takes a FUNCTION (latest rows -> new rows), not a finished list: if two changes happen
// before React redraws, each one still starts from the latest rows instead of an old copy.
export default function PrescriptionEditor({ rows, onRowsChange, errors, idPrefix }) {
  function changeRow(index, field, value) {
    // A new array with a new object for the changed row; React needs new objects to notice
    onRowsChange((current) => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  }

  function removeRow(index) {
    onRowsChange((current) => current.filter((_, i) => i !== index));
  }

  const datalistId = `${idPrefix}-frequencies`;

  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium text-slate-700">Prescription</legend>

      {errors.items && <p className="text-sm text-red-600">{errors.items}</p>}
      {rows.length === 0 && <p className="text-sm text-slate-500">No medicines added.</p>}

      {rows.length > 0 && (
        // Column titles, only on wider screens; on phones each box shows its placeholder instead
        <div className="hidden gap-2 text-xs font-medium text-slate-500 sm:grid sm:grid-cols-12">
          <span className="col-span-3">Medicine</span>
          <span className="col-span-2">Dose</span>
          <span className="col-span-2">How often</span>
          <span className="col-span-1">Days</span>
          <span className="col-span-3">Instructions</span>
        </div>
      )}

      {rows.map((row, index) => (
        <div
          key={row.key}
          className="grid grid-cols-2 items-start gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-12 sm:border-0 sm:bg-transparent sm:p-0"
        >
          <RowInput row={row} index={index} field="medicine" label="Medicine" placeholder="Medicine"
            errors={errors} onChange={changeRow} className="col-span-2 sm:col-span-3" />
          <RowInput row={row} index={index} field="dose" label="Dose" placeholder="e.g. 500 mg"
            errors={errors} onChange={changeRow} className="sm:col-span-2" />
          <RowInput row={row} index={index} field="frequency" label="How often" placeholder="How often"
            list={datalistId} errors={errors} onChange={changeRow} className="sm:col-span-2" />
          <RowInput row={row} index={index} field="durationDays" label="Days" placeholder="Days"
            type="number" min={1} max={365} inputMode="numeric"
            errors={errors} onChange={changeRow} className="sm:col-span-1" />
          <RowInput row={row} index={index} field="instructions" label="Instructions" placeholder="e.g. After food"
            errors={errors} onChange={changeRow} className="sm:col-span-3" />
          <button
            type="button"
            onClick={() => removeRow(index)}
            aria-label={`Remove medicine ${index + 1}`}
            className="col-span-2 justify-self-end rounded-lg px-2 py-2 text-sm text-red-600 hover:bg-red-50 sm:col-span-1"
          >
            Remove
          </button>
        </div>
      ))}

      {/* <datalist>: suggestions for the "How often" boxes, shared by every row */}
      <datalist id={datalistId}>
        {FREQUENCIES.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>

      <button
        type="button"
        onClick={() => onRowsChange((current) => [...current, newMedicineRow()])}
        className="rounded-lg border border-dashed border-teal-400 px-3 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50"
      >
        + Add medicine
      </button>
    </fieldset>
  );
}
