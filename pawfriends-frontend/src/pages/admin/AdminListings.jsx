import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../../api'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import Empty from '../../components/Empty'

// Pets listed by users, waiting for approval
export default function AdminListings() {
  const [pets, setPets] = useState(null);
  const toast = useToast();
  function load() { api('/admin/pets').then(l => setPets(l.filter(p => p.status === 'REVIEW'))).catch(() => setPets([])); }
  useEffect(load, []);

  async function decide(p, ok) {
    try {
      await api('/admin/pets/' + p.id + (ok ? '/approve' : '/reject'), { method: 'PUT' });
      toast.show(p.name + (ok ? ' is now live' : ' rejected'));
      load();
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!pets) return <Loading />;
  return (
    <>
      <h3 className="mb-3">Listings to review ({pets.length})</h3>
      {pets.length === 0 ? <Empty title="Nothing to review" /> :
        pets.map(p =>
          <div key={p.id} className="pf-box d-flex flex-wrap gap-3 align-items-center mb-3">
            <img src={imageUrl(p.imageUrl)} className="pf-thumb" alt="" />
            <div className="flex-grow-1">
              <b>{p.name}</b> · {p.breed} · {p.category?.name} · {p.city}<br />
              <small className="text-muted">Listed by {p.postedByName} on {niceDate(p.createdAt)}</small>
              <p className="small mb-0 mt-1">{p.description}</p>
            </div>
            <div className="d-flex gap-2">
              <NavLink to={'/admin/pets/' + p.id + '/edit'} className="btn btn-outline-secondary btn-sm">Edit</NavLink>
              <button className="btn btn-success btn-sm" onClick={() => decide(p, true)}>Approve</button>
              <button className="btn btn-outline-danger btn-sm" onClick={() => decide(p, false)}>Reject</button>
            </div>
          </div>)}
    </>
  )
}
