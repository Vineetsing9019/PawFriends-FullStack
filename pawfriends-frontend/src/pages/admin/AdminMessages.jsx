import { useEffect, useState } from 'react'
import { api, niceDateTime } from '../../api'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import Empty from '../../components/Empty'
import { usePageTitle } from '../../components/PageTitle'

export default function AdminMessages() {
  const [list, setList] = useState(null);
  const toast = useToast();
  usePageTitle('Admin · Messages');
  function load() { api('/admin/messages').then(setList).catch(() => setList([])); }
  useEffect(load, []);

  async function seen(m) { await api('/admin/messages/' + m.id + '/seen', { method: 'PUT' }); load(); }
  async function remove(m) { await api('/admin/messages/' + m.id, { method: 'DELETE' }); toast.show('Deleted'); load(); }

  if (!list) return <Loading />;
  return (
    <>
      <h1 className="h3 mb-3">Contact messages ({list.filter(m => !m.seen).length} unread)</h1>
      {list.length === 0 ? <Empty title="No messages" /> :
        list.map(m =>
          <div key={m.id} className={'pf-box mb-3 ' + (m.seen ? '' : 'border border-primary')}>
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div className="text-break"><b>{m.subject}</b> {!m.seen && <span className="badge text-bg-primary">New</span>}<br /><small className="text-muted">{m.name} · <a href={'mailto:' + m.email + '?subject=Re: ' + m.subject}>{m.email}</a> · {niceDateTime(m.createdAt)}</small></div>
              <div className="d-flex flex-wrap gap-2">
                <a className="btn btn-outline-primary btn-sm" href={'mailto:' + m.email + '?subject=Re: ' + m.subject}>Reply</a>
                {!m.seen && <button className="btn btn-outline-secondary btn-sm" onClick={() => seen(m)}>Mark read</button>}
                <button className="btn btn-outline-danger btn-sm" onClick={() => remove(m)}>Delete</button>
              </div>
            </div>
            <p className="mt-2 mb-0 text-break">{m.message}</p>
          </div>)}
    </>
  )
}
