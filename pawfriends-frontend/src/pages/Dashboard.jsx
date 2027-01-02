import { useEffect, useState } from 'react'
import { Navigate, NavLink } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../api'
import { useAuth } from '../auth'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import { firstName } from '../components/flow/flow'

// The user's own home page after login
export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  // null = still loading (so the page never flashes zeros)
  const [requests, setRequests] = useState(null);
  const [favs, setFavs] = useState(null);
  const [mine, setMine] = useState(null);
  const [storyPetIds, setStoryPetIds] = useState(null);   // pets that already have a happy story

  useEffect(() => {
    if (isAdmin) return;
    api('/requests/my').then(list => setRequests([...list].sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate)))).catch(() => setRequests([]));
    api('/favorites').then(setFavs).catch(() => setFavs([]));
    api('/pets/mine').then(setMine).catch(() => setMine([]));
    api('/stories').then(list => setStoryPetIds((list || []).map(st => st.pet?.id))).catch(() => setStoryPetIds([]));
  }, []);

  if (isAdmin) return <Navigate to="/admin" replace />;   // admins have their own dashboard
  if (!requests || !favs || !mine) return <Loading />;

  const approved = requests.filter(r => r.status === 'APPROVED');
  const open = requests.filter(r => r.status === 'PENDING' || r.status === 'VISIT');
  const needsStory = storyPetIds !== null && approved.some(r => !storyPetIds.includes(r.pet.id));
  const asking = mine.reduce((n, p) => n + (['ADOPTED', 'WITHDRAWN'].includes(p.status) ? 0 : (p.openRequests ?? p.pendingRequests ?? 0)), 0);
  const isNew = requests.length === 0 && favs.length === 0 && mine.length === 0;

  // tiles only for things the user really has
  const tiles = [
    [open.length, 'Open requests', '/my-requests?status=PENDING'],
    [approved.length, 'Pets adopted', '/my-requests?status=APPROVED'],
    [favs.length, 'Favourites', '/favorites'],
    [mine.length, 'Pets I listed', '/my-pets'],
    [asking, asking === 1 ? 'Person asking for my pet' : 'People asking for my pets', '/my-pets'],
  ].filter(t => t[0] > 0);

  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle tabTitle="My dashboard" title={'Hi, ' + firstName(user.name) + ' 👋'} text={isNew ? 'Welcome to Animal Haven. Adoption is free.' : 'Here is what is happening with your adoptions.'} />

      {isNew &&
        <div className="pf-box mb-4">
          <h2 className="h5 mb-3">Start here</h2>
          <ol className="pf-steps">
            <li><span className="pf-step-n">1</span><span><b>Find a pet</b><small className="text-muted d-block">Dogs, cats and more near you</small></span></li>
            <li><span className="pf-step-n">2</span><span><b>Send a request</b><small className="text-muted d-block">A short form, free</small></span></li>
            <li><span className="pf-step-n">3</span><span><b>Meet and take home</b><small className="text-muted d-block">The shelter books your visit</small></span></li>
          </ol>
          <NavLink to="/pets" className="btn btn-warning btn-lg fw-semibold w-100">Find a pet</NavLink>
        </div>}

      {tiles.length > 0 &&
        <div className="row g-3 mb-4">
          {tiles.map(([n, label, to]) =>
            <div key={label} className="col-6 col-md-3"><NavLink to={to} className="pf-kpi d-block text-decoration-none h-100"><h3>{n}</h3><span>{label}</span></NavLink></div>)}
        </div>}

      <div className="row g-4">
        {requests.length > 0 &&
          <div className="col-md-7">
            <div className="pf-box">
              <h2 className="h5">Latest requests</h2>
              {requests.slice(0, 4).map(r =>
                <NavLink key={r.id} to={'/my-requests/' + r.id} className="d-flex align-items-center gap-2 py-2 border-bottom text-decoration-none text-body">
                  <img src={thumbUrl(r.pet.imageUrl)} className="pf-thumb" style={{ width: 44, height: 44 }} width="44" height="44" loading="lazy" alt="" />
                  <div className="flex-grow-1" style={{ minWidth: 0 }}><b>{r.pet.name}</b><small className="text-muted d-block">{niceDate(r.requestDate)}</small></div>
                  <StatusBadge status={r.status} />
                </NavLink>)}
            </div>
          </div>}
        <div className={requests.length > 0 ? 'col-md-5' : 'col-12'}>
          <div className="pf-box">
            <h2 className="h5">{isNew ? 'Other things you can do' : 'Quick actions'}</h2>
            <div className="d-grid gap-2">
              {!isNew && <NavLink to="/pets" className="btn btn-warning fw-semibold">Find a pet to adopt</NavLink>}
              <NavLink to="/rehome" className="btn btn-outline-primary">Give a pet for adoption</NavLink>
              {needsStory && <NavLink to="/write-story" className="btn btn-outline-primary">Write your happy story</NavLink>}
              <NavLink to="/profile" className="btn btn-outline-secondary">Edit my profile</NavLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
