import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { niceDate } from '../api'
import PetPhoto from '../components/PetPhoto'
import PageTitle from '../components/PageTitle'
import CardSkeleton from '../components/core/CardSkeleton'
import { useLive } from '../components/core/useLive'
import Empty from '../components/Empty'

// Pets that already found a home
export default function Adopted() {
  const [list, error] = useLive('/pets/adopted');
  const [type, setType] = useState('');

  if (!list && !error) return (
    <div className="container">
      <PageTitle tabTitle="Adopted pets" title="Pets that found a home" text="Every one of them was adopted for free through Paw Friends." />
      <CardSkeleton count={8} cols="col-12 col-sm-6 col-lg-4 col-xl-3" />
    </div>
  );
  const pets = list || [];
  const types = [...new Set(pets.map(p => p.category?.name))];
  const shown = type ? pets.filter(p => p.category?.name === type) : pets;

  return (
    <div className="container">
      <PageTitle tabTitle="Adopted pets" title={`${pets.length} pets found a home`} text="Every one of them was adopted for free through Paw Friends.">
        <select className="form-select form-select-sm" aria-label="Animal type" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All types</option>
          {types.map(t => <option key={t}>{t}</option>)}
        </select>
      </PageTitle>
      {shown.length === 0 ? <Empty title={error && !list ? 'Could not load the adopted pets' : 'No adopted pets yet'} text={error && !list ? error.message : undefined} /> :
        <div className="row">
          {shown.map(p =>
            <div key={p.id} className="col-12 col-sm-6 col-lg-4 col-xl-3 mb-4">
              <div className="card h-100 pf-card">
                <PetPhoto image={p.imageUrl} alt={p.name} className="pf-photo-card" />
                <div className="card-body">
                  <h2 className="h5 card-title mb-0">{p.name} <span className="badge text-bg-primary ms-1">ADOPTED</span></h2>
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
