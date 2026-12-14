import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, niceDate } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import ShareButtons from '../components/ShareButtons'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'

export default function PetDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [myRequest, setMyRequest] = useState(null);

  useEffect(() => {
    api('/pets/' + id).then(setPet).catch(e => setError(e.message));
    if (user && !isAdmin) {
      api('/favorites/ids').then(ids => setSaved(ids.includes(Number(id)))).catch(() => {});
      api('/requests/my').then(list => setMyRequest(list.find(r => r.pet.id === Number(id) && r.status === 'PENDING') || null)).catch(() => {});
    }
  }, [id, user]);

  async function toggleFavorite() {
    try {
      const d = await api('/favorites/' + id, { method: 'POST' });
      setSaved(d.saved);
      toast.show(d.message);
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (error) return <div className="container mt-5 text-center"><h4>{error}</h4><NavLink to="/pets">Back to pets</NavLink></div>;
  if (!pet) return <Loading />;

  const available = pet.status === 'AVAILABLE';
  const requested = pet.pendingRequests > 0;

  return (
    <div className="container mt-4">
      <NavLink to="/pets" className="small">&larr; All pets</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-lg-6">
          <div className="pf-box p-0 overflow-hidden position-relative">
            <PetPhoto image={pet.imageUrl} alt={pet.name} className="pf-photo-detail" />
            {requested && available &&
              <span className="pf-requested-tag" style={{ fontSize: 13 }}>Already requested by {pet.pendingRequests} {pet.pendingRequests === 1 ? 'person' : 'people'}</span>}
          </div>
          <div className="mt-3"><ShareButtons pet={pet} /></div>
        </div>

        <div className="col-lg-6">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <h2 className="mb-0">{pet.name}</h2>
              <p className="text-muted">{[pet.breed, pet.category?.name].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <StatusBadge status={pet.status} />
              {user && !isAdmin && <button className={'pf-heart position-static ' + (saved ? 'on' : '')} onClick={toggleFavorite} aria-label={saved ? 'Remove from favourites' : 'Add to favourites'} title={saved ? 'Remove from favourites' : 'Add to favourites'}>{saved ? '♥' : '♡'}</button>}
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-4"><div className="pf-fact"><small>Age</small>{pet.age}</div></div>
            <div className="col-4"><div className="pf-fact"><small>Gender</small>{pet.gender}</div></div>
            <div className="col-4"><div className="pf-fact"><small>Size</small>{pet.size || '-'}</div></div>
            <div className="col-4"><div className="pf-fact"><small>Colour</small>{pet.color || '-'}</div></div>
            <div className="col-4"><div className="pf-fact"><small>City</small>{pet.city}</div></div>
            <div className="col-4"><div className="pf-fact"><small>Vaccinated</small>{pet.vaccinated ? 'Yes' : 'No'}</div></div>
          </div>

          <h6>About {pet.name}</h6>
          <p>{pet.description}</p>
          {pet.healthNotes && <><h6>Health</h6><p className="text-muted">{pet.healthNotes}</p></>}
          {pet.postedByName && <p className="small text-muted">Listed by {pet.postedByName} (rehoming)</p>}

          {pet.status === 'ADOPTED' &&
            <div className="alert alert-primary">🏡 {pet.name} was adopted by <b>{pet.adoptedByName}</b>{pet.adoptedByCity ? ' from ' + pet.adoptedByCity : ''} on {niceDate(pet.adoptedDate)}.</div>}

          {available && <>
            {requested && !myRequest &&
              <div className="alert alert-warning small py-2">
                Someone already requested {pet.name}. You can still send your request: the shelter picks the best home.
              </div>}
            {myRequest
              ? <div className="alert alert-success">You requested {pet.name} on {niceDate(myRequest.requestDate)}. <NavLink to={'/my-requests/' + myRequest.id}>See your request</NavLink></div>
              : isAdmin
                ? <NavLink to={'/admin/pets/' + pet.id + '/edit'} className="btn btn-outline-primary">Edit this pet</NavLink>
                : <button className="btn btn-warning btn-lg fw-semibold w-100" onClick={() => navigate(user ? '/adopt/' + pet.id : '/login', { state: { from: '/adopt/' + pet.id } })}>
                    {user ? 'Adopt ' + pet.name + ' (free)' : 'Login to adopt ' + pet.name}
                  </button>}
            <p className="small text-muted mt-2 mb-0">Free adoption · The shelter calls you after approval</p>
          </>}
        </div>
      </div>
    </div>
  )
}
