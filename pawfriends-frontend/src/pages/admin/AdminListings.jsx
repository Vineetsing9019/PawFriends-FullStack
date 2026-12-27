import { useState } from 'react'
import { usePageTitle } from '../../components/PageTitle'
import { NavLink } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../../api'
import { useToast } from '../../toast'
import { ListSkeleton } from '../../components/core/CardSkeleton'
import { usePaged } from '../../components/core/usePaged'
import Empty, { LoadError } from '../../components/Empty'
import Pager from '../../components/Pager'
import ConfirmModal from '../../components/ConfirmModal'
import '../../components/flow/flow.css'

const NOTE_MAX = 300;

// Pets listed by users, waiting for approval
export default function AdminListings() {
  usePageTitle('Admin · Listings');
  const list = usePaged('/admin/pets', { size: 20, query: { status: 'REVIEW' }, filter: p => p.status === 'REVIEW', verify: p => p.status === 'REVIEW' });
  const pets = list.items;
  const load = list.reload;
  const [rejecting, setRejecting] = useState(null);   // the pet in the "Reject?" box
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();

  async function decide(p, ok) {
    if (busyId) return;
    setBusyId(p.id);
    setError('');
    try {
      await api('/admin/pets/' + p.id + (ok ? '/approve' : '/reject'), { method: 'PUT', ...(ok ? {} : { body: { note: note.trim() } }) });
      toast.show(p.name + (ok ? ' is now live' : ' rejected. The owner can see your reason.'));
      setRejecting(null);
      load();
    } catch (e) { if (e.expired) return; if (ok) toast.show(e.message, 'danger'); else setError(e.message); if (e.status === 409) load(); }
    finally { setBusyId(null); }
  }

  return (
    <div className="pf-flow pf-toast-room">
      <h1 className="h3 mb-3">Listings to review{list.loading ? '' : ' (' + list.total + ')'}</h1>
      {list.loading ? <ListSkeleton count={3} text="Loading listings" />
        : list.error && pets.length === 0 ? <LoadError what="the listings" error={list.error} onRetry={list.reload} />
        : pets.length === 0 ? <Empty icon="✅" title="Nothing to review" text="New listings from pet owners show here." linkTo="/admin/pets" linkText="See all pets" quiet /> :
        pets.map(p =>
          <div key={p.id} className="pf-box d-flex flex-wrap gap-3 align-items-center mb-3">
            <img src={thumbUrl(p.imageUrl)} className="pf-thumb" width="72" height="72" loading="lazy" alt="" />
            <div className="flex-grow-1" style={{ minWidth: 0, flexBasis: 200 }}>
              <b>{p.name}</b> · {[p.breed, p.category?.name, p.city].filter(Boolean).join(' · ')}<br />
              <small className="text-muted">Listed by {p.postedByName} on {niceDate(p.createdAt)}</small>
              <p className="small mb-0 mt-1">{p.description}</p>
            </div>
            <div className="d-flex gap-2">
              <NavLink to={'/admin/pets/' + p.id + '/edit'} className="btn btn-outline-secondary btn-sm">Edit</NavLink>
              <button className="btn btn-outline-success btn-sm" disabled={!!busyId} onClick={() => decide(p, true)}>{busyId === p.id && !rejecting ? 'Saving...' : 'Approve'}</button>
              <button className="btn btn-outline-danger btn-sm" disabled={!!busyId} onClick={() => { setNote(''); setError(''); setRejecting(p); }}>Reject</button>
            </div>
          </div>)}
      <Pager list={list} table />
      <ConfirmModal show={!!rejecting} title={'Reject ' + (rejecting?.name || '') + '?'}
        text="The listing stays hidden. The owner sees your reason and can edit and send it again."
        confirmText={busyId ? 'Saving...' : 'Reject'} busy={!!busyId} danger onConfirm={() => decide(rejecting, false)} onCancel={() => !busyId && setRejecting(null)}>
        <label className="form-label small mb-1" htmlFor="pf-reject-note">Reason (optional)</label>
        <textarea id="pf-reject-note" className="form-control" rows={3} maxLength={NOTE_MAX} placeholder="e.g. The photo is not clear. Please add a brighter photo."
          value={note} onChange={e => setNote(e.target.value)} />
        <small className="text-muted d-block text-end">{note.length}/{NOTE_MAX}</small>
        {error && <div className="alert alert-danger small py-2 mb-0" role="alert">{error}</div>}
      </ConfirmModal>
    </div>
  )
}
