import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, thumbUrl } from '../../api'
import { usePageTitle } from '../../components/PageTitle'
import { useToast } from '../../toast'
import StatusBadge, { statusWord } from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import { ListSkeleton } from '../../components/core/CardSkeleton'
import { usePaged, useDebounced, hasWords } from '../../components/core/usePaged'
import Empty, { LoadError } from '../../components/Empty'
import Pager from '../../components/Pager'
import '../../components/flow/flow.css'

const STATUSES = ['AVAILABLE', 'REVIEW', 'ADOPTED', 'REJECTED', 'WITHDRAWN'];

export default function AdminPets() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  usePageTitle('Admin · Pets');

  // the server searches, filters and sends 20 pets at a time; an older server sends all and the same is done here
  const q = useDebounced(text.trim());
  const t = text.trim().toLowerCase();
  const list = usePaged('/admin/pets', {
    size: 20,
    query: { q, status },
    verify: p => (!status || p.status === status) && hasWords(p, q),
    filter: p => (p.name.toLowerCase().includes(t) || (p.breed || '').toLowerCase().includes(t)) && (!status || p.status === status),
  });
  const shown = list.items;
  const load = list.reload;

  async function remove() {
    if (busy || !del) return;
    setBusy(true);
    setError('');
    try {
      await api('/admin/pets/' + del.id, { method: 'DELETE' });
      toast.show(del.name + ' deleted');
      setDel(null);
      load();
    } catch (e) { setError(e.message); if (e.status === 409) load(); }
    finally { setBusy(false); }
  }

  const open = del ? (del.openRequests ?? del.pendingRequests ?? 0) : 0;

  return (
    <div className="pf-flow pf-toast-room">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Pets{list.loading ? '' : ' (' + list.total + ')'}</h1>
        <NavLink to="/admin/pets/new" className="btn btn-primary">+ Add a pet</NavLink>
      </div>
      <div className="row g-2 mb-3">
        <div className="col-md-8"><label htmlFor="ap-search" className="visually-hidden">Search name or breed</label><input id="ap-search" type="search" className="form-control" placeholder="Search name or breed" value={text} onChange={e => setText(e.target.value)} /></div>
        <div className="col-md-4"><label htmlFor="ap-status" className="visually-hidden">Status</label><select id="ap-status" className="form-select" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{statusWord(s)}</option>)}</select></div>
      </div>
      {list.loading ? <ListSkeleton count={6} text="Loading pets" />
        : list.error && shown.length === 0 ? <LoadError what="the pets" error={list.error} onRetry={list.reload} />
        : shown.length === 0 ? <Empty title={t || status ? 'No pet matches' : 'No pets yet'} text={t || status ? 'Try another name or status.' : undefined}
          onAction={t || status ? () => { setText(''); setStatus(''); } : undefined} actionText="Clear the search" quiet />
        : <>
      <div className={'pf-box p-0 pf-list' + (list.busy ? ' is-busy' : '')}>
        <table className="table table-hover table-sm mb-0 pf-table-cards">
          <thead><tr><th>Pet</th><th className="d-none d-lg-table-cell">Type</th><th className="d-none d-lg-table-cell">City</th><th>Requests</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {shown.map(p =>
              <tr key={p.id}>
                <td><div className="d-flex align-items-center gap-2"><img src={thumbUrl(p.imageUrl)} className="pf-thumb" style={{ width: 40, height: 40 }} width="40" height="40" loading="lazy" alt="" /><div style={{ minWidth: 0 }}><b>{p.name}</b><small className="text-muted d-block">{p.breed}</small></div></div></td>
                <td className="d-none d-lg-table-cell">{p.category?.name}</td>
                <td className="d-none d-lg-table-cell">{p.city}</td>
                <td data-label="Requests">{p.pendingRequests}</td>
                <td data-label="Status"><StatusBadge status={p.status} /></td>
                <td className="text-end text-nowrap pf-actions">
                  <NavLink to={'/pets/' + p.id} className="btn btn-outline-secondary btn-sm me-1">View</NavLink>
                  <NavLink to={'/admin/pets/' + p.id + '/edit'} className="btn btn-outline-primary btn-sm me-1">Edit</NavLink>
                  {/* an adopted pet keeps its history: the server never deletes it, so there is no button that only fails */}
                  {p.status !== 'ADOPTED' && <button className="btn btn-outline-danger btn-sm" onClick={() => { setError(''); setDel(p); }}>Delete</button>}
                </td>
              </tr>)}
          </tbody>
        </table>
      </div>
      <Pager list={list} table />
      </>}
      <ConfirmModal show={!!del} title={'Delete ' + (del?.name || '') + '?'}
        text={(open > 0
          ? open + ' open ' + (open === 1 ? 'request' : 'requests') + ' for ' + del.name + ' will be closed and ' + (open === 1 ? 'that person is' : 'those people are') + ' told the listing was removed. '
          : 'No open requests. ') + 'Its requests, favourites and stories are deleted too. This cannot be undone.'}
        confirmText={busy ? 'Deleting...' : open > 0 ? 'Delete and close ' + open + (open === 1 ? ' request' : ' requests') : 'Delete'} busy={busy} danger
        onConfirm={remove} onCancel={() => !busy && setDel(null)}>
        {error && <div className="alert alert-danger small py-2 mb-0" role="alert">{error}</div>}
      </ConfirmModal>
    </div>
  )
}
