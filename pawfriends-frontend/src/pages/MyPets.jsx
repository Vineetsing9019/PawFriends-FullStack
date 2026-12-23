import { useEffect, useState } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { api, niceDate } from '../api'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'
import ConfirmModal from '../components/ConfirmModal'
import PetPhoto from '../components/PetPhoto'

const CLOSED = ['ADOPTED', 'WITHDRAWN'];

// Pets the user put up for rehoming, as cards that fit a phone
export default function MyPets() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(null);
  const [removing, setRemoving] = useState(null);   // the pet in the "Remove listing?" box
  const [busy, setBusy] = useState(false);

  function load() { return api('/pets/mine').then(setList).catch(() => setList([])); }
  useEffect(() => { load(); }, []);

  // /my-pets?remove=30 (from the pet page) opens the remove box for pet 30
  useEffect(() => {
    const id = Number(params.get('remove'));
    if (id && list) {
      const p = list.find(x => x.id === id);
      if (p && !CLOSED.includes(p.status)) setRemoving(p);
      setParams({}, { replace: true });
    }
  }, [list, params, setParams]);

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await api('/pets/' + removing.id + '/withdraw', { method: 'PUT' });
      toast.show(removing.name + ' is no longer listed');
      setRemoving(null);
      load();
    } catch (e) { toast.show(e.message, 'danger'); }
    finally { setBusy(false); }
  }

  if (!list) return <Loading />;
  return (
    <div className="container">
      <PageTitle title="Pets I listed" text="Pets you put up for rehoming.">
        <NavLink to="/rehome" className="btn btn-primary btn-sm">List another pet</NavLink>
      </PageTitle>
      {list.length === 0 ? <Empty title="You have not listed any pet" linkTo="/rehome" linkText="Rehome a pet" /> :
        <div className="row g-3">
          {list.map(p =>
            <div key={p.id} className="col-12 col-md-6 col-lg-4">
              <div className="pf-box p-3 h-100 d-flex flex-column">
                <div className="d-flex gap-3">
                  <div className="flex-shrink-0" style={{ width: 80 }}><PetPhoto image={p.imageUrl} alt={p.name} className="rounded" height={80} /></div>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <b className="text-truncate">{p.name}</b>
                      <StatusBadge status={p.status} />
                    </div>
                    <small className="text-muted d-block">Listed {niceDate(p.createdAt)}</small>
                    <small className="text-muted d-block">
                      {p.status === 'AVAILABLE' ? (p.pendingRequests || 0) + ' open ' + (p.pendingRequests === 1 ? 'request' : 'requests')
                        : p.status === 'REVIEW' ? 'Our team is checking it'
                        : p.status === 'ADOPTED' ? 'Found a new home 🏡'
                        : p.status === 'WITHDRAWN' ? 'You removed this listing' : ''}
                    </small>
                  </div>
                </div>
                {p.status === 'REJECTED' &&
                  <div className="alert alert-secondary small py-2 mt-2 mb-0"><b>Not approved.</b> {p.reviewNote || 'Please check the details and photo, then edit to send it again.'}</div>}
                <div className="d-flex gap-2 mt-3 mt-auto pt-3">
                  <NavLink to={'/pets/' + p.id} className="btn btn-outline-primary btn-sm flex-fill">View</NavLink>
                  {!CLOSED.includes(p.status) && <>
                    <NavLink to={'/rehome?edit=' + p.id} className="btn btn-outline-primary btn-sm flex-fill">Edit</NavLink>
                    <button className="btn btn-outline-danger btn-sm flex-fill" onClick={() => setRemoving(p)}>Remove listing</button>
                  </>}
                </div>
              </div>
            </div>)}
        </div>}
      <ConfirmModal show={!!removing} title={'Remove ' + (removing?.name || '') + '?'}
        text="The listing is hidden from everyone and any open requests are closed. This cannot be undone."
        confirmText={busy ? 'Removing...' : 'Remove listing'} danger onConfirm={remove} onCancel={() => !busy && setRemoving(null)} />
    </div>
  )
}
