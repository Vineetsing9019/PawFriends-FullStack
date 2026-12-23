import { useEffect, useState } from 'react'
import { api, niceDate } from '../../api'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import { usePageTitle } from '../../components/PageTitle'

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [text, setText] = useState('');
  const toast = useToast();
  usePageTitle('Admin · Users');
  function load() { api('/admin/users').then(setUsers).catch(() => setUsers([])); }
  useEffect(load, []);

  async function toggle(u) {
    try {
      await api('/admin/users/' + u.id + '/toggle-active', { method: 'PUT' });
      toast.show(u.name + (u.active ? ' blocked' : ' unblocked'));
      load();
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!users) return <Loading />;
  const t = text.toLowerCase();
  const shown = users.filter(u => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t));
  return (
    <>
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
                <td className="text-end pf-actions">{u.role !== 'ROLE_ADMIN' && <button className={'btn btn-sm ' + (u.active ? 'btn-outline-danger' : 'btn-outline-success')} onClick={() => toggle(u)}>{u.active ? 'Block' : 'Unblock'}</button>}</td>
              </tr>)}
          </tbody>
        </table>
      </div>
    </>
  )
}
