// One read-only part of a visit note: a label and the text the doctor wrote
export default function NoteText({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      {/* whitespace-pre-line keeps the line breaks the doctor typed */}
      <dd className="mt-1 whitespace-pre-line text-slate-800">{children || '—'}</dd>
    </div>
  );
}
