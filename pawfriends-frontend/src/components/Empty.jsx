import { NavLink } from 'react-router-dom'

// Shown when a list has nothing in it: an icon, one line, and at most one thing to do.
//   <Empty title="No favourites yet" text="Tap the heart on a pet." linkTo="/pets" linkText="Browse pets" />
// The button is the filled (main) one unless `quiet` is set: use quiet when the page already has a main button.
export default function Empty({ icon = '🐾', title, text, linkTo, linkText, onAction, actionText, quiet = false }) {
  const look = 'btn ' + (quiet ? 'btn-outline-primary' : 'btn-primary');
  return (
    <div className="pf-empty">
      <div className="pf-empty-icon" aria-hidden="true">{icon}</div>
      <h2 className="pf-empty-title">{title}</h2>
      {text && <p className="pf-empty-text">{text}</p>}
      {linkTo && <NavLink to={linkTo} className={look}>{linkText}</NavLink>}
      {onAction && <button type="button" className={look} onClick={onAction}>{actionText}</button>}
    </div>
  )
}

// A list that could not be loaded: says so and offers Retry, never a blank area.
//   <LoadError what="the pets" error={list.error} onRetry={list.reload} />
export function LoadError({ what = 'this page', error, onRetry }) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  return (
    <div role="alert">
      <Empty icon="📡" title={'Could not load ' + what}
        text={offline ? 'You seem to be offline. Check your internet and try again.' : (error?.message || 'Please try again.')}
        onAction={onRetry} actionText="Retry" quiet />
    </div>
  )
}
