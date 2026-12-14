import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, BASE } from '../api'
import PetCard from '../components/PetCard'

export default function Home() {
  const [pets, setPets] = useState([]);
  const [stats, setStats] = useState({});
  const [categories, setCategories] = useState([]);
  const [stories, setStories] = useState([]);

  useEffect(() => {
    api('/pets').then(setPets).catch(() => {});
    api('/stats').then(setStats).catch(() => {});
    api('/categories').then(setCategories).catch(() => {});
    api('/stories').then(setStories).catch(() => {});
  }, []);

  const available = pets.filter(p => p.status === 'AVAILABLE');

  return (
    <>
      <section className="pf-hero" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.5)), url(${BASE}images/hero.jpg)` }}>
        <div className="text-center px-3">
          <h1>Find Your Best Friend</h1>
          <p className="pf-tagline">GIVE HOME - MAKE HOME</p>
          <NavLink to="/pets" className="btn btn-warning btn-lg px-5 fw-semibold">Adopt Now</NavLink>
          <p className="mt-3 mb-0 small">Adoption is always free</p>
        </div>
      </section>

      <div className="container">
        <div className="row text-center g-3 pf-stats">
          <div className="col-4"><div className="pf-stat"><h3>{stats.pets ?? '-'}</h3><span>Pets</span></div></div>
          <div className="col-4"><div className="pf-stat"><h3>{stats.available ?? '-'}</h3><span>Waiting for a home</span></div></div>
          <div className="col-4"><div className="pf-stat"><h3>{stats.adopted ?? '-'}</h3><span>Adopted</span></div></div>
        </div>

        <h2 className="text-center mt-5 mb-4">Who are you looking for?</h2>
        <div className="row g-3 justify-content-center">
          {categories.map(c =>
            <div key={c.id} className="col-6 col-md-4 col-lg">
              <NavLink to={'/pets?category=' + c.name} className="pf-reason">
                <span className="fs-1">{c.icon}</span>
                <h5 className="mt-2 mb-1">{c.name}s</h5>
                <p className="small text-muted mb-0">{c.description}</p>
              </NavLink>
            </div>
          )}
        </div>

        <div className="d-flex justify-content-between align-items-center mt-5 mb-3">
          <h3 className="mb-0">Waiting for a home</h3>
          <NavLink to="/pets">See all pets</NavLink>
        </div>
        <div className="row">
          {available.slice(0, 4).map(p => <PetCard key={p.id} pet={p} />)}
        </div>

        <h3 className="mt-4 mb-3">How adoption works</h3>
        <div className="row g-3">
          <div className="col-md-3"><div className="pf-step"><b>1. Find</b><p>Search pets by type, city or name.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>2. Request</b><p>Login and tell us about your home.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>3. Approval</b><p>The shelter checks and emails you.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>4. Take home</b><p>Pick up your new friend, for free.</p></div></div>
        </div>
        <div className="text-center mt-3"><NavLink to="/how-it-works" className="btn btn-outline-primary btn-sm">Read the full guide</NavLink></div>

        {stories.length > 0 && <>
          <div className="d-flex justify-content-between align-items-center mt-5 mb-3">
            <h3 className="mb-0">Happy stories</h3>
            <NavLink to="/stories">All stories</NavLink>
          </div>
          <div className="row g-3">
            {stories.slice(0, 3).map(s =>
              <div key={s.id} className="col-md-4">
                <div className="pf-story">
                  <p className="mb-2">“{s.text.length > 140 ? s.text.slice(0, 140) + '…' : s.text}”</p>
                  <small className="text-muted">{s.userName} adopted <NavLink to={'/pets/' + s.pet.id}>{s.pet.name}</NavLink></small>
                </div>
              </div>
            )}
          </div>
        </>}

        <div className="pf-box text-center mt-5">
          <h4>Can't keep your pet?</h4>
          <p className="text-muted">List it with us and we will find it a safe, loving home. No charge.</p>
          <NavLink to="/rehome" className="btn btn-primary">Rehome a pet</NavLink>
        </div>
      </div>
    </>
  )
}
