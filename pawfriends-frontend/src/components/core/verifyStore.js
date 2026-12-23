// The email being verified (and the "we sent a code" line, which shows the code itself on the demo server) is
// kept for 30 minutes, so a refresh, or coming back from the mail app in a new tab, does not lose it.
// It is kept in sessionStorage (this tab) and in localStorage (a new tab starts with an empty sessionStorage).
const KEY = 'pf-verify';
export function rememberVerify(email, message) {
  const text = JSON.stringify({ email, message, at: Date.now() });
  try { sessionStorage.setItem(KEY, text); } catch { /* no storage */ }
  try { localStorage.setItem(KEY, text); } catch { /* no storage */ }
}
export function recallVerify() {
  for (const store of [() => sessionStorage, () => localStorage]) {
    try {
      const saved = JSON.parse(store().getItem(KEY));
      if (saved?.email && Date.now() - saved.at < 30 * 60000) return saved;
    } catch { /* nothing saved */ }
  }
  return null;
}
export function forgetVerify() {
  try { sessionStorage.removeItem(KEY); } catch { /* no storage */ }
  try { localStorage.removeItem(KEY); } catch { /* no storage */ }
}
