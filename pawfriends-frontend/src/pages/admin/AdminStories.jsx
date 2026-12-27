import { useState } from 'react'
import { api, thumbUrl, niceDate } from '../../api'
import { usePageTitle } from '../../components/PageTitle'
import { useToast } from '../../toast'
import { ListSkeleton } from '../../components/core/CardSkeleton'
import { usePaged } from '../../components/core/usePaged'
import Pager from '../../components/Pager'
import ConfirmModal from '../../components/ConfirmModal'
import Empty, { LoadError } from '../../components/Empty'

export default function AdminStories() {
  const paged = usePaged('/stories', { size: 20 });
  const list = paged.items;
  const toast = useToast();
  usePageTitle('Admin · Stories');
  const load = paged.reload;
  const [ask, setAsk] = useState(null);   // the row waiting for "Yes, delete"
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (busy) return;
    setBusy(true);
    try { await api('/admin/stories/' + ask.id, { method: 'DELETE' }); toast.show('Deleted'); load(); }
    catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
    finally { setBusy(false); setAsk(null); }
  }

  return (
    <>
      <h1 className="h3 mb-3">Stories{paged.loading ? '' : ' (' + paged.total + ')'}</h1>
      {paged.loading ? <ListSkeleton count={4} text="Loading stories" />
        : paged.error && list.length === 0 ? <LoadError what="the stories" error={paged.error} onRetry={paged.reload} />
        : list.length === 0 ? <Empty icon="💬" title="No stories yet" text="Stories written by adopters show here." /> :
        list.map(s =>
          <div key={s.id} className="pf-box d-flex flex-wrap flex-sm-nowrap gap-3 mb-3">
            <img src={thumbUrl(s.pet.imageUrl)} className="pf-thumb" width="72" height="72" loading="lazy" alt="" />
            <div className="flex-grow-1" style={{ minWidth: 0, flexBasis: 180 }}><p className="mb-1">“{s.text}”</p><small className="text-muted">{s.userName} about {s.pet.name} · {niceDate(s.createdAt)}</small></div>
            <button className="btn btn-outline-danger btn-sm align-self-start" onClick={() => setAsk(s)}>Delete</button>
          </div>)}
      <Pager list={paged} table />
      <ConfirmModal show={!!ask} title="Delete this story?" text="This cannot be undone." confirmText={busy ? 'Deleting...' : 'Delete'} busy={busy} danger onConfirm={remove} onCancel={() => !busy && setAsk(null)} />
    </>
  )
}
