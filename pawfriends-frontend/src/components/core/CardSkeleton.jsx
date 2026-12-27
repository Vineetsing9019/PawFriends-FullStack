// Grey "pet cards" shown while a list loads. They take the same room as the real cards,
// so the page does not jump when the pets arrive. cols = the same column classes as the real cards.
export default function CardSkeleton({ count = 8, cols = 'col-6 col-md-4 col-lg-3', text = 'Loading pets' }) {
  return (
    <div className="row g-3 placeholder-glow" role="status" aria-label={text}>
      {Array.from({ length: count }, (_, i) =>
        <div key={i} className={cols} aria-hidden="true">
          <div className="card h-100 pf-card pf-card-skeleton">
            <div className="pf-photo pf-photo-card placeholder"></div>
            <div className="card-body">
              <span className="placeholder col-7 rounded"></span>
              <span className="placeholder col-10 placeholder-sm rounded"></span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Grey rows while a list of rows loads (requests, notifications, stories, admin lists): same height as a real row.
// thumb = the rows start with a small photo.
export function ListSkeleton({ count = 5, thumb = true, text = 'Loading' }) {
  return (
    <div className="pf-box p-0 overflow-hidden placeholder-glow" role="status" aria-label={text}>
      {Array.from({ length: count }, (_, i) =>
        <div key={i} className="pf-row pf-row-skeleton" aria-hidden="true">
          {thumb && <span className="placeholder pf-row-thumb"></span>}
          <div className="flex-grow-1">
            <span className="placeholder col-6 rounded"></span>
            <span className="placeholder col-9 placeholder-sm rounded"></span>
          </div>
        </div>
      )}
    </div>
  )
}
