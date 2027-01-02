import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, niceDateTime } from '../../api'
import { useToast } from '../../toast'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import Loading from '../../components/Loading'
import PetPhoto from '../../components/PetPhoto'
import { niceVisit, useTabTitle, OPEN_STATUSES, firstName } from '../../components/flow/flow'
import WhatsAppLink from '../../components/WhatsAppLink'
import { waChat, requestChatText } from '../../whatsapp'

const NOTE_MAX = 300;

// "2026-12-28T11:00" for a datetime-local box
function localInput(d) {
  const pad = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function NoteBox({ label, placeholder, value, onChange }) {
  return (
    <div className="mt-2">
      <label className="form-label small mb-1" htmlFor="pf-note">{label}</label>
      <textarea id="pf-note" className="form-control" rows={3} maxLength={NOTE_MAX} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
      <small className="text-muted d-block text-end">{value.length}/{NOTE_MAX}</small>
    </div>
  );
}

export default function AdminRequestDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [r, setR] = useState(undefined);       // undefined = loading, null = not found
  const [others, setOthers] = useState([]);
  const [ask, setAsk] = useState(null);         // 'approve', 'reject' or 'visit'
  const [note, setNote] = useState('');
  const [visit, setVisit] = useState({ date: '', place: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(0);        // +1 = read the request again
  useTabTitle(r ? 'Request #' + r.id + ' for ' + r.pet.name : r === null ? 'Request not found' : 'Request');

  // One request from GET /admin/requests/{id}. An older server has no such address (404 / 405):
  // then the whole list is read and the request is picked from it, as before.
  useEffect(() => {
    let stale = false;
    setR(undefined); setOthers([]);
    (async () => {
      let me = null, list = null;
      try {
        const one = await api('/admin/requests/' + id);
        me = one && one.id ? one : null;
      } catch (e) {
        try {
          list = await api('/admin/requests');
          me = list.find(x => x.id === Number(id)) || null;
        } catch (e2) { if (!e2.expired) toast.show(e2.message, 'danger'); }
      }
      if (stale) return;
      setR(me);
      if (!me || !OPEN_STATUSES.includes(me.status)) return;
      // the other people waiting for the same pet (approving this one rejects them)
      try {
        const rows = list
          ? list.filter(x => x.pet.id === me.pet.id).map(x => ({ id: x.id, status: x.status, name: x.user.name }))
          : (await api('/pets/' + me.pet.id + '/requests')).map(x => ({ id: x.id, status: x.status, name: x.userName }));
        if (!stale) setOthers(rows.filter(x => x.id !== me.id && OPEN_STATUSES.includes(x.status)));
      } catch {
        try {
          const l = await api('/admin/requests');
          if (!stale) setOthers(l.filter(x => x.pet.id === me.pet.id && x.id !== me.id && OPEN_STATUSES.includes(x.status)).map(x => ({ id: x.id, status: x.status, name: x.user.name })));
        } catch { /* the page still works without this hint */ }
      }
    })();
    return () => { stale = true; };
  }, [id, again]);

  function open(kind) {
    setFormError('');
    setNote(kind === 'visit' ? (r.status === 'VISIT' ? r.adminNote || '' : '') : '');
    if (kind === 'visit') {
      const tomorrow11 = new Date(); tomorrow11.setDate(tomorrow11.getDate() + 1); tomorrow11.setHours(11, 0, 0, 0);
      setVisit({
        date: r.visitDate ? String(r.visitDate).slice(0, 16) : localInput(tomorrow11),
        place: r.visitPlace || ('Animal Haven shelter' + (r.pet.city ? ', ' + r.pet.city : '')),
      });
    }
    setAsk(kind);
  }

  async function decide() {
    if (busy) return;
    let path = '/admin/requests/' + id + '/' + ask, body = { note };
    if (ask === 'visit') {
      if (!visit.date) return setFormError('Please choose the date and time.');
      if (new Date(visit.date) < new Date()) return setFormError('Please choose a time in the future.');
      if (visit.place.trim().length < 3) return setFormError('Please write where the visit is.');
      body = { visitDate: visit.date, visitPlace: visit.place.trim(), note: note.trim() };
    }
    setBusy(true);
    try {
      const d = await api(path, { method: 'PUT', body });
      if (ask === 'visit') {
        toast.show('Visit booked. ' + r.user.name + ' has been told.');
        setR(d && d.id ? d : { ...r, status: 'VISIT', visitDate: visit.date, visitPlace: visit.place, adminNote: note });
        setAsk(null);
      } else {
        toast.show(ask === 'approve' ? r.pet.name + ' is adopted by ' + r.user.name + '.' : 'Request rejected. ' + r.user.name + ' has been told.');
        navigate('/admin/requests');
      }
    } catch (e) {
      setFormError(e.message);
      if (e.status === 409) setAgain(n => n + 1);     // someone else changed it: show the message and read it again
    }
    finally { setBusy(false); }
  }

  if (r === undefined) return <Loading />;
  if (r === null) return (
    <div className="pf-box text-center mt-3">
      <h1 className="h5">Request not found</h1>
      <p className="text-muted">There is no request #{id}. It may have been typed wrong.</p>
      <NavLink to="/admin/requests" className="btn btn-primary btn-sm">All requests</NavLink>
    </div>
  );

  const canAct = OPEN_STATUSES.includes(r.status);
  const titles = {
    approve: 'Approve and give ' + r.pet.name + ' to ' + r.user.name + '?',
    reject: 'Reject this request?',
    visit: (r.status === 'VISIT' ? 'Change the visit' : 'Schedule a visit') + ' with ' + r.user.name,
  };
  const texts = {
    approve: 'The pet becomes Adopted and the applicant gets an email.' + (others.length ? ' ' + others.length + ' other ' + (others.length === 1 ? 'request' : 'requests') + ' for ' + r.pet.name + ' will be rejected automatically.' : ''),
    reject: 'The applicant gets an email with your reason.',
    visit: r.user.name + ' gets a notification and an email with the date and place. ' + r.pet.name + ' stays open for others until you approve.',
  };
  const buttons = { approve: 'Approve', reject: 'Reject', visit: r.status === 'VISIT' ? 'Save new time' : 'Book visit' };

  return (
    <div className="pf-flow pf-toast-room">
      <NavLink to="/admin/requests" className="small">&larr; All requests</NavLink>
      <div className="row g-3 mt-1">
        <div className="col-md-5">
          <div className="pf-box text-center">
            <PetPhoto image={r.pet.imageUrl} alt={r.pet.name} className="rounded" height={220} />
            <h5 className="mt-2 mb-0">{r.pet.name}</h5>
            <p className="text-muted small">{r.pet.breed ? r.pet.breed + ' · ' : ''}<StatusBadge status={r.pet.status} /></p>
            {canAct && others.length > 0 && <div className="alert alert-warning small py-2 mb-0">{others.length} other open {others.length === 1 ? 'request' : 'requests'} for {r.pet.name}: {others.map(o => o.name).join(', ')}. Approving this one rejects {others.length === 1 ? 'it' : 'them'} automatically.</div>}
          </div>
        </div>
        <div className="col-md-7">
          <div className="pf-box">
            <div className="d-flex justify-content-between align-items-center"><h1 className="h5 mb-0">Request #{r.id}</h1><StatusBadge status={r.status} /></div>
            <hr />
            {r.visitDate &&
              <div className="border rounded-3 p-2 mb-3 small" style={{ background: '#eaf2ff' }}>
                📅 <b>Visit:</b> {niceVisit(r.visitDate)}{r.visitPlace ? ' · ' + r.visitPlace : ''}
              </div>}
            <h6>Applicant</h6>
            <p className="mb-1"><b>{r.user.name}</b> · {r.user.email} · 📞 <a href={'tel:+91' + String(r.phone || '').replace(/\D/g, '').slice(-10)}>{r.phone}</a></p>
            {/* the mobile this person gave; a number that is not a real mobile draws nothing */}
            <WhatsAppLink className="mb-2" href={waChat(r.phone, requestChatText(r.user.name, r.pet.name))}>Message {firstName(r.user.name) || 'them'} on WhatsApp</WhatsAppLink>
            {r.user.active === false && <div className="alert alert-warning small py-2">This account is blocked. A blocked person's request cannot be approved.</div>}
            <p className="small text-muted">{r.address}</p>
            <h6>Their message</h6>
            <p style={{ overflowWrap: 'anywhere' }}>{r.message}</p>
            <div className="row small text-muted mb-3">
              <div className="col-6">Home: {r.homeType}</div>
              <div className="col-6">Experience: {r.experience}</div>
              <div className="col-6">Other pets: {r.hasOtherPets ? 'Yes' : 'No'}</div>
              <div className="col-6">Sent: {niceDateTime(r.requestDate)}</div>
            </div>
            {r.adminNote && <p className="small"><b>Note sent:</b> {r.adminNote}</p>}
            {canAct && <div className="d-flex flex-wrap gap-2">
              {/* one main button: book the visit first, approve after the visit */}
              <button className={'btn ' + (r.status === 'PENDING' ? 'btn-primary' : 'btn-outline-primary')} onClick={() => open('visit')}>{r.status === 'VISIT' ? 'Change visit' : 'Schedule visit'}</button>
              <button className={'btn ' + (r.status === 'VISIT' ? 'btn-primary' : 'btn-outline-success')} onClick={() => open('approve')}>Approve</button>
              <button className="btn btn-outline-danger" onClick={() => open('reject')}>Reject</button>
            </div>}
          </div>
        </div>
      </div>
      <ConfirmModal show={!!ask} title={titles[ask]} text={texts[ask]}
        confirmText={busy ? 'Saving...' : buttons[ask]} busy={busy} danger={ask === 'reject'} onConfirm={decide} onCancel={() => !busy && setAsk(null)}>
        {ask === 'visit' && <>
          <label className="form-label small mb-1" htmlFor="pf-visit-date">Date and time</label>
          <input id="pf-visit-date" type="datetime-local" className="form-control mb-2" min={localInput(new Date())}
            value={visit.date} onChange={e => setVisit(v => ({ ...v, date: e.target.value }))} />
          <label className="form-label small mb-1" htmlFor="pf-visit-place">Place</label>
          <input id="pf-visit-place" className="form-control" maxLength={150} value={visit.place} onChange={e => setVisit(v => ({ ...v, place: e.target.value }))} />
        </>}
        {ask && <NoteBox
          label={ask === 'approve' ? 'Message to the family (optional)' : ask === 'reject' ? 'Reason (optional, the applicant sees it)' : 'Note for the applicant (optional)'}
          placeholder={ask === 'visit' ? 'e.g. Please bring an ID card' : ''} value={note} onChange={setNote} />}
        {formError && <div className="alert alert-danger small py-2 mt-2 mb-0">{formError}</div>}
      </ConfirmModal>
    </div>
  )
}
