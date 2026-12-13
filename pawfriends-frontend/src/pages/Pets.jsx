import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function Pets() {
  const [params] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [allPets, setAllPets] = useState(null);
  const [categories, setCategories] = useState([]);
  const [favIds, setFavIds] = useState([]);
  const [text, setText] = useState('');
  const [category, setCategory] = useState(params.get('category') || '');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [sort, setSort] = useState('new');

  useEffect(() => {
    api('/pets').then(setAllPets).catch(e => toast.show(e.message, 'danger'));
    api('/categories').then(setCategories).catch(() => {});
    if (user && !isAdmin) api('/favorites/ids').then(setFavIds).catch(() => {});
  }, []);

  useEffect(() => { setCategory(params.get('category') || ''); }, [params]);

  async function toggleFavorite(pet) {
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      setFavIds(d.saved ? [...favIds, pet.id] : favIds.filter(id => id !== pet.id));
      toast.show(d.message);
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!allPets) return <Loading />;

  const cities = [...new Set(allPets.map(p => p.city).filter(Boolean))].sort();
  const t = text.toLowerCase();
  let shown = allPets.filter(p =>
    (p.name.toLowerCase().includes(t) || (p.breed || '').toLowerCase().includes(t)) &&
    (category === '' || p.category?.name === category) &&
    (city === '' || p.city === city) &&
    (gender === '' || p.gender === gender) &&
    (!onlyAvailable || p.status === 'AVAILABLE')
  );
  if (sort === 'name') shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'old') shown = [...shown].sort((a, b) => a.id - b.id);

  function clear() { setText(''); setCategory(''); setCity(''); setGender(''); setOnlyAvailable(true); setSort('new'); }

  return (
    <div className="container mt-4">
      <h2 className="text-center mb-4">Pets looking for a home</h2>

      <div className="pf-filters row g-2 mb-3">
        <div className="col-12 col-md-4">
          <input className="form-control" placeholder="Search by name or breed" value={text} onChange={e => setText(e.target.value)} />
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All types</option>
            {categories.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" value={city} onChange={e => setCity(e.target.value)}>
            <option value="">All cities</option>
            {cities.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" value={gender} onChange={e => setGender(e.target.value)}>
            <option value="">Any gender</option>
            <option>Male</option>
            <option>Female</option>
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="name">Name A-Z</option>
          </select>
        </div>
      </div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div className="form-check">
          <input className="form-check-input" type="checkbox" id="av" checked={onlyAvailable} onChange={e => setOnlyAvailable(e.target.checked)} />
          <label className="form-check-label small" htmlFor="av">Show only pets available now</label>
        </div>
        <div className="small text-muted">{shown.length} pet(s) found · <button className="btn btn-link btn-sm p-0" onClick={clear}>Clear filters</button></div>
      </div>

      <div className="row">
        {shown.length === 0
          ? <Empty title="No pets match your search" text="Try fewer filters." />
          : shown.map(p => <PetCard key={p.id} pet={p} saved={favIds.includes(p.id)} onToggleFavorite={user && !isAdmin ? toggleFavorite : null} />)}
      </div>
    </div>
  )
}
