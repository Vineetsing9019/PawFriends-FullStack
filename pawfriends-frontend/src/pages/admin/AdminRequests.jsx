import { useEffect, useState } from 'react'
import { usePageTitle } from '../../components/PageTitle'
import { NavLink, useSearchParams } from 'react-router-dom'
import { api, imageUrl, niceDate } from '../../api'
import StatusBadge from '../../components/StatusBadge'
import Loading from '../../components/Loading'
import Empty from '../../components/Empty'

export default function AdminRequests() {
  usePageTitle('Admin · Requests');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'PENDING';
  const [list, setList] = useState(null);

  useEffect(() => { setList(null); api('/admin/requests' + (status === 'ALL' ? '' : '?status=' + status)).then(setList).catch(() => setList([])); }, [status]);

  return (
    <>
      <h1 className="h3 mb-3">Adoption requests</h1>
      <ul className="nav nav-pills pf-pills mb-3 flex-nowrap overflow-auto text-nowrap">
        {['PENDING', 'VISIT', 'APPROVED', 'REJECTED', 'CANCELLED', 'ALL'].map(s =>
          <li key={s} className="nav-item"><button className={'nav-link ' + (status === s ? 'active' : '')} onClick={() => setParams({ status: s })}>{s === 'VISIT' ? 'Visit booked' : s[0] + s.slice(1).toLowerCase()}</button></li>)}
      </ul>
      {!list ? <Loading /> : list.length === 0 ? <Empty title="No requests here" /> :
        <div className="pf-box p-0">
          <table className="table table-hover table-sm mb-0">
            <thead><tr><th>Pet</th><th>From</th><th className="d-none d-md-table-cell">Date</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.map(r =>
                <tr key={r.id}>
                  <td><div className="d-flex align-items-center gap-2"><img src={imageUrl(r.pet.imageUrl)} className="pf-thumb" style={{ width: 40, height: 40 }} alt="" /><b>{r.pet.name}</b></div></td>
                  <td>{r.user.name}<small className="text-muted d-block">{r.user.city}</small></td>
                  <td className="d-none d-md-table-cell">{niceDate(r.requestDate)}</td>
                  <td><StatusBadge status={r.status} />{r.status === 'VISIT' && r.visitDate && <small className="text-muted d-block">{niceDate(r.visitDate)}</small>}</td>
                  <td className="text-end"><NavLink to={'/admin/requests/' + r.id} className="btn btn-outline-primary btn-sm">Open</NavLink></td>
                </tr>)}
            </tbody>
          </table>
        </div>}
    </>
  )
}
