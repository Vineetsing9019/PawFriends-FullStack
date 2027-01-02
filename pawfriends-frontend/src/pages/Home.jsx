import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { BASE } from '../api'
import PetCard from '../components/PetCard'
import Icon from '../components/Icon'
import CardSkeleton from '../components/core/CardSkeleton'
import { useLive } from '../components/core/useLive'
import { usePaged } from '../components/core/usePaged'
import { usePageTitle } from '../components/PageTitle'

// "Dog" -> "Dogs", but "Cattle" stays "Cattle"
const plural = name => (/(cattle|sheep|fish|deer)$/i.test(name) || /s$/i.test(name) ? name : name + 's');

export default function Home() {
  // Only the first 4 pets and 3 stories are asked for (/pets?page=0&size=4). They show at once on a second
  // visit and the server's answer replaces them when it arrives; a sleeping server gets the saved list instead.
  const pets = usePaged('/pets', { size: 4, live: true, saveFirst: true, filter: p => p.status === 'AVAILABLE', verify: p => p.status === 'AVAILABLE' });
  const storyList = usePaged('/stories', { size: 3, live: true, saveFirst: true });
  const [statsNow] = useLive('/stats');
  const [categoryList] = useLive('/categories');
  const stats = statsNow || {};
  const categories = categoryList || [];
  const stories = storyList.items;
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  usePageTitle();

  function search(e) {
    e.preventDefault();
    const text = q.trim();
    navigate(text ? '/pets?q=' + encodeURIComponent(text) : '/pets');
  }

  return (
    <>
      <section className="pf-hero">
        <picture>
          <source type="image/webp" srcSet={`${BASE}images/hero-600.webp 600w, ${BASE}images/hero-1000.webp 1000w`} sizes="100vw" />
          <img className="pf-hero-img" src={BASE + 'images/hero-1000.jpg'} alt="" width="1000" height="1206" fetchPriority="high" decoding="async" />
        </picture>
        <div className="text-center px-3 pf-hero-text">
          <h1>Find Your Best Friend</h1>
          <p className="pf-tagline">GIVE HOME - MAKE HOME</p>
          {/* the one main action: search (an empty search opens the whole list) */}
          <form className="input-group pf-hero-search" role="search" onSubmit={search}>
            <input type="search" className="form-control" placeholder="Search: dog, Persian, Labrador…" aria-label="Search pets by animal, city or breed"
              enterKeyHint="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} />
            <button className="btn btn-warning fw-semibold px-3" aria-label="Search pets"><Icon name="search" /><span className="d-none d-md-inline ms-2">Find a pet</span></button>
          </form>
          <p className="mt-3 mb-0 small">Adoption is always free</p>
        </div>
      </section>

      {/* The two things a visitor comes to do, side by side near the top: adopt, or hand in a pet. */}
      <div className="container">
        <div className="row g-3 my-4">
          <div className="col-md-6">
            <div className="pf-box h-100 d-flex flex-column">
              <h2 className="h4 mb-1">Adopt a pet</h2>
              <p className="text-muted flex-grow-1 mb-3">Give a rescued animal a loving home. Every adoption is free.</p>
              <NavLink to="/pets" className="btn btn-warning fw-semibold align-self-start px-4">Browse pets</NavLink>
            </div>
          </div>
          <div className="col-md-6">
            <div className="pf-box h-100 d-flex flex-column">
              <h2 className="h4 mb-1">Give a pet for adoption</h2>
              <p className="text-muted flex-grow-1 mb-3">Can't keep your pet? List it with us and we'll find it a safe, loving home. No charge.</p>
              <NavLink to="/rehome" className="btn btn-outline-primary fw-semibold align-self-start px-4">Give a pet</NavLink>
            </div>
          </div>
        </div>
      </div>

      {/* phones: animal types, then the first pets, then the numbers. Bigger screens: the numbers first. */}
      <div className="container d-flex flex-column">
        <div className="row text-center g-3 pf-stats order-3 order-md-1">
          <div className="col-4"><div className="pf-stat"><h3>{stats.pets ?? '-'}</h3><span>Pets</span></div></div>
          <div className="col-4"><div className="pf-stat"><h3>{stats.available ?? '-'}</h3><span>Available</span></div></div>
          <div className="col-4"><div className="pf-stat"><h3>{stats.adopted ?? '-'}</h3><span>Adopted</span></div></div>
        </div>

        <div className="order-1 order-md-2">
          <h2 className="text-center mt-5 mb-4 d-none d-md-block">Who are you looking for?</h2>
          <nav className="row g-3 justify-content-center pf-cats mt-2 mt-md-0" aria-label="Animal types">
            {categories.map(c =>
              <div key={c.id} className="col-6 col-md-4 col-lg">
                <NavLink to={'/pets?category=' + encodeURIComponent(c.name)} className="pf-reason">
                  <span className="fs-1" aria-hidden="true">{c.icon}</span>
                  <h3 className="h5 mt-2 mb-1">{plural(c.name)}</h3>
                  <p className="small text-muted mb-0">{c.description}</p>
                </NavLink>
              </div>
            )}
          </nav>
        </div>

        <div className="order-2 order-md-3">
          <div className="d-flex justify-content-between align-items-center mt-2 mt-md-5 mb-2 mb-md-3">
            <h2 className="h3 mb-0">Waiting for a home</h2>
            <NavLink to="/pets" className="py-2">See all pets</NavLink>
          </div>
          {pets.loading
            ? <CardSkeleton count={4} />
            : pets.items.length === 0
            ? <p className="text-muted pf-home-none">{pets.error ? 'The pets could not be loaded right now.' : 'No pets are listed right now.'} <NavLink to="/pets">Open the pet list</NavLink></p>
            : <div className="row g-3">
              {pets.items.map(p => <PetCard key={p.id} pet={p} />)}
            </div>}
        </div>

        <div className="order-4">
        <h2 className="h3 mt-4 mb-3">How adoption works</h2>
        <div className="row g-3">
          <div className="col-md-3"><div className="pf-step"><b>1. Find</b><p>Search pets by type, breed or name.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>2. Request</b><p>Log in and tell us about your home.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>3. Approval</b><p>The shelter checks and books a visit.</p></div></div>
          <div className="col-md-3"><div className="pf-step"><b>4. Take home</b><p>Meet your new friend and take them home.</p></div></div>
        </div>
        <div className="text-center mt-3"><NavLink to="/how-it-works" className="btn btn-outline-primary btn-sm">Read the full guide</NavLink></div>

        {stories.length > 0 && <>
          <div className="d-flex justify-content-between align-items-center mt-5 mb-3">
            <h2 className="h3 mb-0">Happy stories</h2>
            <NavLink to="/stories" className="py-2">All stories</NavLink>
          </div>
          <div className="row g-3">
            {stories.map(s =>
              <div key={s.id} className="col-md-4">
                <div className="pf-story">
                  <p className="mb-2">“{s.text.length > 140 ? s.text.slice(0, s.text.lastIndexOf(' ', 140)) + '…' : s.text}”</p>
                  <small className="text-muted">{s.userName}{s.pet && <> adopted <NavLink to={'/pets/' + s.pet.id}>{s.pet.name}</NavLink></>}</small>
                </div>
              </div>
            )}
          </div>
        </>}
        </div>
      </div>
    </>
  )
}
