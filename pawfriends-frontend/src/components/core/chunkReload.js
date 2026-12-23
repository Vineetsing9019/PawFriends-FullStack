// A page's file can fail to download: the phone is offline, the signal is weak, or a new version of the
// site was published and the old file names are gone. For the last case one reload fixes it, so reload
// ONCE by ourselves. The time of that reload is kept in sessionStorage, so it can never loop:
// if the file still fails, the visitor gets the "Something went wrong" card (PageError.jsx) instead.
const KEY = 'pf-chunk-reload';
const QUIET = 60000;   // no second automatic reload within a minute

export function isChunkError(error) {
  const text = (error && (error.message || String(error))) || '';
  return /dynamically imported module|Importing a module script failed|Unable to preload CSS|error loading dynamically imported module|Failed to load module script/i.test(text);
}

// true = the page is reloading now
export function reloadOnce() {
  if (navigator.onLine === false) return false;   // offline: a reload would only show the browser's "No internet" page
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < QUIET) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;   // no sessionStorage: cannot guard against a loop, so do not reload
  }
  window.location.reload();
  return true;
}
