import { useCallback, useEffect, useState } from "react";

/**
 * useApi(load, deps) → { data, error, loading, reload, setData }
 *
 * Runs `load()` (returns a promise) on mount, whenever `deps` change, and on
 * `reload()`. `deps` must be primitives (ids, counters).
 * - While `deps` change, `data` is null — a word page never shows the previous
 *   word under the new id.
 * - While reloading with the same `deps`, the previous `data` stays on screen
 *   (no spinner flash when the dashboard refreshes).
 * - A superseded request's result is dropped.
 */
export function useApi(load, deps = []) {
  const depsKey = JSON.stringify(deps);
  const [nonce, setNonce] = useState(0);
  const requestKey = `${depsKey}#${nonce}`;
  const [state, setState] = useState({ requestKey: null, depsKey: null, data: null, error: null });

  useEffect(() => {
    let live = true;
    load().then(
      (data) => { if (live) setState({ requestKey, depsKey, data, error: null }); },
      (error) => { if (live) setState((s) => ({ requestKey, depsKey, data: s.depsKey === depsKey ? s.data : null, error })); },
    );
    return () => { live = false; };
    // `load` is a fresh closure every render; the request is keyed by deps + reload count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback((update) =>
    setState((s) => ({ ...s, data: typeof update === "function" ? update(s.data) : update })), []);

  const loading = state.requestKey !== requestKey;
  return {
    data: state.depsKey === depsKey ? state.data : null,
    error: loading ? null : state.error,
    loading,
    reload,
    setData,
  };
}
