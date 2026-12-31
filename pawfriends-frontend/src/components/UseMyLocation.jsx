import { useState } from 'react'
import { findMyCity } from '../location'

// Under a City box: "📍 Use my live location". The browser asks the person first; the city name it finds
// is handed to onCity (the form fills the box). Typing the city by hand always stays possible:
// when the location is refused or not found, only a short line shows here.
//   <UseMyLocation onCity={city => setValue('city', city, { shouldValidate: true, shouldDirty: true })} />
export default function UseMyLocation({ onCity, className = '', label = 'Use my live location' }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);     // { text, bad }

  async function find() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const found = await findMyCity();
      const said = onCity(found.city, found);     // the page may give its own line to show
      setNote({ text: typeof said === 'string' ? said : 'Filled in: ' + found.city + '. You can change it.' });
    } catch (e) {
      setNote({ text: e.message, bad: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={'pf-locate ' + className}>
      <button type="button" className="btn btn-link btn-sm pf-locate-btn" onClick={find} disabled={busy}>
        <span aria-hidden="true">📍</span> {busy ? 'Finding your city…' : label}
      </button>
      {note && <small className={'d-block ' + (note.bad ? 'text-danger' : 'text-muted')} role="status">{note.text}</small>}
    </div>
  )
}
