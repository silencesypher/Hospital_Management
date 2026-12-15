import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md rounded-xl bg-white p-6 text-center shadow">
      <p className="text-4xl font-bold text-slate-300">404</p>
      <p className="mt-2 text-slate-600">This page does not exist.</p>
      {/* Link changes the URL without reloading the whole page */}
      <Link to="/" className="mt-4 inline-block font-medium text-teal-700 hover:underline">
        Go to home
      </Link>
    </div>
  );
}
