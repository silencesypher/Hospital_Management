// A visit's medicines as a small read-only table (for admins and the patient history)
export default function PrescriptionTable({ items }) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No medicines prescribed.</p>;
  }

  return (
    // overflow-x-auto: on a phone the table scrolls sideways instead of breaking the page
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-3 py-2 font-medium">Medicine</th>
            <th className="px-3 py-2 font-medium">Dose</th>
            <th className="px-3 py-2 font-medium">How often</th>
            <th className="px-3 py-2 font-medium">Days</th>
            <th className="px-3 py-2 font-medium">Instructions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => (
            <tr key={item.id}>
              <td className="px-3 py-2 font-medium text-slate-800">{item.medicine}</td>
              <td className="whitespace-nowrap px-3 py-2">{item.dose}</td>
              <td className="whitespace-nowrap px-3 py-2">{item.frequency}</td>
              <td className="px-3 py-2">{item.durationDays}</td>
              <td className="px-3 py-2 text-slate-600">{item.instructions ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
