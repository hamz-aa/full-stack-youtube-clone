import { useCallback, useEffect, useRef, useState } from "react";

// Runs `fn()` (returning a promise) when `key` changes.
// status: loading | ready | error
export default function useApi(fn, key) {
  const [state, setState] = useState({
    data: null,
    status: "loading",
    error: null,
  });
  const run = useRef(0);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  const load = useCallback(() => {
    const id = ++run.current;
    setState((s) => ({ ...s, status: "loading", error: null }));
    fnRef
      .current()
      .then(
        (data) =>
          id === run.current && setState({ data, status: "ready", error: null })
      )
      .catch(
        (error) =>
          id === run.current && setState({ data: null, status: "error", error })
      );
  }, []);

  useEffect(() => {
    // Fetch-on-key-change: resetting to the loading state here is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    return () => {
      // Invalidate in-flight requests on unmount or key change (intended).
      // eslint-disable-next-line react-hooks/exhaustive-deps
      run.current++;
    };
  }, [key, load]);

  return {
    ...state,
    reload: load,
    setData: (data) => setState((s) => ({ ...s, data })),
  };
}
