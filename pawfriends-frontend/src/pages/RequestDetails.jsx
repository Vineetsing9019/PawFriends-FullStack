import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { api, niceDateTime } from '../api'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import ConfirmModal from '../components/ConfirmModal'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'
import WhatsAppLink from '../components/WhatsAppLink'
import { waChat, petChatText } from '../whatsapp'
import { NotFoundCard, calendarLink, niceVisit, useTabTitle, OPEN_STATUSES, isFuture, firstName } from '../components/flow/flow'

// The steps of one request, like an order tracking page.
// Each step is 'done', 'now' (the current one), 'next' (still to come) or 'stop' (ended here).
function buildSteps(r) {
  const s = r.status;
  const name = r.pet.name;
  const visitText = 'Visit on ' + niceVisit(r.visitDate) + (r.visitPlace ? ', ' + r.visitPlace : '');
  const steps = [{ label: 'Request sent', date: r.requestDate, state: 'done' }];

  // cancelled before anyone looked at it: there was no check to show
  if (s !== 'CANCELLED' || r.visitDate) steps.push(s === 'PENDING'
    ? { label: 'Shelter is checking your request', hint: 'Usually answered within 3 days', state: 'now' }
    : { label: 'Shelter checked your request', state: 'done' });

  // a visit that is still in the future is never shown as done
  const ahead = !!r.visitDate && isFuture(r.visitDate);
  if (s === 'VISIT') steps.push({ label: visitText, hint: 'Meet ' + name + ' before you take them home', state: 'now' });
  else if (r.visitDate && s === 'APPROVED' && ahead) { /* shown after "Approved" below */ }
  else if (r.visitDate && ahead) steps.push({ label: visitText, hint: 'Not needed any more', state: 'next' });
  else if (r.visitDate) steps.push({ label: visitText, state: 'done' });
  else if (s === 'PENDING') steps.push({ label: 'Visit to meet ' + name, state: 'next' });

  if (s === 'APPROVED' && ahead) {
    steps.push({ label: 'Approved! ' + name + ' can come home with you', date: r.decisionDate, state: 'done' });
    steps.push({ label: visitText, hint: 'Still to come: meet ' + name + ' and take them home', state: 'now' });
  }
  else if (s === 'APPROVED') steps.push({ label: 'Adopted! ' + name + ' is going home with you', date: r.decisionDate, state: 'done' });
  else if (s === 'REJECTED') steps.push({ label: 'Not approved', date: r.decisionDate, state: 'stop' });
  else if (s === 'CANCELLED') steps.push({ label: 'Cancelled by you', date: r.decisionDate, state: 'stop' });
  else steps.push({ label: 'Take ' + name + ' home', state: 'next' });
  return steps;
}

const ICON = { done: '✅', now: '🔵', next: '⚪', stop: '❌' };

