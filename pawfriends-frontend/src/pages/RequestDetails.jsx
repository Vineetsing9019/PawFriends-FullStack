import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { api, niceDateTime } from '../api'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import ConfirmModal from '../components/ConfirmModal'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'

// One request, like an order tracking page
export default function RequestDetails() {
  const { id } = useParams();
  const toast = useToast();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  const [ask, setAsk] = useState(false);

  useEffect(() => { api('/requests/' + id).then(setR).catch(e => setError(e.message)); }, [id]);

  async function cancel() {
    setAsk(false);
    try {
      setR(await api('/requests/' + id + '/cancel', { method: 'PUT' }));
      toast.show('Request cancelled');
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (error) return <div className="container mt-5 text-center"><h4>{error}</h4></div>;
  if (!r) return <Loading />;

  const steps = [
    { label: 'Request sent', date: r.requestDate, done: true },
    { label: 'Shelter is checking', done: r.status !== 'PENDING' || true },
    r.status === 'APPROVED' ? { label: 'Approved: we will call you to pick up ' + r.pet.name, date: r.decisionDate, done: true }
      : r.status === 'REJECTED' ? { label: 'Not approved', date: r.decisionDate, done: true }
      : r.status === 'CANCELLED' ? { label: 'Cancelled by you', date: r.decisionDate, done: true }
      : { label: 'Decision', done: false },
  ];

  return (
    <div className="container mt-4">
      <NavLink to="/my-requests" className="small">&larr; My requests</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-md-5">
          <div className="pf-box text-center">
            <PetPhoto image={r.pet.imageUrl} alt={r.pet.name} className="rounded" height={260} />
            <h4 className="mt-3 mb-0">{r.pet.name}</h4>
            <p className="text-muted small mb-2">{r.pet.breed} · {r.pet.city}</p>
            <NavLink to={'/pets/' + r.pet.id} className="btn btn-outline-primary btn-sm">View pet</NavLink>
          </div>
        </div>
        <div className="col-md-7">
          <div className="pf-box">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="mb-0">Request #{r.id}</h4>
              <StatusBadge status={r.status} />
            </div>
            <ul className="list-unstyled pf-timeline mb-4">
              {steps.map((s, i) => <li key={i} className={s.done ? '' : 'text-muted'}>{s.done ? '✅' : '⏳'} {s.label}{s.date && <small className="text-muted d-block">{niceDateTime(s.date)}</small>}</li>)}
            </ul>
            {r.adminNote && <div className={'alert ' + (r.status === 'APPROVED' ? 'alert-success' : 'alert-secondary')}><b>Message from the shelter:</b> {r.adminNote}</div>}
            <h6>What you wrote</h6>
            <p>{r.message}</p>
            <div className="row small text-muted">
              <div className="col-6">Home: {r.homeType}</div>
              <div className="col-6">Experience: {r.experience}</div>
              <div className="col-6">Other pets: {r.hasOtherPets ? 'Yes' : 'No'}</div>
              <div className="col-6">Phone: {r.phone}</div>
              <div className="col-12">Address: {r.address}</div>
            </div>
            {r.status === 'PENDING' && <button className="btn btn-outline-danger btn-sm mt-3" onClick={() => setAsk(true)}>Cancel this request</button>}
            {r.status === 'APPROVED' && <NavLink to="/write-story" className="btn btn-primary btn-sm mt-3">Write your happy story</NavLink>}
          </div>
        </div>
      </div>
      <ConfirmModal show={ask} title="Cancel your request?" text={'The shelter will not consider you for ' + r.pet.name + ' any more.'} confirmText="Yes, cancel it" danger onConfirm={cancel} onCancel={() => setAsk(false)} />
    </div>
  )
}
