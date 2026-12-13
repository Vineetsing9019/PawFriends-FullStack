import { useEffect, useState } from 'react'
import { api, imageUrl, niceDate } from '../../api'
import { useToast } from '../../toast'
import Loading from '../../components/Loading'
import Empty from '../../components/Empty'

export default function AdminStories() {
  const [list, setList] = useState(null);
  const toast = useToast();
  function load() { api('/stories').then(setList).catch(() => setList([])); }
  useEffect(load, []);
  async function remove(s) { await api('/admin/stories/' + s.id, { method: 'DELETE' }); toast.show('Story deleted'); load(); }

  if (!list) return <Loading />;
  return (
    <>
      <h3 className="mb-3">Stories ({list.length})</h3>
      {list.length === 0 ? <Empty title="No stories yet" /> :
        list.map(s =>
          <div key={s.id} className="pf-box d-flex gap-3 mb-3">
            <img src={imageUrl(s.pet.imageUrl)} className="pf-thumb" alt="" />
            <div className="flex-grow-1"><p className="mb-1">“{s.text}”</p><small className="text-muted">{s.userName} about {s.pet.name} · {niceDate(s.createdAt)}</small></div>
            <button className="btn btn-outline-danger btn-sm align-self-start" onClick={() => remove(s)}>Delete</button>
          </div>)}
    </>
  )
}
