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
import { WhoAsked, AdopterCard, editBlockedText } from '../components/flow/owner'

const CLOSED = ['ADOPTED', 'WITHDRAWN'];

// Pets the user put up for rehoming, as cards that fit a phone
export default function MyPets() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(null);
  const [removing, setRemoving] = useState(null);   // the pet in the "Remove listing?" box
  const [busy, setBusy] = useState(false);
  const [removeError, setRemoveError] = useState('');

  function load() { return api('/pets/mine').then(setList).catch(() => setList([])); }
  useEffect(() => { load(); }, []);

  // /my-pets?remove=30 (from the pet page) opens the remove box for pet 30
  useEffect(() => {
    const id = Number(params.get('remove'));
    if (id && list) {
      const p = list.find(x => x.id === id);
      if (p && !CLOSED.includes(p.status)) setRemoving(p);
      setParams({}, { replace: true, preventScrollReset: true });
    }
  }, [list, params, setParams]);

  async function remove() {
    if (busy) return;
    setBusy(true);
    setRemoveError('');
    try {
      await api('/pets/' + removing.id + '/withdraw', { method: 'PUT' });
      toast.show(removing.name + ' is no longer listed');
      setRemoving(null);
      load();
    } catch (e) { setRemoveError(e.message); if (e.status === 409) load(); }
    finally { setBusy(false); }
  }

  if (!list) return <Loading />;
  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle title="Pets I listed" text="Pets you put up for rehoming.">
        <NavLink to="/rehome" className="btn btn-primary btn-sm">List another pet</NavLink>
      </PageTitle>
      {list.length === 0 ? <Empty title="You have not listed any pet" linkTo="/rehome" linkText="Rehome a pet" /> :
        <div className="row g-3">
          {list.map(p => {
            const asked = p.openRequests ?? p.pendingRequests ?? 0;
            return <div key={p.id} className="col-12 col-md-6 col-lg-4">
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
                      {p.status === 'AVAILABLE' ? asked + ' open ' + (asked === 1 ? 'request' : 'requests')
                        : p.status === 'REVIEW' ? 'Our team is checking it'
                        : p.status === 'ADOPTED' ? 'Found a new home 🏡'
                        : p.status === 'WITHDRAWN' ? 'You removed this listing' : ''}
                    </small>
                  </div>
                </div>
                {p.status === 'REJECTED' &&
                  <div className="alert alert-secondary small py-2 mt-2 mb-0"><b>Not approved.</b> {p.reviewNote || 'Please check the details and photo, then edit to send it again.'}</div>}
                {!CLOSED.includes(p.status) && <WhoAsked petId={p.id} petName={p.name} count={asked} />}
                {p.status === 'ADOPTED' && <AdopterCard petId={p.id} petName={p.name} />}
                {!CLOSED.includes(p.status) && asked > 0 && <small className="text-muted d-block mt-2">{editBlockedText(asked)}</small>}
                <div className="d-flex gap-2 mt-auto pt-3">
                  <NavLink to={'/pets/' + p.id} className="btn btn-outline-primary btn-sm flex-fill">View</NavLink>
                  {!CLOSED.includes(p.status) && <>
                    {asked === 0 && <NavLink to={'/rehome?edit=' + p.id} className="btn btn-outline-primary btn-sm flex-fill">Edit</NavLink>}
                    <button className="btn btn-outline-danger btn-sm flex-fill" onClick={() => { setRemoveError(''); setRemoving(p); }}>Remove listing</button>
                  </>}
                </div>
              </div>
            </div>; })}
        </div>}
      <ConfirmModal show={!!removing} title={'Remove ' + (removing?.name || '') + '?'}
        text={'The listing is hidden from everyone' + ((removing?.openRequests ?? removing?.pendingRequests) > 0 ? ' and the ' + (removing.openRequests ?? removing.pendingRequests) + ' open request(s) are closed' : '') + '. This cannot be undone.'}
        confirmText={busy ? 'Removing...' : 'Remove listing'} busy={busy} danger onConfirm={remove} onCancel={() => !busy && setRemoving(null)}>
        {removeError && <div className="alert alert-danger small py-2 mb-0" role="alert">{removeError}</div>}
      </ConfirmModal>
    </div>
  )
}