export default function RequestDetails() {
  const { id } = useParams();
  const toast = useToast();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasStory, setHasStory] = useState(true);   // true until we know: the button never shows and then goes away
  useTabTitle(r ? 'Request for ' + r.pet.name : error ? 'Request not found' : 'My request');

  useEffect(() => { api('/requests/' + id).then(setR).catch(e => setError(e.message)); }, [id]);

  // one story per adopted pet: no "Write your happy story" button once it is written
  const adoptedPet = r?.status === 'APPROVED' ? r.pet.id : null;
  useEffect(() => {
    if (adoptedPet) api('/stories').then(list => setHasStory((list || []).some(s => s.pet?.id === adoptedPet))).catch(() => {});
  }, [adoptedPet]);

  async function cancel() {
    setBusy(true);
    try {
      setR(await api('/requests/' + id + '/cancel', { method: 'PUT' }));
      toast.show('Request cancelled');
    } catch (e) {
      if (!e.expired) toast.show(e.message, 'danger');
      if (e.status === 409) api('/requests/' + id).then(setR).catch(() => {});
    }
    finally { setBusy(false); setAsk(false); }
  }

  if (error) return <NotFoundCard title="Request not found" text={error} linkTo="/my-requests" linkText="My requests" />;
  if (!r) return <Loading />;

  const steps = buildSteps(r);
  const open = OPEN_STATUSES.includes(r.status);
  const visitAhead = r.status === 'VISIT' || (r.status === 'APPROVED' && isFuture(r.visitDate));
  const owner = firstName(r.pet.postedByName);
  const cal = visitAhead && calendarLink({
    title: 'Meet ' + r.pet.name + ' (Animal Haven)', visitDate: r.visitDate, place: r.visitPlace,
    details: 'Your visit to meet ' + r.pet.name + '. Request #' + r.id + '.' + (r.adminNote ? ' Note: ' + r.adminNote : ''),
  });

  return (
    <div className="container mt-4 pf-flow pf-toast-room">
      <NavLink to="/my-requests" className="small">&larr; My requests</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-md-5">
          <div className="pf-box">
            <div className="d-flex d-md-block align-items-center gap-3 text-md-center">
              <div className="d-none d-md-block"><PetPhoto image={r.pet.imageUrl} alt={r.pet.name} className="rounded" height={260} /></div>
              <div className="d-md-none flex-shrink-0" style={{ width: 72 }}><PetPhoto image={r.pet.imageUrl} alt={r.pet.name} className="rounded" height={72} /></div>
              <div className="flex-grow-1">
                <h4 className="mt-md-3 mb-0">{r.pet.name}</h4>
                <p className="text-muted small mb-2">{[r.pet.breed, r.pet.city].filter(Boolean).join(' · ')}</p>
                <NavLink to={'/pets/' + r.pet.id} className="btn btn-outline-primary btn-sm">View pet</NavLink>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-7">
          <div className="pf-box">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h1 className="h4 mb-0">Request #{r.id}</h1>
              <StatusBadge status={r.status} />
            </div>

            <ol className="list-unstyled mb-4">
              {steps.map((s, i) =>
                <li key={i} className={'d-flex gap-2 py-2 ' + (i < steps.length - 1 ? 'border-bottom ' : '') + (s.state === 'next' ? 'text-muted' : '')}>
                  <span aria-hidden="true">{ICON[s.state]}</span>
                  <div>
                    <span className={s.state === 'now' ? 'fw-semibold' : ''}>{s.label}</span>
                    {s.state === 'now' && <span className="badge text-bg-light border ms-2">Now</span>}
                    {s.hint && <small className="text-muted d-block">{s.hint}</small>}
                    {s.date && <small className="text-muted d-block">{niceDateTime(s.date)}</small>}
                  </div>
                </li>)}
            </ol>

            {visitAhead &&
              <div className="border rounded-3 p-3 mb-3" style={{ background: '#eaf2ff' }}>
                <h6 className="mb-2">📅 Your visit</h6>
                <div><b>When:</b> {niceVisit(r.visitDate) || 'The shelter will tell you the time'}</div>
                {r.visitPlace && <div><b>Where:</b> {r.visitPlace}</div>}
                {r.adminNote && r.status === 'VISIT' && <div className="mt-1"><b>Note:</b> {r.adminNote}</div>}
                {cal && <a href={cal} target="_blank" rel="noreferrer" className="btn btn-outline-primary btn-sm mt-2">Add to Google Calendar</a>}
              </div>}

            {r.adminNote && r.status !== 'VISIT' &&
              <div className={'alert ' + (r.status === 'APPROVED' ? 'alert-success' : 'alert-secondary')}><b>Message from the shelter:</b> {r.adminNote}</div>}

            {r.status === 'APPROVED' &&
              <div className="border rounded-3 p-3 mb-3 bg-light">
                <h6 className="mb-1">📞 Who will call you</h6>
                {owner
                  ? <div>{owner}, the current owner, will contact you on {r.phone} to plan the hand-over.</div>
                  : <div>The Animal Haven shelter team will call you on {r.phone} from the number on our <NavLink to="/contact">Contact page</NavLink>.</div>}
                <small className="text-muted d-block mt-1">Adoption is free. If anyone asks for money, do not pay and tell us on the Contact page.</small>
                {/* the owner's number comes from the server only in an APPROVED request for a pet a person listed */}
                {owner && <WhatsAppLink className="mt-2" href={waChat(r.ownerPhone, petChatText(owner, r.pet))}>Chat with {owner} on WhatsApp</WhatsAppLink>}
              </div>}

            <h6>What you wrote</h6>
            <p style={{ overflowWrap: 'anywhere' }}>{r.message}</p>
            <div className="row small text-muted g-1">
              <div className="col-6">Home: {r.homeType}</div>
              <div className="col-6">Experience: {r.experience}</div>
              <div className="col-6">Other pets: {r.hasOtherPets ? 'Yes' : 'No'}</div>
              <div className="col-6">Phone: {r.phone}</div>
              <div className="col-12">Address: {r.address}</div>
            </div>
            {open && <button className="btn btn-outline-danger btn-sm mt-3" onClick={() => setAsk(true)}>Cancel this request</button>}
            {r.status === 'APPROVED' && !hasStory && <NavLink to="/write-story" className="btn btn-primary mt-3">Write your happy story</NavLink>}
          </div>
        </div>
      </div>
      <ConfirmModal show={ask} title="Cancel your request?" text={'The shelter will not consider you for ' + r.pet.name + ' any more.'}
        confirmText={busy ? 'Cancelling...' : 'Yes, cancel it'} cancelText="Keep my request" busy={busy} danger onConfirm={() => !busy && cancel()} onCancel={() => setAsk(false)} />
    </div>
  )
}
