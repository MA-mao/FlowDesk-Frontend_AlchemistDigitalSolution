import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

interface UseApiResult<T> {
  data: T | null;
  setData: Dispatch<SetStateAction<T | null>>;
  loading: boolean;
  error: string | null;
  /** Re-run the request. Pass `true` to refresh in the background without showing skeletons. */
  reload: (silent?: boolean) => void;
}

/** Minimal data-fetching hook: loading / error / data with cancellation and manual reload. */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const silent = useRef(false);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    if (!silent.current) setLoading(true);
    setError(null);
    fetcherRef
      .current()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Something went wrong.');
        setLoading(false);
      })
      .finally(() => {
        silent.current = false;
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback((isSilent = false) => {
    silent.current = isSilent;
    setTick((t) => t + 1);
  }, []);

  return { data, setData, loading, error, reload };
}
