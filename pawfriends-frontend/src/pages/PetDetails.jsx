import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, niceDate } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import ShareButtons from '../components/ShareButtons'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'
import Icon from '../components/Icon'
import { NotFoundCard, useTabTitle, OPEN_STATUSES } from '../components/flow/flow'

export default function PetDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [myRequest, setMyRequest] = useState(null);
  useTabTitle(pet ? pet.name + (pet.breed ? ', ' + pet.breed : '') + ' for adoption' : error ? 'Pet not found' : 'Pet');

  useEffect(() => {
    api('/pets/' + id).then(setPet).catch(e => setError(e.message));
    if (user && !isAdmin) {
      api('/favorites/ids').then(ids => setSaved(ids.includes(Number(id)))).catch(() => {});
      api('/requests/my').then(list => setMyRequest(list.find(r => r.pet.id === Number(id) && OPEN_STATUSES.includes(r.status)) || null)).catch(() => {});
    }
  }, [id, user]);

  async function toggleFavorite() {
    try {
      const d = await api('/favorites/' + id, { method: 'POST' });
      setSaved(d.saved);
      toast.show(d.message);
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (error) return <NotFoundCard title="We couldn't find this pet" text="It may have found a home already, or the link is wrong. Many other pets are waiting for you." />;
  if (!pet) return <Loading />;

  const available = pet.status === 'AVAILABLE';
  const requested = pet.pendingRequests > 0;
  const mine = !!user && pet.postedById != null && pet.postedById === user.id;
  const showAdopt = available && !mine && !myRequest && !isAdmin;
  const goAdopt = () => navigate(user ? '/adopt/' + pet.id : '/login', { state: { from: '/adopt/' + pet.id } });
  const adoptText = user ? 'Adopt ' + pet.name + ' (free)' : 'Log in to adopt ' + pet.name;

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
              <h1 className="h2 mb-0">{pet.name}</h1>
              <p className="text-muted">{[pet.breed, pet.category?.name].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <StatusBadge status={pet.status} />
              {!isAdmin && !mine && <button className={'pf-heart position-static ' + (saved ? 'on' : '')} onClick={user ? toggleFavorite : () => navigate('/login', { state: { from: '/pets/' + pet.id, notice: 'Log in to save pets you like.' } })} aria-label={saved ? 'Remove from favourites' : 'Add to favourites'} title={saved ? 'Remove from favourites' : 'Add to favourites'}><Icon name={saved ? 'heartFill' : 'heart'} /></button>}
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
          <p className="small text-muted mb-1">{pet.postedByName ? 'Listed by ' + pet.postedByName + ' (rehoming)' : 'Listed by the Paw Friends shelter'}{pet.createdAt ? ' on ' + niceDate(pet.createdAt) : ''}{pet.neutered ? ' · Neutered' : ''}</p>
          {pet.status === 'AVAILABLE' && <div className="alert alert-warning small mt-3 mb-0"><b>Adoption here is always free.</b> Never pay anyone for a pet, "token money", transport or a booking. If someone asks for money, do not pay and <NavLink to="/contact">tell us</NavLink>.</div>}


          {mine &&
            <div className="border rounded-3 p-3 mb-3" style={{ background: '#eaf2ff' }}>
              <h6 className="mb-1">This is your listing</h6>
              <p className="small mb-2">
                Status: <StatusBadge status={pet.status} />
                {pet.status === 'AVAILABLE' && <> · {pet.pendingRequests || 0} {pet.pendingRequests === 1 ? 'person has' : 'people have'} asked for {pet.name}</>}
                {pet.status === 'REVIEW' && <> · Our team is checking it. It shows to everyone once approved.</>}
              </p>
              {pet.status === 'REJECTED' && pet.reviewNote && <p className="small mb-2"><b>Reason:</b> {pet.reviewNote}</p>}
              {!['ADOPTED', 'WITHDRAWN'].includes(pet.status) &&
                <div className="d-flex gap-2">
                  <NavLink to={'/rehome?edit=' + pet.id} className="btn btn-outline-primary btn-sm">Edit listing</NavLink>
                  <NavLink to={'/my-pets?remove=' + pet.id} className="btn btn-outline-danger btn-sm">Remove listing</NavLink>
                </div>}
            </div>}

          {pet.status === 'ADOPTED' &&
            <div className="alert alert-primary">🏡 {pet.name} was adopted by <b>{pet.adoptedByName}</b>{pet.adoptedByCity ? ' from ' + pet.adoptedByCity : ''} on {niceDate(pet.adoptedDate)}.</div>}

          {available && !mine && <>
            {requested && !myRequest &&
              <div className="alert alert-warning small py-2">
                Someone already requested {pet.name}. You can still send your request: the shelter picks the best home.
              </div>}
            {myRequest && <div className="alert alert-success">You requested {pet.name} on {niceDate(myRequest.requestDate)}. <NavLink to={'/my-requests/' + myRequest.id}>See your request</NavLink></div>}
            {!myRequest && isAdmin && <NavLink to={'/admin/pets/' + pet.id + '/edit'} className="btn btn-outline-primary">Edit this pet</NavLink>}
            {showAdopt && <button className="btn btn-warning btn-lg fw-semibold w-100 d-none d-md-block" onClick={goAdopt}>{adoptText}</button>}
            <p className="small text-muted mt-2 mb-0">Free adoption · The shelter calls you after approval</p>
          </>}
        </div>
      </div>

      {showAdopt && <>
        {/* phones: the one Adopt button stays at the bottom of the screen; the spacer keeps it off the text */}
        <div className="d-md-none" style={{ height: 88 }} aria-hidden="true" />
        <div className="d-md-none position-fixed start-0 end-0 bottom-0 bg-white border-top px-3 pt-2 shadow"
          style={{ zIndex: 1030, paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}>
          <button className="btn btn-warning btn-lg fw-semibold w-100" onClick={goAdopt}>{adoptText}</button>
        </div>
      </>}
    </div>
  )
}
