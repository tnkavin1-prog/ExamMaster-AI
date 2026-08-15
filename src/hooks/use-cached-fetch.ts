"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Stale-while-revalidate fetch for gateway-backed pages.
 *
 * First visit fetches normally. Subsequent visits to the same tab render the
 * cached payload instantly while refreshing in the background — tab switching
 * feels instant even if CPRI/ACELE are slow.
 */
const cache = new Map<string, { data: unknown; updatedAt: number }>();
const inFlight = new Map<string, Promise<unknown>>();

const MAX_AGE_MS = 60_000;

export function useCachedFetch<T>(key: string, url: string): { data: T | null; error: string | null } {
  const [state, setState] = useState<{ data: T | null; error: string | null }>(() => {
    const hit = cache.get(key);
    return hit ? { data: hit.data as T, error: null } : { data: null, error: null };
  });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const load = async () => {
      let promise = inFlight.get(key);
      if (!promise) {
        promise = fetch(url)
          .then(async (res) => {
            if (!res.ok) throw new Error((await res.json()).message ?? "Failed");
            return res.json();
          })
          .then((data) => {
            cache.set(key, { data, updatedAt: Date.now() });
            return data;
          })
          .catch((e) => {
            throw e;
          })
          .finally(() => inFlight.delete(key));
        inFlight.set(key, promise);
      }
      try {
        const data = (await promise) as T;
        if (mountedRef.current) setState({ data, error: null });
      } catch (e) {
        const hit = cache.get(key);
        if (hit) {
          if (mountedRef.current) setState({ data: hit.data as T, error: null });
        } else if (mountedRef.current) {
          setState({ data: null, error: (e as Error).message ?? "Failed" });
        }
      }
    };

    const hit = cache.get(key);
    if (hit && Date.now() - hit.updatedAt < MAX_AGE_MS) {
      // Fresh enough — skip the network round trip entirely.
      return;
    }
    load();

    return () => {
      mountedRef.current = false;
    };
  }, [key, url]);

  return state;
}
