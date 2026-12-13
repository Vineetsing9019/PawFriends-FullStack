import { NavLink } from 'react-router-dom'

// Shown when a list has nothing in it
export default function Empty({ icon = '🐾', title, text, linkTo, linkText }) {
  return (
    <div className="text-center text-muted py-5">
      <div style={{ fontSize: 48 }}>{icon}</div>
      <h5 className="mt-2">{title}</h5>
      {text && <p>{text}</p>}
      {linkTo && <NavLink to={linkTo} className="btn btn-primary btn-sm">{linkText}</NavLink>}
    </div>
  )
}
