import { useEffect, useRef, useState } from 'react'
import { api, cached, savedList, rememberList, notReached } from '../../api'

// const list = usePaged('/pets', { size: 12, query: { q: 'dog', city: 'Pune' }, live: true })
//
// Every long list is read one page at a time: the server sends 12 rows and how many there are in all
//   { content: [...], page: 0, size: 12, totalElements: 57, totalPages: 5, last: false }
// list.more() adds the next page under the rows already shown ("Load more"); list.go(2) shows page 3 alone
// (Prev / Next in the admin tables); list.reload() reads the shown pages again after a change.
//
// The same pages keep working when the server cannot page:
// - an older server ignores ?page= and answers with the whole list (a plain array). The hook then keeps that
//   list and does the paging here, with the caller's `filter` and `sort` doing what the server would have done;
// - with `live` (public lists), when the server is asleep or cannot be reached the copy saved in the browser
//   (or the one made when the site was built) is shown after 2.5 s, and the real answer replaces it later;
// - a server that pages but does not know a filter yet sends rows that do not fit. `verify` (does this row fit
//   what was asked?) and `verifySort` (are two rows in the asked order?) catch that: the whole list is then
//   read once and filtered here, so a half-finished server never shows wrong pets;
// - `local: true` asks for the whole list on purpose (a search only the browser can do, e.g. "puppy" = a young dog).
//
// What it gives back:
//   items, total, pages, page (0-based), hasMore, left (rows not loaded yet)
//   loading (nothing to show yet), busy (new rows are on the way: the old ones stay, dimmed), loadingMore, error
//   all (the whole list when the paging is done here, else null), whole (the server cannot page), more(), go(n), reload(), remove(test), update(change)

const kept = new Map();    // key -> the pages already shown, so Back shows the list exactly as it was
const plain = new Map();   // path -> the whole list, from a server that does not page
const place = new Map();   // key -> { from, page } while the paging is done here, so Back opens the same rows
const KEEP = 30;

function keep(key, value) {
  kept.delete(key);
  kept.set(key, value);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value);
}

// { q: 'dog', city: '' } -> "q=dog" (empty values are left out, names in a fixed order)
export function queryText(query) {
  const p = new URLSearchParams();
  Object.keys(query || {}).sort().forEach(k => { const v = query[k]; if (v !== '' && v !== null && v !== undefined && v !== false) p.set(k, v); });
  return p.toString();
}
const pageUrl = (path, qs, page, size) => path + '?' + (qs ? qs + '&' : '') + 'page=' + page + '&size=' + size;

function unique(rows) {
  const seen = new Set();
  return rows.filter(r => { const id = r?.id ?? r; if (seen.has(id)) return false; seen.add(id); return true; });
}

// private lists (my requests, admin tables) are kept per login, so the next person on this phone never sees them
function who() { try { return (localStorage.getItem('token') || '').slice(-16) + ':'; } catch { return ':'; } }

const EMPTY = { mode: null, items: [], all: null, total: 0, from: 0, page: 0, error: null, busy: false, stale: false };

