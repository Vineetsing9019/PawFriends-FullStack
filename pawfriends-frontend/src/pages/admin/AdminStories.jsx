import { useEffect, useState } from 'react'
import { api, thumbUrl, niceDate } from '../../api'
import { usePageTitle } from '../../components/PageTitle'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import ConfirmModal from '../../components/ConfirmModal'
import Empty from '../../components/Empty'

export default function AdminStories() {
  const [list, setList] = useState(null);
  const toast = useToast();
  usePageTitle('Admin · Stories');
  function load() { api('/stories').then(setList).catch(() => setList([])); }
  useEffect(load, []);
  const [ask, setAsk] = useState(null);   // the row waiting for "Yes, delete"
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (busy) return;
    setBusy(true);
    try { await api('/admin/stories/' + ask.id, { method: 'DELETE' }); toast.show('Deleted'); load(); }
    catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
    finally { setBusy(false); setAsk(null); }
  }

  if (!list) return <Loading />;
  return (
    <>
      <h1 className="h3 mb-3">Stories ({list.length})</h1>
      {list.length === 0 ? <Empty title="No stories yet" /> :
        list.map(s =>
          <div key={s.id} className="pf-box d-flex flex-wrap flex-sm-nowrap gap-3 mb-3">
            <img src={thumbUrl(s.pet.imageUrl)} className="pf-thumb" width="72" height="72" loading="lazy" alt="" />
            <div className="flex-grow-1" style={{ minWidth: 0, flexBasis: 180 }}><p className="mb-1">“{s.text}”</p><small className="text-muted">{s.userName} about {s.pet.name} · {niceDate(s.createdAt)}</small></div>
            <button className="btn btn-outline-danger btn-sm align-self-start" onClick={() => setAsk(s)}>Delete</button>
          </div>)}
      <ConfirmModal show={!!ask} title="Delete this story?" text="This cannot be undone." confirmText={busy ? 'Deleting...' : 'Delete'} busy={busy} danger onConfirm={remove} onCancel={() => !busy && setAsk(null)} />
    </>
  )
}
