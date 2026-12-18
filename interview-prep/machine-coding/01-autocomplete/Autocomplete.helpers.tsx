const FRUITS = [
  'Apple', 'Apricot', 'Avocado', 'Banana', 'Blackberry', 'Blueberry',
  'Cherry', 'Coconut', 'Cranberry', 'Date', 'Dragonfruit', 'Elderberry',
  'Fig', 'Grape', 'Grapefruit', 'Guava', 'Kiwi', 'Lemon', 'Lime', 'Lychee',
  'Mango', 'Melon', 'Nectarine', 'Orange', 'Papaya', 'Peach', 'Pear',
  'Pineapple', 'Plum', 'Pomegranate', 'Raspberry', 'Strawberry', 'Watermelon',
];

export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

export function searchFruits(query: string, signal?: AbortSignal): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const abortError = () => new DOMException('Aborted', 'AbortError');
    if (signal?.aborted) {
      reject(abortError());
      return;
    }

    const q = normalizeQuery(query);
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(abortError());
    };
    // Fixed latency makes races reproducible; "error" always fails.
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      if (q === 'error') {
        reject(new Error('Simulated network error; change the query to recover.'));
      } else {
        resolve(FRUITS.filter(fruit => fruit.toLowerCase().includes(q)));
      }
    }, q === 'ap' ? 600 : 200);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function highlight(text: string, query: string) {
  const q = normalizeQuery(query);
  const index = text.toLowerCase().indexOf(q);
  if (!q || index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + q.length)}</mark>
      {text.slice(index + q.length)}
    </>
  );
}