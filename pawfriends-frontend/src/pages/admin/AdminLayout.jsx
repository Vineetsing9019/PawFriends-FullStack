import { NavLink, Outlet } from 'react-router-dom'

// Admin menu: a column on the left on bigger screens, a row of pills that scrolls sideways on phones
export default function AdminLayout() {
  const links = [
    ['/admin', 'Dashboard', true],
    ['/admin/pets', 'Pets'],
    ['/admin/listings', 'Listings to review'],
    ['/admin/requests', 'Adoption requests'],
    ['/admin/users', 'Users'],
    ['/admin/categories', 'Categories'],
    ['/admin/messages', 'Messages'],
    ['/admin/stories', 'Stories'],
  ];
  return (
    <div className="container mt-3 mt-md-4">
      <div className="row g-3 g-md-4">
        <div className="col-md-3">
          <div className="pf-box p-2 pf-side">
            <nav className="nav flex-column pf-admin-nav" aria-label="Admin pages">
              {links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className="nav-link">{label}</NavLink>)}
            </nav>
          </div>
        </div>
        <div className="col-md-9" style={{ minWidth: 0 }}><Outlet /></div>
      </div>
    </div>
  )
}
