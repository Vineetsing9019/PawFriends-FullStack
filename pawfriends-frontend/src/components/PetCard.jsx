import { NavLink } from 'react-router-dom'
import { imageUrl } from '../api'
import StatusBadge from './StatusBadge'

// One pet card in a grid
export default function PetCard({ pet, saved, onToggleFavorite }) {
  const requested = pet.pendingRequests > 0 && pet.status === 'AVAILABLE';

  return (
    <div className="col-12 col-sm-6 col-lg-4 col-xl-3 mb-4">
      <div className="card h-100 pf-card">
        <div className="position-relative">
          <img src={imageUrl(pet.imageUrl)} className="card-img-top pf-card-img" alt={pet.name} />
          {requested &&
            <span className="pf-requested-tag">Already requested by {pet.pendingRequests}</span>
          }
          {onToggleFavorite &&
            <button className={'pf-heart ' + (saved ? 'on' : '')} title={saved ? 'Remove from favourites' : 'Add to favourites'} aria-label={saved ? 'Remove from favourites' : 'Add to favourites'}
              onClick={() => onToggleFavorite(pet)}>{saved ? '♥' : '♡'}</button>
          }
        </div>
        <div className="card-body d-flex flex-column">
          <div className="d-flex justify-content-between align-items-start mb-1">
            <h5 className="card-title mb-0">{pet.name}</h5>
            <StatusBadge status={pet.status} />
          </div>
          <p className="text-muted small mb-1">{[pet.breed, pet.category?.name].filter(Boolean).join(" · ")}</p>
          <p className="small mb-2">{pet.gender} · {pet.age} · 📍 {pet.city}</p>
          <p className="pf-tag mb-2">FREE ADOPTION</p>
          <NavLink to={'/pets/' + pet.id}
            className={'btn mt-auto ' + (pet.status === 'AVAILABLE' ? 'btn-warning fw-semibold' : 'btn-outline-primary')}>
            {pet.status === 'AVAILABLE' ? 'Adopt me' : 'View details'}
          </NavLink>
        </div>
      </div>
    </div>
  )
}
