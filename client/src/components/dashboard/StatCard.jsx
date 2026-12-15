import { Link } from 'react-router';

// One number on the dashboard, e.g. "Appointments today: 4".
// With "to", the whole card is a link to the page behind the number.
export default function StatCard({ label, value, detail, to }) {
  const content = (
    <>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-slate-800">{value}</p>
      {detail && <p className="mt-1 text-sm text-slate-500">{detail}</p>}
    </>
  );

  const cardClass = 'block rounded-xl bg-white p-5 shadow';
  if (!to) return <div className={cardClass}>{content}</div>;

  return (
    <Link to={to} className={`${cardClass} transition hover:shadow-md hover:ring-1 hover:ring-teal-200`}>
      {content}
    </Link>
  );
}
