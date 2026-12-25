// Intentional TODO starter; see README.md for core scope and acceptance checks.
import { useId, useState } from 'react';

export default function Autocomplete() {
  const [query, setQuery] = useState('');
  const inputId = useId();

  // TODO: Add results and fetch with searchFruits from Autocomplete.helpers.
  // TODO: Debounce, invalidate immediately on edits, and clean up on unmount.
  // TODO: Add selection, status messages, retry, and keyboard behavior.
  return (
    <div>
      <label htmlFor={inputId}>Search fruit</label>
      <input id={inputId} value={query} onChange={event => setQuery(event.target.value)} />
      {/* TODO: Add combobox ARIA only alongside the rendered listbox behavior. */}
    </div>
  );
}
