// Intentional TODO starter; types and reducer work, but no request is made yet.

import { useCallback, useEffect, useReducer } from 'react';

type State<T> =
  | { status: 'idle' | 'loading'; data: undefined; error: undefined }
  | { status: 'success'; data: T; error: undefined }
  | { status: 'error'; data: undefined; error: Error };

type Action<T> =
  | { type: 'start' }
  | { type: 'success'; payload: T }
  | { type: 'error'; payload: Error }
  | { type: 'reset' };

function reducer<T>(_state: State<T>, action: Action<T>): State<T> {
  switch (action.type) {
    case 'start': return { status: 'loading', data: undefined, error: undefined };
    case 'success': return { status: 'success', data: action.payload, error: undefined };
    case 'error': return { status: 'error', data: undefined, error: action.payload };
    case 'reset': return { status: 'idle', data: undefined, error: undefined };
  }
}

type BaseOptions<T> = {
  skip?: boolean;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  authScope?: string;
  initialData?: T;
};

type Result<T> = State<T> & { refetch: () => void; isLoading: boolean; isError: boolean };

// A different selected type requires a selector; initialData is always raw T.
export function useFetch<T>(url: string | null, options?: BaseOptions<T> & { select?: (raw: T) => T }): Result<T>;
export function useFetch<T, S>(url: string | null, options: BaseOptions<T> & { select: (raw: T) => S }): Result<S>;
export function useFetch<T, S = T>(
  url: string | null,
  options: BaseOptions<T> & { select?: (raw: T) => S } = {},
): Result<T | S> {
  const { skip = false, headers, credentials = 'same-origin', authScope = '', select } = options;
  const headersKey = JSON.stringify(Array.from(new Headers(headers).entries()).sort(([a], [b]) => a.localeCompare(b)));
  const [state, dispatch] = useReducer(reducer<T | S>, options, (initial): State<T | S> => {
    if (initial.initialData === undefined) return { status: 'idle', data: undefined, error: undefined };
    try {
      const data = initial.select ? initial.select(initial.initialData) : initial.initialData;
      return { status: 'success', data, error: undefined };
    } catch (error) {
      return { status: 'error', data: undefined, error: error instanceof Error ? error : new Error(String(error)) };
    }
  });
  const [reloadToken, forceReload] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    // TODO: Reset and skip for null URL or skip=true; clean up the previous request.
    // TODO: Reconstruct headers from headersKey and dispatch start/success/error.
    // TODO: Check response.ok, select raw JSON, and guard stale completions.
    // TODO: Each core caller owns its controller; abort and invalidate on cleanup.
    void dispatch;
  }, [url, skip, headersKey, credentials, authScope, select, reloadToken]);

  const refetch = useCallback(() => forceReload(), []);
  return { ...state, refetch, isLoading: state.status === 'loading', isError: state.status === 'error' };
}
