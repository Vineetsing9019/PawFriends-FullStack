import { useEffect, useState } from 'react'
import { api, niceDate } from '../../api'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import ConfirmModal from '../../components/ConfirmModal'
import { usePageTitle } from '../../components/PageTitle'
import '../../components/flow/flow.css'

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [text, setText] = useState('');
  const [ask, setAsk] = useState(null);     // the user in the "Block?" / "Unblock?" box
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  usePageTitle('Admin · Users');
  function load() { api('/admin/users').then(setUsers).catch(e => { if (!e.expired) toast.show(e.message, 'danger'); setUsers([]); }); }
  useEffect(load, []);

  async function toggle() {
    if (busy || !ask) return;
    setBusy(true);
    setError('');
    try {
      await api('/admin/users/' + ask.id + '/toggle-active', { method: 'PUT' });
      toast.show(ask.name + (ask.active ? ' blocked' : ' unblocked'));
      setAsk(null);
      load();
    } catch (e) { setError(e.message); if (e.status === 409) load(); }
    finally { setBusy(false); }
  }

  if (!users) return <Loading />;
  const t = text.toLowerCase();
  const shown = users.filter(u => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t));
  return (
    <div className="pf-flow pf-toast-room">
      <h1 className="h3 mb-3">Users ({users.length})</h1>
      <label htmlFor="au-search" className="visually-hidden">Search name or email</label>
      <input id="au-search" type="search" className="form-control mb-3" placeholder="Search name or email" value={text} onChange={e => setText(e.target.value)} />
      <div className="pf-box p-0">
        <table className="table table-hover table-sm mb-0 pf-table-cards">
          <thead><tr><th>Name</th><th>Email</th><th className="d-none d-md-table-cell">City</th><th className="d-none d-md-table-cell">Joined</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {shown.map(u =>
              <tr key={u.id}>
                <td><b>{u.name}</b> {u.role === 'ROLE_ADMIN' && <span className="badge text-bg-dark">Admin</span>}</td>
                <td className="text-break">{u.email}<small className="text-muted d-block">{u.phone}</small></td>
                <td className="d-none d-md-table-cell">{u.city}</td>
                <td className="d-none d-md-table-cell">{niceDate(u.createdAt)}</td>
                <td data-label="Status">{!u.verified ? <span className="badge text-bg-warning">Not verified</span> : u.active ? <span className="badge text-bg-success">Active</span> : <span className="badge text-bg-danger">Blocked</span>}</td>
                <td className="text-end pf-actions">{u.role !== 'ROLE_ADMIN' && <button className={'btn btn-sm ' + (u.active ? 'btn-outline-danger' : 'btn-outline-success')} onClick={() => { setError(''); setAsk(u); }}>{u.active ? 'Block' : 'Unblock'}</button>}</td>
              </tr>)}
          </tbody>
        </table>
        {shown.length === 0 && <p className="text-muted small p-3 mb-0">No user matches “{text}”.</p>}
      </div>
      <ConfirmModal show={!!ask} title={(ask?.active ? 'Block ' : 'Unblock ') + (ask?.name || '') + '?'}
        text={ask?.active
          ? ask.name + ' (' + ask.email + ') will not be able to log in. Their open adoption requests are rejected.'
          : (ask?.name || '') + ' will be able to log in and send requests again.'}
        confirmText={busy ? 'Saving...' : ask?.active ? 'Block' : 'Unblock'} busy={busy} danger={!!ask?.active}
        onConfirm={toggle} onCancel={() => !busy && setAsk(null)}>
        {error && <div className="alert alert-danger small py-2 mb-0" role="alert">{error}</div>}
      </ConfirmModal>
    </div>
  )
}
