import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, errorText } from './api';

/** Loads data when the page opens or a dependency changes. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = (latest.current += 1);
    try {
      const result = await loadRef.current();
      if (turn === latest.current) {
        setData(result);
        setError(null);
      }
    } catch (reason) {
      if (turn === latest.current) {
        setError(reason instanceof ApiError ? reason : new ApiError(0, errorText(reason)));
      }
    }
  }, []);

  useEffect(() => {
    setData(null);
    setError(null);
    void reload();
    return () => {
      latest.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, error, loading: data === null && error === null, reload };
}

/** Runs a button or form action once at a time and keeps its error message. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const running = useRef(false);

  const run = useCallback(async (work: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await work();
      return true;
    } catch (reason) {
      setError(errorText(reason));
      if (reason instanceof ApiError) setFieldErrors(reason.fieldErrors);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, fieldErrors, run, setError };
}

/** Keeps the selected tab in view when a row of tabs is wider than a phone screen. */
export function useActiveTabInView(key: string) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = row.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [key]);
  return row;
}
