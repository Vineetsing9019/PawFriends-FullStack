import { useEffect, useState } from 'react'
import { api, cached } from '../../api'

// const [pets, error] = useLive('/pets')
// For the public lists (pets, adopted pets, types, stats, stories). Starts at once with what the browser
// already has (so there is no spinner on a second visit and Back returns to the same place in the list),
// asks the server, and swaps in the server's answer when it arrives. data is null until something is known.
export function useLive(path) {
  const [state, setState] = useState(() => ({ path, data: cached(path) ?? null, error: null }));

  useEffect(() => {
    let on = true;
    const show = data => { if (on) setState({ path, data, error: null }); };
    const fail = error => { if (on) setState(s => ({ path, data: s.path === path ? s.data : null, error })); };
    api(path, { onLive: (data, error) => (error ? fail(error) : show(data)) }).then(show, fail);
    return () => { on = false; };
  }, [path]);

  if (state.path !== path) return [cached(path) ?? null, null];   // the path just changed: the effect is about to load it
  return [state.data, state.error];
}
