import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../api'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function MyPets() {
  const [list, setList] = useState(null);
  useEffect(() => { api('/pets/mine').then(setList).catch(() => setList([])); }, []);
  if (!list) return <Loading />;
  return (
    <div className="container">
      <PageTitle title="Pets I listed" text="Pets you put up for rehoming.">
        <NavLink to="/rehome" className="btn btn-primary btn-sm">List another pet</NavLink>
      </PageTitle>
      {list.length === 0 ? <Empty title="You have not listed any pet" linkTo="/rehome" linkText="Rehome a pet" /> :
        <div className="pf-box p-0">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>Pet</th><th>Listed on</th><th>Requests</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.map(p =>
                <tr key={p.id}>
                  <td><div className="d-flex align-items-center gap-2"><img src={imageUrl(p.imageUrl)} className="pf-thumb" style={{ width: 48, height: 48 }} alt="" /><b>{p.name}</b></div></td>
                  <td>{niceDate(p.createdAt)}</td>
                  <td>{p.pendingRequests}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="text-end"><NavLink to={'/pets/' + p.id} className="btn btn-outline-primary btn-sm">View</NavLink></td>
                </tr>)}
            </tbody>
          </table>
        </div>}
    </div>
  )
}
