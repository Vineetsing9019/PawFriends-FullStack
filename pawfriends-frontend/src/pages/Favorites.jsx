import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import PageTitle from '../components/PageTitle'
import CardSkeleton from '../components/core/CardSkeleton'
import Empty from '../components/Empty'

export default function Favorites() {
  const [list, setList] = useState(null);
  const toast = useToast();
  const pending = useRef(new Set());   // hearts that are being removed right now
  useEffect(() => { api('/favorites').then(setList).catch(e => { setList([]); if (!e.expired) toast.show(e.message, 'danger'); }); }, []);

  async function remove(pet) {
    if (pending.current.has(pet.id)) return;   // a second tap would save the pet again
    pending.current.add(pet.id);
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      toast.show(d.message);
      if (!d.saved) setList(now => now.filter(f => f.pet.id !== pet.id));
    } catch (e) {
      if (!e.expired) toast.show(e.message, 'danger');
    } finally {
      pending.current.delete(pet.id);
    }
  }

  if (!list) return (
    <div className="container">
      <PageTitle title="My favourites" text="Pets you saved with the heart." />
      <CardSkeleton count={4} />
    </div>
  );
  return (
    <div className="container">
      <PageTitle title="My favourites" text="Pets you saved with the heart." />
      {list.length === 0 ? <Empty icon="♡" title="No favourites yet" text="Tap the heart on a pet to save it here." linkTo="/pets" linkText="Browse pets" /> :
        <div className="row g-3">{list.map(f => <PetCard key={f.id} pet={f.pet} saved onToggleFavorite={remove} />)}</div>}
    </div>
  )
}
