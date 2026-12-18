// Interview reference; cache and highlighting are optional stretch work.
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { highlight, normalizeQuery, searchFruits } from './Autocomplete.helpers';

type SearchState =
  | { query: string; status: 'idle' | 'loading' }
  | { query: string; status: 'success'; results: string[] }
  | { query: string; status: 'error'; message: string };

export default function Autocomplete() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ query: '', status: 'idle' });
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selected, setSelected] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const id = useId();
  const inputId = `${id}-input`;
  const listboxId = `${id}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const cacheRef = useRef(new Map<string, string[]>());
  const controllerRef = useRef<AbortController | null>(null);
  const versionRef = useRef(0);
  const q = normalizeQuery(query);

  function invalidateRequest() {
    versionRef.current += 1;
    controllerRef.current?.abort();
  }

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  useEffect(() => {
    const version = ++versionRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    const current = () => !controller.signal.aborted && version === versionRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setActiveIndex(-1);
    if (q.length < 2 || selected !== null) {
      setSearch({ query: q, status: 'idle' });
    } else {
      const cached = cacheRef.current.get(q);
      if (cached !== undefined) {
        setSearch({ query: q, status: 'success', results: cached });
      } else {
        setSearch({ query: q, status: 'loading' });
        // Raw-input dependencies invalidate work before the next debounce finishes.
        timer = setTimeout(() => {
          if (!current()) return;
          searchFruits(q, controller.signal).then(
            results => {
              if (!current()) return;
              cacheRef.current.set(q, results);
              setSearch({ query: q, status: 'success', results });
              setActiveIndex(-1);
            },
            error => {
              if (!current()) return;
              setSearch({ query: q, status: 'error', message: error instanceof Error ? error.message : 'Search failed.' });
            },
          );
        }, 300);
      }
    }
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [query, q, selected, retryToken]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const showDropdown = open && q.length >= 2;
  const matchesQuery = search.query === q;
  const results = matchesQuery && search.status === 'success' ? search.results : [];
  const activeId = showDropdown && activeIndex >= 0 && activeIndex < results.length
    ? `${listboxId}-opt-${activeIndex}` : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeId]);

  function handleSelect(value: string) {
    if (!showDropdown || !results.includes(value)) return;
    invalidateRequest();
    setSelected(value);
    setQuery(value);
    setSearch({ query: normalizeQuery(value), status: 'idle' });
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        setOpen(true);
        const count = results.length;
        setActiveIndex(index => {
          if (!count) return -1;
          if (!showDropdown || index < 0 || index >= count) return event.key === 'ArrowDown' ? 0 : count - 1;
          return (index + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
        });
        break;
      }
      case 'Enter':
        if (activeId) {
          event.preventDefault();
          handleSelect(results[activeIndex]);
        }
        break;
      case 'Escape':
      case 'Tab':
        close();
        break;
      default:
        break;
    }
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: 320 }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) close();
    }}>
      <label htmlFor={inputId}>Search fruit</label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={showDropdown ? listboxId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={event => {
          invalidateRequest();
          setQuery(event.target.value);
          setSearch({ query: normalizeQuery(event.target.value), status: 'idle' });
          setSelected(null);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        style={{ width: '100%' }}
      />
      {showDropdown && (
        <div style={{ position: 'absolute', insetInline: 0, background: '#fff', border: '1px solid #ccc', maxHeight: 240, overflowY: 'auto', zIndex: 1 }}>
          {matchesQuery && search.status === 'loading' && <p role="status">Loading…</p>}
          {matchesQuery && search.status === 'error' && (
            <p role="alert">
              {search.message}{' '}
              <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => {
                invalidateRequest();
                cacheRef.current.delete(q);
                setSearch({ query: q, status: 'loading' });
                setActiveIndex(-1);
                setRetryToken(token => token + 1);
              }}>Retry</button>
            </p>
          )}
          {matchesQuery && search.status === 'success' && !results.length && <p role="status">No results</p>}
          <ul id={listboxId} role="listbox" aria-label="Fruit suggestions" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {results.map((item, index) => (
              <li key={item} id={`${listboxId}-opt-${index}`} role="option" aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={event => event.preventDefault()}
                onClick={() => handleSelect(item)}
                style={{ padding: '6px 8px', background: index === activeIndex ? '#eef' : undefined, cursor: 'pointer' }}>
                {highlight(item, q)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {selected && <p>Selected: {selected}</p>}
    </div>
  );
}
