import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import Loading from '../components/Loading'
import Empty from '../components/Empty'
import { usePageTitle } from '../components/PageTitle'

const PAGE = 12;   // pets shown at first; "Load more" adds 12 more

// The filters live in the link (?q=&category=&city=&gender=&sort=&all=1), so Back from a pet keeps them
export default function Pets() {
  const [params, setParams] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [allPets, setAllPets] = useState(null);
  const [categories, setCategories] = useState([]);
  const [favIds, setFavIds] = useState([]);
  usePageTitle('Adopt a pet');

  // the search box keeps its own text (so fast typing never loses a letter) and writes it to the link too
  const [text, setText] = useState(params.get('q') || '');
  const written = useRef(text);
  const urlText = params.get('q') || '';
  useEffect(() => { if (urlText !== written.current) { written.current = urlText; setText(urlText); } }, [urlText]);   // Clear filters
  function type(value) { setText(value); written.current = value; set('q', value); }
  const category = params.get('category') || '';
  const city = params.get('city') || '';
  const gender = params.get('gender') || '';
  const sort = params.get('sort') || 'new';
  const onlyAvailable = params.get('all') !== '1';
  const count = Math.max(PAGE, Number(params.get('n')) || PAGE);

  useEffect(() => {
    api('/pets').then(setAllPets).catch(e => toast.show(e.message, 'danger'));
    api('/categories').then(setCategories).catch(() => {});
    if (user && !isAdmin) api('/favorites/ids').then(setFavIds).catch(() => {});
  }, []);

  // change one filter (empty = remove it from the link) and start the list from the top again
  function set(name, value) {
    const next = new URLSearchParams(params);
    if (value === '' || value === null) next.delete(name); else next.set(name, value);
    next.delete('n');
    setParams(next, { replace: true });
  }

  async function toggleFavorite(pet) {
    if (!user) {   // guests see the heart too: it takes them to log in and back
      navigate('/login', { state: { from: '/pets/' + pet.id, notice: 'Log in to save pets you like.' } });
      return;
    }
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      setFavIds(d.saved ? [...favIds, pet.id] : favIds.filter(id => id !== pet.id));
      toast.show(d.message);
    } catch (e) { toast.show(e.message, 'danger'); }
  }

  if (!allPets) return <Loading />;

  const cities = [...new Set(allPets.map(p => p.city).filter(Boolean))].sort();
  const t = text.trim().toLowerCase();
  let shown = allPets.filter(p =>
    (!t || [p.name, p.breed, p.city].some(v => (v || '').toLowerCase().includes(t))) &&
    (category === '' || p.category?.name === category) &&
    (city === '' || p.city === city) &&
    (gender === '' || p.gender === gender) &&
    (!onlyAvailable || p.status === 'AVAILABLE')
  );
  if (sort === 'name') shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'old') shown = [...shown].sort((a, b) => a.id - b.id);

  const filtered = t || category || city || gender || sort !== 'new' || !onlyAvailable;
  function clear() { setParams(new URLSearchParams(), { replace: true }); }
  function more() {
    const next = new URLSearchParams(params);
    next.set('n', count + PAGE);
    setParams(next, { replace: true });
  }

  return (
    <div className="container mt-4">
      <h1 className="h2 text-center mb-4">Pets looking for a home</h1>

      <div className="pf-filters row g-2 mb-3" role="search">
        <div className="col-12 col-md-4">
          <input type="search" className="form-control" placeholder="Search name, breed or city" aria-label="Search by name, breed or city"
            value={text} onChange={e => type(e.target.value)} />
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" aria-label="Animal type" value={category} onChange={e => set('category', e.target.value)}>
            <option value="">All types</option>
            {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" aria-label="City" value={city} onChange={e => set('city', e.target.value)}>
            <option value="">All cities</option>
            {cities.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" aria-label="Gender" value={gender} onChange={e => set('gender', e.target.value)}>
            <option value="">Any gender</option>
            <option>Male</option>
            <option>Female</option>
          </select>
        </div>
        <div className="col-6 col-md-2">
          <select className="form-select" aria-label="Sort by" value={sort} onChange={e => set('sort', e.target.value === 'new' ? '' : e.target.value)}>
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="name">Name A-Z</option>
          </select>
        </div>
      </div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div className="form-check">
          <input className="form-check-input" type="checkbox" id="av" checked={onlyAvailable} onChange={e => set('all', e.target.checked ? '' : '1')} />
          <label className="form-check-label small" htmlFor="av">Show only pets available now</label>
        </div>
        <div className="small text-muted" aria-live="polite">
          {shown.length} pet{shown.length === 1 ? '' : 's'} found
          {filtered && <> · <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={clear}>Clear filters</button></>}
        </div>
      </div>

      {shown.length === 0
        ? <div className="text-center py-5">
          <Empty title="No pets match" text="Try another word or fewer filters." />
          <button type="button" className="btn btn-outline-primary" onClick={clear}>Clear filters</button>
        </div>
        : <>
          <div className="row g-3">
            {shown.slice(0, count).map(p => <PetCard key={p.id} pet={p} saved={favIds.includes(p.id)} onToggleFavorite={isAdmin ? null : toggleFavorite} />)}
          </div>
          {shown.length > count &&
            <div className="text-center mt-4">
              <button type="button" className="btn btn-outline-primary px-4" onClick={more}>Load more ({shown.length - count} more)</button>
            </div>}
        </>}
    </div>
  )
}
