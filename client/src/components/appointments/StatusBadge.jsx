import { formatEnum } from '../../lib/format.js';

const statusStyles = {
  SCHEDULED: 'bg-blue-50 text-blue-700',
  COMPLETED: 'bg-green-50 text-green-700',
  CANCELLED: 'bg-slate-100 text-slate-500 line-through',
};

// The coloured "Scheduled / Completed / Cancelled" pill, used wherever appointments are listed
export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
      {formatEnum(status)}
    </span>
  );
}
