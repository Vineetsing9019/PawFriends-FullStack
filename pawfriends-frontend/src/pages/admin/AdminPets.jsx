import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl } from '../../api'
import { useToast } from '../../toast'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import Loading from '../../components/Loading'

export default function AdminPets() {
  const [pets, setPets] = useState(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [del, setDel] = useState(null);
  const toast = useToast();

  function load() { api('/admin/pets').then(setPets).catch(e => toast.show(e.message, 'danger')); }
  useEffect(load, []);

  async function remove() {
    try {
      await api('/admin/pets/' + del.id, { method: 'DELETE' });
      toast.show(del.name + ' deleted');
      setDel(null);
      load();
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!pets) return <Loading />;
  const t = text.toLowerCase();
  const shown = pets.filter(p => (p.name.toLowerCase().includes(t) || (p.breed || '').toLowerCase().includes(t)) && (!status || p.status === status));

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h3 className="mb-0">Pets ({pets.length})</h3>
        <NavLink to="/admin/pets/new" className="btn btn-primary btn-sm">+ Add a pet</NavLink>
      </div>
      <div className="row g-2 mb-3">
        <div className="col-md-8"><input className="form-control" placeholder="Search name or breed" value={text} onChange={e => setText(e.target.value)} /></div>
        <div className="col-md-4"><select className="form-select" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option>AVAILABLE</option><option>REVIEW</option><option>ADOPTED</option><option>REJECTED</option></select></div>
      </div>
      <div className="pf-box p-0">
        <table className="table table-hover table-sm mb-0">
          <thead><tr><th>Pet</th><th className="d-none d-md-table-cell">Type</th><th className="d-none d-md-table-cell">City</th><th>Requests</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {shown.map(p =>
              <tr key={p.id}>
                <td><div className="d-flex align-items-center gap-2"><img src={imageUrl(p.imageUrl)} className="pf-thumb" style={{ width: 40, height: 40 }} alt="" /><div><b>{p.name}</b><small className="text-muted d-block">{p.breed}</small></div></div></td>
                <td className="d-none d-md-table-cell">{p.category?.name}</td>
                <td className="d-none d-md-table-cell">{p.city}</td>
                <td>{p.pendingRequests}</td>
                <td><StatusBadge status={p.status} /></td>
                <td className="text-end text-nowrap">
                  <NavLink to={'/pets/' + p.id} className="btn btn-outline-secondary btn-sm me-1">View</NavLink>
                  <NavLink to={'/admin/pets/' + p.id + '/edit'} className="btn btn-outline-primary btn-sm me-1">Edit</NavLink>
                  <button className="btn btn-outline-danger btn-sm" onClick={() => setDel(p)}>Delete</button>
                </td>
              </tr>)}
          </tbody>
        </table>
      </div>
      <ConfirmModal show={!!del} title={'Delete ' + (del?.name || '') + '?'} text="Its requests, favourites and stories are deleted too. This cannot be undone." confirmText="Delete" danger onConfirm={remove} onCancel={() => setDel(null)} />
    </>
  )
}
