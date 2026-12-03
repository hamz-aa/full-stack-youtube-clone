import { useCallback, useEffect, useRef, useState } from "react";

// Paginated list with "load more". `fetchPage(page, limit)` must resolve to an
// array; the list is reset whenever `key` changes.
export default function useFeed(fetchPage, key, pageSize = 12) {
  const [state, setState] = useState({
    items: [],
    status: "loading", // loading | ready | error
    hasMore: false,
    loadingMore: false,
    page: 0,
  });
  const run = useRef(0);
  const fetchRef = useRef(fetchPage);
  useEffect(() => {
    fetchRef.current = fetchPage;
  });

  const load = useCallback(
    async (page, reset) => {
      const id = ++run.current;
      setState((s) =>
        reset
          ? {
              items: [],
              status: "loading",
              hasMore: false,
              loadingMore: false,
              page: 0,
            }
          : { ...s, loadingMore: true }
      );
      try {
        const data = await fetchRef.current(page, pageSize);
        if (id !== run.current) return;
        setState((s) => {
          const seen = new Set(reset ? [] : s.items.map((v) => v._id));
          const fresh = data.filter((v) => !seen.has(v._id));
          return {
            items: reset ? fresh : [...s.items, ...fresh],
            status: "ready",
            hasMore: data.length >= pageSize,
            loadingMore: false,
            page,
          };
        });
      } catch {
        if (id !== run.current) return;
        setState((s) => ({
          ...s,
          status: s.items.length ? "ready" : "error",
          loadingMore: false,
        }));
      }
    },
    [pageSize]
  );

  useEffect(() => {
    // Fetch-on-key-change: resetting to the loading state here is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(1, true);
    return () => {
      // Invalidate in-flight requests on unmount or key change (intended).
      // eslint-disable-next-line react-hooks/exhaustive-deps
      run.current++;
    };
  }, [key, load]);

  const loadMore = useCallback(() => {
    if (state.hasMore && !state.loadingMore && state.status === "ready") {
      load(state.page + 1, false);
    }
  }, [load, state.hasMore, state.loadingMore, state.status, state.page]);

  const retry = useCallback(
    () =>
      state.items.length === 0 ? load(1, true) : load(state.page + 1, false),
    [load, state.page, state.items.length]
  );

  // Local edits (optimistic removal and rollback) without refetching.
  const mutate = useCallback(
    (fn) => setState((s) => ({ ...s, items: fn(s.items) })),
    []
  );

  return { ...state, loadMore, retry, mutate };
}
