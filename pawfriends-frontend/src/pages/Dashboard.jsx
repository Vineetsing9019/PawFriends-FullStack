import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../api'
import { useAuth } from '../auth'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'

// The user's own home page after login
export default function Dashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [favs, setFavs] = useState([]);
  const [mine, setMine] = useState([]);
  const [storyPetIds, setStoryPetIds] = useState(null);   // pets that already have a happy story

  useEffect(() => {
    api('/requests/my').then(list => setRequests([...list].sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate)))).catch(() => {});
    api('/favorites').then(setFavs).catch(() => {});
    api('/pets/mine').then(setMine).catch(() => {});
    api('/stories').then(list => setStoryPetIds((list || []).map(st => st.pet?.id))).catch(() => setStoryPetIds([]));
  }, []);

  const approved = requests.filter(r => r.status === 'APPROVED');
  const open = requests.filter(r => r.status === 'PENDING' || r.status === 'VISIT');
  const needsStory = storyPetIds !== null && approved.some(r => !storyPetIds.includes(r.pet.id));
  return (
    <div className="container">
      <PageTitle title={'Hi, ' + user.name + ' 👋'} text="Here is what is happening with your adoptions." />
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><NavLink to="/my-requests?status=PENDING" className="pf-kpi d-block text-decoration-none"><h3>{open.length}</h3><span>Open requests</span></NavLink></div>
        <div className="col-6 col-md-3"><NavLink to="/my-requests?status=APPROVED" className="pf-kpi d-block text-decoration-none"><h3>{approved.length}</h3><span>Pets adopted</span></NavLink></div>
        <div className="col-6 col-md-3"><NavLink to="/favorites" className="pf-kpi d-block text-decoration-none"><h3>{favs.length}</h3><span>Favourites</span></NavLink></div>
        <div className="col-6 col-md-3"><NavLink to="/my-pets" className="pf-kpi d-block text-decoration-none"><h3>{mine.length}</h3><span>Pets I listed</span></NavLink></div>
      </div>
      <div className="row g-4">
        <div className="col-md-7">
          <div className="pf-box">
            <h5>Latest requests</h5>
            {requests.length === 0 ? <p className="text-muted small">No requests yet. <NavLink to="/pets">Find a pet</NavLink></p> :
              requests.slice(0, 4).map(r =>
                <NavLink key={r.id} to={'/my-requests/' + r.id} className="d-flex align-items-center gap-2 py-2 border-bottom text-decoration-none text-body">
                  <img src={imageUrl(r.pet.imageUrl)} className="pf-thumb" style={{ width: 44, height: 44 }} alt="" />
                  <div className="flex-grow-1"><b>{r.pet.name}</b><small className="text-muted d-block">{niceDate(r.requestDate)}</small></div>
                  <StatusBadge status={r.status} />
                </NavLink>)}
          </div>
        </div>
        <div className="col-md-5">
          <div className="pf-box">
            <h5>Quick actions</h5>
            <div className="d-grid gap-2">
              <NavLink to="/pets" className="btn btn-warning fw-semibold">Find a pet to adopt</NavLink>
              <NavLink to="/rehome" className="btn btn-outline-primary">List a pet for rehoming</NavLink>
              {needsStory && <NavLink to="/write-story" className="btn btn-outline-primary">Write your happy story</NavLink>}
              <NavLink to="/profile" className="btn btn-outline-secondary">Edit my profile</NavLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
