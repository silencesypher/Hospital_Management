// Shared look for text inputs and selects
export const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200';

// One labelled form field with its error message underneath.
// Put the <input> or <select> between <Field> and </Field>; give it the same id.
export default function Field({ label, id, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
