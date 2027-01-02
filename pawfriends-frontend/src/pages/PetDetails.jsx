import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, imageUrl, niceDate, BASE } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import StatusBadge from '../components/StatusBadge'
import ShareButtons, { shareText } from '../components/ShareButtons'
import { LoadError } from '../components/Empty'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'
import Icon from '../components/Icon'
import { NotFoundCard, useTabTitle, OPEN_STATUSES, Lightbox, firstName } from '../components/flow/flow'
import { WhoAsked, AdopterCard, editBlockedText } from '../components/flow/owner'

export default function PetDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState(null);
  const [again, setAgain] = useState(0);     // +1 = try to load the pet again
  const [saved, setSaved] = useState(false);
  const [myRequest, setMyRequest] = useState(null);
  const [zoom, setZoom] = useState(false);
  const savingFav = useRef(false);   // a double tap on the heart must not save and un-save
  const shareRow = useRef(null);
  useTabTitle(pet ? pet.name + (pet.breed ? ', ' + pet.breed : '') + ' for adoption' : error ? (error.status === 404 ? 'Pet not found' : 'Could not load the pet') : 'Pet');

  useEffect(() => {
    setPet(null); setError(null); setMyRequest(null); setZoom(false);
    // a saved copy may show first when the server is slow; onLive brings the server's answer (or "hidden now") after it
    api('/pets/' + id, { onLive: (data, err) => (err ? setError(err) : setPet(data)) }).then(setPet).catch(setError);
    if (user && !isAdmin) {
      api('/favorites/ids').then(ids => setSaved(ids.includes(Number(id)))).catch(() => {});
      api('/requests/my').then(list => setMyRequest(list.find(r => r.pet.id === Number(id) && OPEN_STATUSES.includes(r.status)) || null)).catch(() => {});
    }
  }, [id, user, again]);

  async function toggleFavorite() {
    if (savingFav.current) return;
    savingFav.current = true;
    try {
      const d = await api('/favorites/' + id, { method: 'POST' });
      setSaved(d.saved);
      toast.show(d.message);
    } catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
    finally { savingFav.current = false; }
  }

  // the small share button: the phone's own share sheet, or copy the link, or show the Share row
  async function quickShare() {
    const link = window.location.origin + BASE + 'pets/' + pet.id;
    if (navigator.share) { navigator.share({ title: 'Adopt ' + pet.name, text: shareText(pet), url: link }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(link); toast.show('Link copied'); }
    catch { shareRow.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  // no internet or a server problem is not "this pet is gone": say so and offer Retry
  if (error && error.status !== 404) return <div className="container"><LoadError what="this pet" error={error} onRetry={() => setAgain(n => n + 1)} /></div>;
  if (error) return <NotFoundCard title="We couldn't find this pet" text="It may have found a home already, or the link is wrong. Many other pets are waiting for you." />;
  if (!pet) return <Loading />;

  const available = pet.status === 'AVAILABLE';
  const asked = pet.openRequests ?? pet.pendingRequests ?? 0;
  const requested = asked > 0;
  const mine = !!user && pet.postedById != null && pet.postedById === user.id;
  const showAdopt = available && !mine && !myRequest && !isAdmin;
  const goAdopt = () => navigate(user ? '/adopt/' + pet.id : '/login', { state: { from: '/adopt/' + pet.id } });
  const adoptText = user ? 'Adopt ' + pet.name + ' (free)' : 'Log in to adopt ' + pet.name;
  const lister = firstName(pet.postedByName);
  const fromShelter = !pet.postedByName && pet.postedById == null;
  const facts = [
    ['Age', pet.age], ['Gender', pet.gender], ['Size', pet.size], ['Colour', pet.color], ['City', pet.city],
    ['Vaccinated', pet.vaccinated ? 'Yes' : 'No'], ['Neutered', pet.neutered ? 'Yes' : 'No'],
  ].filter(f => f[1]);

  return (
    <div className={'container mt-4 pf-flow' + (showAdopt ? '' : ' pf-toast-room')}>
      <NavLink to="/pets" className="small">&larr; All pets</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-lg-6">
          <div className="pf-box p-0 overflow-hidden position-relative">
            <button type="button" className="pf-zoom" onClick={() => setZoom(true)} aria-label={'See the photo of ' + pet.name + ' full screen'}>
              <PetPhoto image={pet.imageUrl} alt={pet.name} className="pf-photo-detail" eager />
            </button>
            {requested && available &&
              <span className="pf-requested-tag" style={{ fontSize: 13 }}>Already requested by {asked} {asked === 1 ? 'person' : 'people'}</span>}
          </div>
          {/* wide screens: the Share row sits under the photo */}
          <div className="mt-3 d-none d-lg-block"><ShareButtons pet={pet} /></div>
        </div>

        <div className="col-lg-6">
          <div className="d-flex justify-content-between align-items-start gap-2">
            <div style={{ minWidth: 0 }}>
              <h1 className="h2 mb-0">{pet.name} <span className="fs-6 align-middle"><StatusBadge status={pet.status} /></span></h1>
              <p className="text-muted">{[pet.breed, pet.category?.name].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="d-flex gap-2 align-items-center flex-shrink-0">
              {!isAdmin && !mine && <button className={'pf-heart position-static ' + (saved ? 'on' : '')} onClick={user ? toggleFavorite : () => navigate('/login', { state: { from: '/pets/' + pet.id, notice: 'Log in to save pets you like.' } })} aria-label={saved ? 'Remove from favourites' : 'Add to favourites'} title={saved ? 'Remove from favourites' : 'Add to favourites'}><Icon name={saved ? 'heartFill' : 'heart'} /></button>}
              <button type="button" className="pf-icon-btn" onClick={quickShare} aria-label={'Share ' + pet.name} title="Share"><Icon name="share" /></button>
            </div>
          </div>

          <div className="row g-2 mb-3">
            {facts.map(([label, value]) =>
              <div key={label} className="col-4"><div className="pf-fact h-100"><small>{label}</small>{value}</div></div>)}
          </div>

          <h2 className="h6">About {pet.name}</h2>
          <p>{pet.description}</p>
          {pet.healthNotes && <><h2 className="h6">Health</h2><p className="text-muted">{pet.healthNotes}</p></>}

          <ul className="list-unstyled small text-muted mb-3">
            <li>{fromShelter ? 'Listed by the Animal Haven shelter' : 'Listed by ' + (lister || 'the owner') + ', who is looking for a new home for their pet'}{pet.createdAt ? ' · ' + niceDate(pet.createdAt) : ''}</li>
            {available && (fromShelter
              ? <li>Visits are at the Animal Haven shelter{pet.city ? ' in ' + pet.city : ''}.</li>
              : <li>The shelter checks every request first. After approval, {lister || 'the owner'} contacts you to arrange the meet{pet.city ? ' in ' + pet.city : ''}.</li>)}
          </ul>

          {/* phones: Share comes after the story of the pet, not before it */}
          <div className="d-lg-none mb-3" ref={shareRow}><ShareButtons pet={pet} /></div>

          {mine &&
            <div className="border rounded-3 p-3 mb-3" style={{ background: '#eaf2ff' }}>
              <h2 className="h6 mb-1">This is your listing</h2>
              <p className="small mb-2">
                Status: <StatusBadge status={pet.status} />
                {available && <> · {asked} {asked === 1 ? 'person has' : 'people have'} asked for {pet.name}</>}
                {pet.status === 'REVIEW' && <> · Our team is checking it. It shows to everyone once approved.</>}
              </p>
              {pet.status === 'REJECTED' && pet.reviewNote && <p className="small mb-2"><b>Reason:</b> {pet.reviewNote}</p>}
              {!['ADOPTED', 'WITHDRAWN'].includes(pet.status) &&
                <div className="d-flex flex-wrap gap-2 align-items-center">
                  {asked > 0
                    ? <span className="small text-muted">{editBlockedText(asked)}</span>
                    : <NavLink to={'/rehome?edit=' + pet.id} className="btn btn-outline-primary btn-sm">Edit listing</NavLink>}
                  <NavLink to={'/my-pets?remove=' + pet.id} className="btn btn-outline-danger btn-sm">Remove listing</NavLink>
                </div>}
              {!['ADOPTED', 'WITHDRAWN'].includes(pet.status) && <WhoAsked petId={pet.id} petName={pet.name} count={asked} />}
              {pet.status === 'ADOPTED' && <AdopterCard petId={pet.id} petName={pet.name} />}
            </div>}

          {pet.status === 'ADOPTED' &&
            <div className="alert alert-primary">🏡 {pet.name} was adopted{pet.adoptedByName ? <> by <b>{firstName(pet.adoptedByName)}</b></> : ''}{pet.adoptedByCity ? ' from ' + pet.adoptedByCity : ''}{pet.adoptedDate ? ' on ' + niceDate(pet.adoptedDate) : ''}.</div>}

          {available && <div className="alert alert-warning small mb-3"><b>Adoption here is always free.</b> Never pay anyone for a pet, "token money", transport or a booking. If someone asks for money, do not pay and <NavLink to="/contact">tell us</NavLink>.</div>}

          {available && !mine && <>
            {requested && !myRequest &&
              <div className="alert alert-warning small py-2">
                Someone already requested {pet.name}. You can still send your request: the shelter picks the best home.
              </div>}
            {myRequest && <div className="alert alert-success">You requested {pet.name} on {niceDate(myRequest.requestDate)}. <NavLink to={'/my-requests/' + myRequest.id}>See your request</NavLink></div>}
            {!myRequest && isAdmin && <NavLink to={'/admin/pets/' + pet.id + '/edit'} className="btn btn-outline-primary">Edit this pet</NavLink>}
            {showAdopt && <button className="btn btn-warning btn-lg fw-semibold w-100 d-none d-md-block" onClick={goAdopt}>{adoptText}</button>}
            <p className="small text-muted mt-2 mb-0">Free adoption · {fromShelter ? 'The shelter calls you after approval' : (lister || 'The owner') + ' contacts you after the shelter approves'}</p>
          </>}
        </div>
      </div>

      {zoom && <Lightbox src={imageUrl(pet.imageUrl)} alt={pet.name} onClose={() => setZoom(false)} />}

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
