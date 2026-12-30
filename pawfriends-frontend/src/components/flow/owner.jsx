import { useEffect, useState } from 'react'
import { api, niceDate } from '../../api'
import StatusBadge from '../StatusBadge'
import { firstName, niceVisit, OPEN_STATUSES } from './flow'
import WhatsAppLink from '../WhatsAppLink'
import { waChat, petChatText } from '../../whatsapp'

// For the owner of a listing: who asked for the pet (first name, city, status, visit date).
// The list is asked for only when the owner opens it.
export function WhoAsked({ petId, petName, count }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || list) return;
    setError('');
    // the server sends every request, newest first: the owner sees the ones still open (waiting or visit booked)
    api('/pets/' + petId + '/requests').then(l => setList((Array.isArray(l) ? l : []).filter(r => OPEN_STATUSES.includes(r.status))))
      .catch(e => setError(e.status === 404 || e.status === 405 ? 'The list is not ready yet. The shelter will tell you when a visit is booked.' : e.message));
  }, [open, petId, list]);

  if (!count) return null;
  return (
    <div className="pf-asked">
      <button type="button" className="btn btn-link btn-sm p-0" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {open ? 'Hide' : 'See who asked'} ({count})
      </button>
      {open && (error ? <p className="small text-muted mb-0 mt-1">{error}</p>
        : !list ? <p className="small text-muted mb-0 mt-1">Loading...</p>
        : list.length === 0 ? <p className="small text-muted mb-0 mt-1">No open requests right now.</p>
        : <div className="mt-1">
          {list.map(r =>
            <div key={r.id} className="pf-asked-row">
              <div>
                <b>{firstName(r.userName) || 'Someone'}</b>{r.userCity ? ' from ' + r.userCity : ''}
                <small className="text-muted d-block">
                  {r.visitDate ? 'Visit: ' + niceVisit(r.visitDate) + (r.visitPlace ? ', ' + r.visitPlace : '') : 'Asked on ' + niceDate(r.requestDate)}
                </small>
              </div>
              <StatusBadge status={r.status} />
            </div>)}
          <p className="small text-muted mb-0 mt-1">The shelter checks each request and tells you who is chosen for {petName}. Phone numbers are shared only after approval.</p>
        </div>)}
    </div>
  )
}

// For the owner of an ADOPTED pet: who to hand the pet to (name, phone, city, date).
// The server sends this to the owner (and the admin) only, and only after the adoption is approved,
// so the WhatsApp chat button under it can never show to anyone else.
export function AdopterCard({ petId, petName }) {
  const [a, setA] = useState(null);
  useEffect(() => { api('/pets/' + petId + '/adopter').then(setA).catch(() => setA(null)); }, [petId]);
  if (!a || !a.name) return null;
  return (
    <div className="pf-adopter mt-2">
      <b>🏡 New family for {petName}</b>
      <div>{a.name}{a.city ? ' · ' + a.city : ''}</div>
      {a.phone && <div>Call: <a href={'tel:+91' + String(a.phone).replace(/\D/g, '').slice(-10)}>{a.phone}</a></div>}
      {a.adoptedDate && <small className="text-muted d-block">Approved on {niceDate(a.adoptedDate)}</small>}
      <WhatsAppLink className="mt-2" href={waChat(a.phone, petChatText(a.name, { id: petId, name: petName }))}>Chat with {firstName(a.name)} on WhatsApp</WhatsAppLink>
    </div>
  )
}

// "You can edit after the shelter answers the 2 requests"
export function editBlockedText(n) {
  return 'You can edit after the shelter answers the ' + (n === 1 ? 'request' : n + ' requests') + '.';
}