export function usePaged(path, { size = 12, query, filter, sort, verify, verifySort, live = false, local = false, saveFirst = false, enabled = true } = {}) {
  const qs = queryText(query);
  const home = (live ? '' : who()) + path;                       // where the whole list is kept
  const key = home + '?' + qs + '#' + size + (local ? 'L' : '');

  // what can be shown at once, without the server
  function start() {
    if (kept.has(key)) return { ...EMPTY, ...kept.get(key), key, mode: 'paged' };
    if (plain.has(home)) return { ...EMPTY, key, mode: 'all', all: plain.get(home), ...place.get(key) };
    if (live) {
      const first = saveFirst && !local ? cached(pageUrl(path, qs, 0, size)) : null;
      if (first && Array.isArray(first.content)) return { ...EMPTY, key, mode: 'paged', items: first.content, total: first.totalElements ?? first.content.length };
      const whole = cached(path);
      if (Array.isArray(whole)) return { ...EMPTY, key, mode: 'all', all: whole, stale: true, ...place.get(key) };
    }
    return { ...EMPTY, key };
  }

  const [state, setState] = useState(start);
  const [tick, setTick] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const now = useRef(state);
  now.current = state;
  const wanted = useRef(key);
  wanted.current = key;

  useEffect(() => {
    if (!enabled) return;
    let on = true;
    let timer = null;
    const cur = now.current;
    const sameKey = cur.key === key;
    const set = next => { if (on) setState(s => ({ ...EMPTY, from: s.key === key ? s.from : 0, page: s.key === key ? s.page : 0, ...next, key })); };

    // the saved copy of the whole list (slow or sleeping server)
    async function showSaved() {
      const copy = await savedList(path);
      if (!on || !Array.isArray(copy)) return false;
      setState(s => (s.key === key && s.mode && !s.stale && !s.error ? s : { ...EMPTY, key, mode: 'all', all: copy, stale: true }));
      return true;
    }
    function fail(e) {
      if (!on || e.expired) return;
      setState(s => ({ ...(s.key === key ? s : { ...EMPTY, key }), busy: false, error: e }));
    }

    async function loadAll() {
      try {
        const data = live
          ? await api(path, { onLive: d => { if (Array.isArray(d)) set({ mode: 'all', all: d }); } })
          : await api(path, { fresh: true });
        const whole = Array.isArray(data) ? data : (data?.content || []);
        if (plain.has(home)) plain.set(home, whole);
        set({ mode: 'all', all: whole });
      } catch (e) { fail(e); }
    }

    async function loadPages(from, page) {
      const pages = [];
      for (let n = from; n <= page; n++) pages.push(n);
      const answers = await Promise.all(pages.map(n => api(pageUrl(path, qs, n, size))));
      if (!on) return;
      const first = answers[0];
      if (Array.isArray(first)) {
        // a server without paging: keep its whole list. With filters in the link it may have used some of
        // them, so the list is asked for once more without any.
        const whole = qs ? await api(path, { fresh: true }) : first;
        if (!Array.isArray(whole)) throw new Error('Could not read the list. Please try again.');
        plain.set(home, whole);
        if (live) rememberList(path, whole);
        set({ mode: 'all', all: whole });
        return;
      }
      const last = answers[answers.length - 1] || {};
      const lastPage = Math.max(0, (last.totalPages || 1) - 1);
      if (from > lastPage) return loadPages(lastPage, lastPage);   // the page we were on is gone (rows were deleted)
      const items = unique(answers.flatMap(a => a?.content || []));
      // the server paged, but did it filter and sort as asked? If not, do it here on the whole list.
      const wrong = (verify && items.some(r => !verify(r))) || (verifySort && items.some((r, i) => i > 0 && verifySort(items[i - 1], r) > 0));
      if (wrong) {
        const whole = await api(path, { fresh: true });
        if (!on) return;
        if (Array.isArray(whole)) {
          plain.set(home, whole);
          if (live) rememberList(path, whole);
          set({ mode: 'all', all: whole });
          return;
        }
      }
      const next = { mode: 'paged', items, total: last.totalElements ?? items.length, from, page: Math.min(page, lastPage) };
      keep(key, next);
      if (live && saveFirst && from === 0 && first) rememberList(pageUrl(path, qs, 0, size), first);
      set(next);
    }

    if (local || plain.has(home)) {
      // the list is filtered in the browser: new filters need no new call, only the first visit and reload() do
      if (cur.mode === 'all' && !cur.stale && cur.asked === path + tick) { set({ mode: 'all', all: cur.all, from: 0, page: 0, asked: cur.asked }); return; }
      loadAll().then(() => { if (on) setState(s => ({ ...s, asked: path + tick })); });
      return () => { on = false; };
    }

    if (cur.mode === 'paged') setState(s => ({ ...s, busy: !sameKey || s.busy }));
    if (live) timer = setTimeout(showSaved, 2500);
    const paged = sameKey && cur.mode === 'paged';
    loadPages(paged ? cur.from : 0, paged ? cur.page : 0)
      .catch(async e => {
        if (!on) return;
        if (live && notReached(e) && await showSaved()) return;
        fail(e);
      })
      .finally(() => clearTimeout(timer));
    return () => { on = false; clearTimeout(timer); };
  }, [key, enabled, tick]);

  // ---- what the page shows ----
  const fresh = state.key === key;
  const from = fresh ? state.from : 0;
  const page = fresh ? state.page : 0;
  let items, total, all = null;
  if (state.mode === 'all') {
    all = state.all || [];
    let rows = filter ? all.filter(filter) : all;
    if (sort) rows = [...rows].sort(sort);
    total = rows.length;
    items = rows.slice(from * size, (page + 1) * size);
  } else {
    items = state.items;
    total = state.total;
  }
  const pages = Math.max(1, Math.ceil(total / size));
  const hasMore = page < pages - 1;

  async function more() {
    if (loadingMore || !hasMore) return;
    if (state.mode === 'all') { place.set(key, { from, page: page + 1 }); setState(s => ({ ...s, key, from, page: page + 1 })); return; }
    setLoadingMore(true);
    try {
      const data = await api(pageUrl(path, qs, page + 1, size));
      if (wanted.current !== key || Array.isArray(data)) return;
      setState(s => {
        if (s.key !== key || s.mode !== 'paged') return s;
        const next = { ...s, items: unique([...s.items, ...(data.content || [])]), total: data.totalElements ?? s.total, page: s.page + 1 };
        keep(key, { items: next.items, total: next.total, from: next.from, page: next.page });
        return next;
      });
    } catch (e) {
      if (!e.expired) setState(s => ({ ...s, moreError: e }));
    } finally { setLoadingMore(false); }
  }

  function go(n) {
    const to = Math.min(Math.max(0, n), pages - 1);
    if (state.mode === 'all') { place.set(key, { from: to, page: to }); setState(s => ({ ...s, key, from: to, page: to })); return; }
    setState(s => ({ ...s, key, from: to, page: to, busy: true }));
    setTick(t => t + 1);
  }

  return {
    items, total, pages, page, from, hasMore, all,
    whole: plain.has(home),   // true = this server does not page: the whole list is here
    left: Math.max(0, total - (page + 1) * size),
    loading: enabled && state.mode === null && !state.error,
    busy: state.mode === 'paged' && (!fresh || state.busy),
    stale: state.stale,
    loadingMore,
    error: fresh ? state.error : null,
    moreError: fresh ? state.moreError || null : null,
    more, go,
    reload: () => { setState(s => ({ ...s, error: null, moreError: null })); setTick(t => t + 1); },
    // take rows out / change rows right away, without waiting for the server (after a delete, "mark all read" ...)
    remove: test => setState(s => {
      const gone = (s.mode === 'all' ? s.all || [] : s.items).filter(test).length;
      const next = { ...s, items: s.items.filter(r => !test(r)), all: s.all ? s.all.filter(r => !test(r)) : s.all, total: Math.max(0, s.total - gone) };
      if (s.mode === 'paged') keep(s.key, { items: next.items, total: next.total, from: next.from, page: next.page });
      return next;
    }),
    update: change => setState(s => ({ ...s, items: s.items.map(change), all: s.all ? s.all.map(change) : s.all })),
  };
}

// Does this row hold every word of the search somewhere? (for `verify`: was ?q= really used by the server)
export function hasWords(row, q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = JSON.stringify(row).toLowerCase();
  return words.every(w => text.includes(w));
}

// const q = useDebounced(text, 300): the value a moment after typing stops, so a search asks the server once
export function useDebounced(value, wait = 300) {
  const [late, setLate] = useState(value);
  useEffect(() => {
    if (value === late) return;
    const t = setTimeout(() => setLate(value), wait);
    return () => clearTimeout(t);
  }, [value, wait]);
  return late;
}
