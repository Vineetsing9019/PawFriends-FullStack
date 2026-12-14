import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, niceDateTime } from '../../api'
import { useToast } from '../../toast'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import Loading from '../../components/Loading'
import PetPhoto from '../../components/PetPhoto'

export default function AdminRequestDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [r, setR] = useState(null);
  const [others, setOthers] = useState([]);
  const [ask, setAsk] = useState(null);   // 'approve' or 'reject'
  const [note, setNote] = useState('');

  useEffect(() => {
    api('/admin/requests').then(list => {
      const me = list.find(x => x.id === Number(id));
      setR(me);
      if (me) setOthers(list.filter(x => x.pet.id === me.pet.id && x.id !== me.id && x.status === 'PENDING'));
    }).catch(e => toast.show(e.message, 'danger'));
  }, [id]);

  async function decide() {
    try {
      const d = await api('/admin/requests/' + id + '/' + ask, { method: 'PUT', body: { note } });
      toast.show(ask === 'approve' ? d.pet.name + ' is adopted by ' + d.user.name + '. Email sent.' : 'Request rejected. Email sent.');
      navigate('/admin/requests');
    } catch (e) { toast.show(e.message, 'danger'); setAsk(null); }
  }

  if (!r) return <Loading />;
  return (
    <>
      <NavLink to="/admin/requests" className="small">&larr; All requests</NavLink>
      <div className="row g-3 mt-1">
        <div className="col-md-5">
          <div className="pf-box text-center">
            <PetPhoto image={r.pet.imageUrl} alt={r.pet.name} className="rounded" height={220} />
            <h5 className="mt-2 mb-0">{r.pet.name}</h5>
            <p className="text-muted small">{r.pet.breed} · <StatusBadge status={r.pet.status} /></p>
            {r.status === 'PENDING' && others.length > 0 && <div className="alert alert-warning small py-2 mb-0">{others.length} other pending request(s) for {r.pet.name}: {others.map(o => o.user.name).join(', ')}. Approving this one rejects them automatically.</div>}
          </div>
        </div>
        <div className="col-md-7">
          <div className="pf-box">
            <div className="d-flex justify-content-between align-items-center"><h5 className="mb-0">Request #{r.id}</h5><StatusBadge status={r.status} /></div>
            <hr />
            <h6>Applicant</h6>
            <p className="mb-1"><b>{r.user.name}</b> · {r.user.email} · 📞 {r.phone}</p>
            <p className="small text-muted">{r.address}</p>
            <h6>Their message</h6>
            <p>{r.message}</p>
            <div className="row small text-muted mb-3">
              <div className="col-6">Home: {r.homeType}</div>
              <div className="col-6">Experience: {r.experience}</div>
              <div className="col-6">Other pets: {r.hasOtherPets ? 'Yes' : 'No'}</div>
              <div className="col-6">Sent: {niceDateTime(r.requestDate)}</div>
            </div>
            {r.adminNote && <p className="small"><b>Note sent:</b> {r.adminNote}</p>}
            {r.status === 'PENDING' && <div className="d-flex gap-2">
              <button className="btn btn-success" onClick={() => setAsk('approve')}>Approve</button>
              <button className="btn btn-outline-danger" onClick={() => setAsk('reject')}>Reject</button>
            </div>}
          </div>
        </div>
      </div>
      <ConfirmModal show={!!ask} title={ask === 'approve' ? 'Approve and give ' + r.pet.name + ' to ' + r.user.name + '?' : 'Reject this request?'}
        text={ask === 'approve' ? 'The pet becomes ADOPTED and the applicant gets an email.' : 'The applicant gets an email with your reason.'}
        confirmText={ask === 'approve' ? 'Approve' : 'Reject'} danger={ask === 'reject'} onConfirm={decide} onCancel={() => setAsk(null)}>
        <textarea className="form-control" rows={3} placeholder={ask === 'approve' ? 'Message to the family (optional)' : 'Reason (optional, the applicant sees it)'} value={note} onChange={e => setNote(e.target.value)} />
      </ConfirmModal>
    </>
  )
}
