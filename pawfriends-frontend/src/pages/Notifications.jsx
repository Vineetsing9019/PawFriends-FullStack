import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, niceDateTime } from '../api'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function Notifications() {
  const [list, setList] = useState(null);
  useEffect(() => {
    api('/notifications').then(l => { setList(l); api('/notifications/seen', { method: 'PUT' }).catch(() => {}); }).catch(() => setList([]));
  }, []);
  if (!list) return <Loading />;
  return (
    <div className="container">
      <PageTitle title="Notifications" text="New ones are marked NEW. Opening this page marks them as read." />
      {list.length === 0 ? <Empty icon="🔔" title="Nothing yet" /> :
        <div className="pf-box p-0">
          <ul className="list-group list-group-flush">
            {list.map(n =>
              <li key={n.id} className={'list-group-item d-flex justify-content-between align-items-center gap-2 ' + (n.seen ? '' : 'fw-semibold')}>
                <div>{!n.seen && <span className="badge text-bg-primary me-2">NEW</span>}{n.message}<small className="text-muted d-block fw-normal">{niceDateTime(n.createdAt)}</small></div>
                {n.link && <NavLink to={n.link} className="btn btn-outline-primary btn-sm">Open</NavLink>}
              </li>)}
          </ul>
        </div>}
    </div>
  )
}
