import { NavLink } from 'react-router-dom'
import PetPhoto from './PetPhoto'
import StatusBadge from './StatusBadge'
import Icon from './Icon'

// One pet card in a grid: photo, name, city and age. The whole card opens the pet (2 per row on phones).
// eager = one of the first cards on the page: its photo is not lazy, so it shows sooner
export default function PetCard({ pet, saved, onToggleFavorite, eager = false }) {
  const requested = pet.pendingRequests > 0 && pet.status === 'AVAILABLE';
  const line = [pet.city, pet.age].filter(Boolean).join(' · ');

  return (
    <div className="col-6 col-md-4 col-lg-3">
      <div className="card h-100 pf-card position-relative">
        <NavLink to={'/pets/' + pet.id} className="pf-card-link" aria-label={pet.name + (line ? ', ' + line : '')}>
          <div className="position-relative">
            <PetPhoto image={pet.imageUrl} alt="" className="pf-photo-card" eager={eager} />
            {requested && <span className="pf-requested-tag">{pet.pendingRequests} request{pet.pendingRequests > 1 ? 's' : ''}</span>}
          </div>
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-start gap-1">
              <h3 className="pf-card-name text-truncate">{pet.name}</h3>
              {pet.status !== 'AVAILABLE' && <StatusBadge status={pet.status} />}
            </div>
            {line && <p className="small text-muted mb-0 d-flex align-items-center gap-1 text-truncate"><Icon name="geo" /> {line}</p>}
            {pet.breed && <p className="small text-muted mb-0 text-truncate d-none d-sm-block">{pet.breed}</p>}
          </div>
        </NavLink>
        {onToggleFavorite &&
          <button type="button" className={'pf-heart ' + (saved ? 'on' : '')} title={saved ? 'Remove from favourites' : 'Add to favourites'}
            aria-label={(saved ? 'Remove ' : 'Save ') + pet.name + (saved ? ' from favourites' : ' to favourites')} aria-pressed={!!saved}
            onClick={() => onToggleFavorite(pet)}><Icon name={saved ? 'heartFill' : 'heart'} /></button>
        }
      </div>
    </div>
  )
}
