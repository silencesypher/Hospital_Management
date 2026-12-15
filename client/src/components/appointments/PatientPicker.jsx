import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { inputClass } from '../ui/Field.jsx';

// Search box that finds patients as you type and lets you pick one.
// value: the chosen patient (or null); onChange(patient or null) reports a new choice.
export default function PatientPicker({ id, value, onChange }) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Same debounce + "ignore" pattern as the Patients page (Step 29)
  useEffect(() => {
    const text = search.trim();
    if (text.length < 2) {
      setResults([]); // don't search for a single letter: too many matches to be useful
      return;
    }

    let ignore = false;
    const timer = setTimeout(() => {
      setSearching(true);
      apiRequest(`/patients?search=${encodeURIComponent(text)}`)
        .then((data) => {
          if (!ignore) setResults(data.patients.slice(0, 5)); // the closest few are enough
        })
        .catch(() => {
          if (!ignore) setResults([]);
        })
        .finally(() => {
          if (!ignore) setSearching(false);
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      ignore = true;
    };
  }, [search]);

  // A patient is chosen: show them, with a way to change
  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2">
        <span>
          <span className="font-medium text-slate-800">
            {value.firstName} {value.lastName}
          </span>
          <span className="ml-2 font-mono text-xs text-slate-500">{value.patientNo}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            onChange(null);
            setSearch('');
          }}
          className="text-sm font-medium text-teal-700 hover:underline"
        >
          Change
        </button>
      </div>
    );
  }

  const text = search.trim();

  return (
    <div>
      <input
        id={id}
        type="search"
        autoComplete="off"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Type a name, phone or patient number…"
        className={inputClass}
      />
      {text.length >= 2 && (
        <ul className="mt-1 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {results.map((p) => (
            <li key={p.id}>
              {/* A real <button> per result: works with mouse, Tab and Enter */}
              <button
                type="button"
                onClick={() => onChange(p)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="font-medium text-slate-800">
                  {p.firstName} {p.lastName}
                </span>
                <span className="font-mono text-xs text-slate-500">
                  {p.patientNo} · {p.phone}
                </span>
              </button>
            </li>
          ))}
          {!searching && results.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-500">No patients found.</li>
          )}
        </ul>
      )}
    </div>
  );
}
