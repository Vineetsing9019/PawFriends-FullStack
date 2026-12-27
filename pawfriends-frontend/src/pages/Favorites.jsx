import { useRef } from 'react'
import { api } from '../api'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import PageTitle from '../components/PageTitle'
import CardSkeleton from '../components/core/CardSkeleton'
import { usePaged } from '../components/core/usePaged'
import Empty, { LoadError } from '../components/Empty'
import Pager from '../components/Pager'

// Pets saved with the heart, 12 at a time
export default function Favorites() {
  const list = usePaged('/favorites', { size: 12 });
  const toast = useToast();
  const pending = useRef(new Set());   // hearts that are being removed right now

  async function remove(pet) {
    if (pending.current.has(pet.id)) return;   // a second tap would save the pet again
    pending.current.add(pet.id);
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      toast.show(d.message);
      if (!d.saved) {
        list.remove(f => f.pet.id === pet.id);
        if (list.hasMore) list.reload();   // the next pet moves up into the free place
      }
    } catch (e) {
      if (!e.expired) toast.show(e.message, 'danger');
    } finally {
      pending.current.delete(pet.id);
    }
  }

  return (
    <div className="container pf-toast-room">
      <PageTitle title="My favourites" text="Pets you saved with the heart." />
      {list.loading ? <CardSkeleton count={4} />
        : list.error && list.items.length === 0 ? <LoadError what="your favourites" error={list.error} onRetry={list.reload} />
        : list.items.length === 0 ? <Empty icon="♡" title="No favourites yet" text="Tap the heart on a pet to save it here." linkTo="/pets" linkText="Browse pets" />
        : <>
          <div className="row g-3">{list.items.map(f => <PetCard key={f.id} pet={f.pet} saved onToggleFavorite={remove} />)}</div>
          <Pager list={list} />
        </>}
    </div>
  )
}
