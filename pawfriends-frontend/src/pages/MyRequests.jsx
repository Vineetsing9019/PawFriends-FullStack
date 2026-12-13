import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../api'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function MyRequests() {
  const [list, setList] = useState(null);
  useEffect(() => { api('/requests/my').then(setList).catch(() => setList([])); }, []);
  if (!list) return <Loading />;

  return (
    <div className="container">
      <PageTitle title="My adoption requests" text="Follow what the shelter decided." />
      {list.length === 0 ? <Empty title="You have not requested any pet yet" linkTo="/pets" linkText="Find a pet" /> :
        <div className="pf-box p-0">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>Pet</th><th className="d-none d-md-table-cell">Requested on</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.map(r =>
                <tr key={r.id}>
                  <td><div className="d-flex align-items-center gap-2"><img src={imageUrl(r.pet.imageUrl)} className="pf-thumb" style={{ width: 48, height: 48 }} alt="" /><div><b>{r.pet.name}</b><br /><small className="text-muted">{r.pet.breed}</small></div></div></td>
                  <td className="d-none d-md-table-cell">{niceDate(r.requestDate)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-end"><NavLink to={'/my-requests/' + r.id} className="btn btn-outline-primary btn-sm">Open</NavLink></td>
                </tr>)}
            </tbody>
          </table>
        </div>}
    </div>
  )
}
