import { useState } from 'react'
import { api, niceDateTime } from '../../api'
import { useToast } from '../../toast'
import { ListSkeleton } from '../../components/core/CardSkeleton'
import { usePaged } from '../../components/core/usePaged'
import Pager from '../../components/Pager'
import ConfirmModal from '../../components/ConfirmModal'
import Empty, { LoadError } from '../../components/Empty'
import { usePageTitle } from '../../components/PageTitle'

export default function AdminMessages() {
  const paged = usePaged('/admin/messages', { size: 20 });
  const list = paged.items;
  const toast = useToast();
  usePageTitle('Admin · Messages');
  const load = paged.reload;

  async function seen(m) {
    try { await api('/admin/messages/' + m.id + '/seen', { method: 'PUT' }); paged.update(x => (x.id === m.id ? { ...x, seen: true } : x)); }
    catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
  }
  // the subject is typed by a stranger: encode it, so "x&cc=someone@..." or "&body=..." cannot add
  // people or text to the admin's reply
  function replyLink(m) {
    return 'mailto:' + encodeURIComponent(m.email || '').replace(/%40/g, '@') + '?subject=' + encodeURIComponent('Re: ' + (m.subject || ''));
  }
  const [ask, setAsk] = useState(null);   // the row waiting for "Yes, delete"
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (busy) return;
    setBusy(true);
    try { await api('/admin/messages/' + ask.id, { method: 'DELETE' }); toast.show('Deleted'); load(); }
    catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
    finally { setBusy(false); setAsk(null); }
  }

  const unread = list.filter(m => !m.seen).length;
  return (
    <>
      <h1 className="h3 mb-3">Contact messages{paged.loading ? '' : ' (' + paged.total + ')'}</h1>
      {unread > 0 && <p className="text-muted small">{unread} unread</p>}
      {paged.loading ? <ListSkeleton count={4} thumb={false} text="Loading messages" />
        : paged.error && list.length === 0 ? <LoadError what="the messages" error={paged.error} onRetry={paged.reload} />
        : list.length === 0 ? <Empty icon="✉️" title="No messages" text="Messages from the Contact page show here." /> :
        list.map(m =>
          <div key={m.id} className={'pf-box mb-3 ' + (m.seen ? '' : 'border border-primary')}>
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div className="text-break"><b>{m.subject}</b> {!m.seen && <span className="badge text-bg-primary">New</span>}<br /><small className="text-muted">{m.name} · <a href={replyLink(m)}>{m.email}</a> · {niceDateTime(m.createdAt)}</small></div>
              <div className="d-flex flex-wrap gap-2">
                <a className="btn btn-outline-primary btn-sm" href={replyLink(m)}>Reply</a>
                {!m.seen && <button className="btn btn-outline-secondary btn-sm" onClick={() => seen(m)}>Mark read</button>}
                <button className="btn btn-outline-danger btn-sm" onClick={() => setAsk(m)}>Delete</button>
              </div>
            </div>
            <p className="mt-2 mb-0 text-break">{m.message}</p>
          </div>)}
      <Pager list={paged} table />
      <ConfirmModal show={!!ask} title="Delete this message?" text="This cannot be undone." confirmText={busy ? 'Deleting...' : 'Delete'} busy={busy} danger onConfirm={remove} onCancel={() => !busy && setAsk(null)} />
    </>
  )
}
