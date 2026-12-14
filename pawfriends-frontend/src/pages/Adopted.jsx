import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../api'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

// Pets that already found a home
export default function Adopted() {
  const [pets, setPets] = useState(null);
  const [type, setType] = useState('');

  useEffect(() => { api('/pets/adopted').then(setPets).catch(() => setPets([])); }, []);

  if (!pets) return <Loading />;
  const types = [...new Set(pets.map(p => p.category?.name))];
  const shown = type ? pets.filter(p => p.category?.name === type) : pets;

  return (
    <div className="container">
      <PageTitle title={`🏡 ${pets.length} pets found a home`} text="Every one of them was adopted for free through Paw Friends.">
        <select className="form-select form-select-sm" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All types</option>
          {types.map(t => <option key={t}>{t}</option>)}
        </select>
      </PageTitle>
      {shown.length === 0 ? <Empty title="No adopted pets yet" /> :
        <div className="row">
          {shown.map(p =>
            <div key={p.id} className="col-12 col-sm-6 col-lg-4 col-xl-3 mb-4">
              <div className="card h-100 pf-card">
                <img src={imageUrl(p.imageUrl)} className="card-img-top pf-card-img" alt={p.name} style={{ filter: 'saturate(.9)' }} />
                <div className="card-body">
                  <h5 className="card-title mb-0">{p.name} <span className="badge text-bg-primary ms-1">ADOPTED</span></h5>
                  <p className="text-muted small mb-2">{[p.breed, p.category?.name].filter(Boolean).join(" · ")}</p>
                  <table className="table table-sm small mb-2">
                    <tbody>
                      <tr><td className="text-muted">Animal</td><td>{p.category?.name}</td></tr>
                      <tr><td className="text-muted">Adopted by</td><td>{p.adoptedByName}{p.adoptedByCity ? ', ' + p.adoptedByCity : ''}</td></tr>
                      <tr><td className="text-muted">Date</td><td>{niceDate(p.adoptedDate)}</td></tr>
                    </tbody>
                  </table>
                  <NavLink to={'/pets/' + p.id} className="btn btn-outline-primary btn-sm">View</NavLink>
                </div>
              </div>
            </div>
          )}
        </div>}
      <div className="text-center mt-3"><NavLink to="/pets" className="btn btn-warning fw-semibold">Adopt the next one</NavLink></div>
    </div>
  )
}
