import { NavLink, Outlet } from 'react-router-dom'

// Left menu for all admin pages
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
    <div className="container mt-4">
      <div className="row g-4">
        <div className="col-md-3">
          <div className="pf-box p-2 pf-side">
            <nav className="nav flex-column pf-admin-nav">
              {links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className="nav-link">{label}</NavLink>)}
            </nav>
          </div>
        </div>
        <div className="col-md-9"><Outlet /></div>
      </div>
    </div>
  )
}
