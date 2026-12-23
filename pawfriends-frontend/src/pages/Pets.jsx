import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PetCard from '../components/PetCard'
import CardSkeleton from '../components/core/CardSkeleton'
import { useLive } from '../components/core/useLive'
import { searchWords, matchesSearch } from '../components/core/petSearch'
import Empty from '../components/Empty'
import { usePageTitle } from '../components/PageTitle'

const PAGE = 12;   // pets shown at first; "Load more" adds 12 more

// The filters live in the link (?q=&category=&city=&gender=&sort=&all=1), so Back from a pet keeps them
export default function Pets() {
  const [params, setParams] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  // the saved list shows at once and the server's list replaces it when it arrives (useLive)
  const [allPets, petsError] = useLive('/pets');
  const [categoryList] = useLive('/categories');
  const categories = categoryList || [];
  const [favIds, setFavIds] = useState([]);
  const pending = useRef(new Set());   // hearts that are being saved right now
  usePageTitle('Adopt a pet');

  // The search box keeps its own text, so fast typing never loses a letter and the list filters at once.
  // The link (?q=) is written a moment after the last key (or when the box is left), not on every letter.
  const [text, setText] = useState(params.get('q') || '');
  const written = useRef(text);
  const writeTimer = useRef(null);
  const urlText = params.get('q') || '';
  useEffect(() => { if (urlText !== written.current) { written.current = urlText; setText(urlText); } }, [urlText]);   // Clear filters
  function writeText(value) {
    clearTimeout(writeTimer.current);
    writeTimer.current = null;
    set('q', value.trim());
  }
  function type(value) {
    setText(value);
    written.current = value.trim();
    clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(() => writeText(value), 400);
  }
  function leaveSearch() { if (writeTimer.current) writeText(text); }
  useEffect(() => () => clearTimeout(writeTimer.current), []);
  const category = params.get('category') || '';
  const city = params.get('city') || '';
  const gender = params.get('gender') || '';
  const sort = params.get('sort') || 'new';
  const onlyAvailable = params.get('all') !== '1';
  const count = Math.max(PAGE, Number(params.get('n')) || PAGE);

  useEffect(() => {
    if (user && !isAdmin) api('/favorites/ids').then(setFavIds).catch(() => {});
    else setFavIds([]);
  }, [user?.email]);
  useEffect(() => { if (petsError && !allPets) toast.show(petsError.message, 'danger'); }, [petsError]);

  // change one filter (empty = remove it from the link) and start the list from the first 12 again.
  // The page stays where it is (preventScrollReset): the list changes under the filters, it does not jump.
  function set(name, value) {
    setParams(now => {
      const next = new URLSearchParams(now);
      if (value === '' || value === null) next.delete(name); else next.set(name, value);
      next.delete('n');
      return next;
    }, { replace: true, preventScrollReset: true });
  }

  async function toggleFavorite(pet) {
    if (!user) {   // guests see the heart too: it takes them to log in and back
      navigate('/login', { state: { from: '/pets/' + pet.id, notice: 'Log in to save pets you like.' } });
      return;
    }
    if (pending.current.has(pet.id)) return;   // a second tap while the first is being saved does nothing
    pending.current.add(pet.id);
    try {
      const d = await api('/favorites/' + pet.id, { method: 'POST' });
      setFavIds(ids => (d.saved ? [...ids.filter(id => id !== pet.id), pet.id] : ids.filter(id => id !== pet.id)));
      toast.show(d.message);
    } catch (e) {
      if (!e.expired) toast.show(e.message, 'danger');
    } finally {
      pending.current.delete(pet.id);
    }
  }

  const loading = !allPets && !petsError;
  const pets = allPets || [];
  const cities = [...new Set(pets.map(p => p.city).filter(Boolean))].sort();
  const t = text.trim();
  const words = searchWords(t);
  const types = new Set(pets.map(p => (p.category?.name || '').toLowerCase()).filter(Boolean));
  let shown = pets.filter(p =>
    matchesSearch(p, words, types) &&
    (category === '' || p.category?.name === category) &&
    (city === '' || p.city === city) &&
    (gender === '' || p.gender === gender) &&
    (!onlyAvailable || p.status === 'AVAILABLE')
  );
  if (sort === 'name') shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'old') shown = [...shown].sort((a, b) => a.id - b.id);

  const filtered = t || category || city || gender || sort !== 'new' || !onlyAvailable;
  function clear() {
    clearTimeout(writeTimer.current);
    writeTimer.current = null;
    written.current = '';
    setText('');
    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true });
  }
  function more() {
    setParams(now => {
      const next = new URLSearchParams(now);
      next.set('n', count + PAGE);
      return next;
    }, { replace: true, preventScrollReset: true });
  }

  // what the visitor asked for, in words: "puppy" in Pune
  const asked = [t && '“' + t + '”', category, gender, city && 'in ' + city].filter(Boolean).join(' ');

  return (
    <div className="container mt-4">
      <h1 className="h2 text-center mb-4">Pets looking for a home</h1>

      <div className="pf-filters row g-2 mb-3" role="search">
        <div className="col-12 col-md-4">
          <input type="search" className="form-control" placeholder="Search: dog, Pune, Labrador…" aria-label="Search by animal, name, breed or city"
            enterKeyHint="search" autoComplete="off" value={text} onChange={e => type(e.target.value)} onBlur={leaveSearch}
            onKeyDown={e => { if (e.key === 'Enter') { leaveSearch(); e.currentTarget.blur(); } }} />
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
          {loading ? 'Loading pets…' : <>{shown.length} pet{shown.length === 1 ? '' : 's'} found</>}
          {filtered && <> · <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={clear}>Clear filters</button></>}
        </div>
      </div>

      {loading ? <CardSkeleton count={PAGE} />
        : !allPets
        ? <div className="text-center py-5">
          <Empty icon="📡" title="Could not load the pets" text={petsError.message} />
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
        </div>
        : shown.length === 0
        ? <div className="text-center py-5">
          <Empty title={asked ? 'No pets match ' + asked : 'No pets match'}
            text={filtered ? 'Clear the filters to see every pet, or try one simple word like "dog" or your city.' : 'No pets are listed right now. Please come back soon.'} />
          {filtered && <button type="button" className="btn btn-primary" onClick={clear}>Clear filters</button>}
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
