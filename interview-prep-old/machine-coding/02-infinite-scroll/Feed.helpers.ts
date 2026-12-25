export type Post = { id: string; title: string; body: string };
export type Page = { items: Post[]; nextCursor: number | null };

const PAGE_SIZE = 20;
const TOTAL = 137;

export function fetchPosts(
  cursor: number,
  options: { signal?: AbortSignal; fail?: boolean } = {},
): Promise<Page> {
  return new Promise((resolve, reject) => {
    const { signal, fail = false } = options;
    const abortError = () => new DOMException('Aborted', 'AbortError');
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    if (!Number.isInteger(cursor) || cursor < 0 || cursor > TOTAL) {
      reject(new RangeError('Cursor must be an integer from 0 to 137.'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      if (fail) {
        reject(new Error('Simulated feed error'));
        return;
      }
      const items = Array.from({ length: Math.min(PAGE_SIZE, TOTAL - cursor) }, (_, index) => ({
        id: `post-${cursor + index}`,
        title: `Post #${cursor + index + 1}`,
        body: 'Example feed content.',
      }));
      const next = cursor + items.length;
      resolve({ items, nextCursor: next >= TOTAL ? null : next });
    }, 500);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}