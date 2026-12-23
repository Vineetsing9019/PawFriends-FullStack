import { useEffect, useState } from 'react'
import { api } from '../api'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function Favorites() {
  const [list, setList] = useState(null);
  const toast = useToast();
  useEffect(() => { api('/favorites').then(setList).catch(() => setList([])); }, []);

  async function remove(pet) {
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      toast.show(d.message);
      setList(list.filter(f => f.pet.id !== pet.id));
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!list) return <Loading />;
  return (
    <div className="container">
      <PageTitle title="My favourites" text="Pets you saved with the heart." />
      {list.length === 0 ? <Empty icon="♡" title="No favourites yet" text="Tap the heart on a pet to save it here." linkTo="/pets" linkText="Browse pets" /> :
        <div className="row g-3">{list.map(f => <PetCard key={f.id} pet={f.pet} saved onToggleFavorite={remove} />)}</div>}
    </div>
  )
}
