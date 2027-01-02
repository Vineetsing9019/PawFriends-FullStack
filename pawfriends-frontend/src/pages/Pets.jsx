import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import UseMyLocation from '../components/UseMyLocation'
import PetCard from '../components/PetCard'
import CardSkeleton from '../components/core/CardSkeleton'
import { useLive } from '../components/core/useLive'
import { usePaged } from '../components/core/usePaged'
import { searchWords, matchesSearch } from '../components/core/petSearch'
import Empty, { LoadError } from '../components/Empty'
import Pager from '../components/Pager'
import PageTitle from '../components/PageTitle'

const PAGE = 12;   // pets shown at first; "Load more" adds 12 more
const SORT = { old: 'oldest', name: 'name' };   // the link's ?sort= -> the server's name ("newest" is its default)

// The filters live in the link (?q=&category=&city=&gender=&sort=&all=1), so Back from a pet keeps them.
// The server does the filtering and sends 12 pets at a time (usePaged). When it cannot (an older server, or it
// is asleep) the whole saved list is filtered here in the browser, as before.
export default function Pets() {
  const [params, setParams] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [categoryList] = useLive('/categories');
  const categories = categoryList || [];
  const [cityList] = useLive('/pets/cities');
  const [favIds, setFavIds] = useState([]);
  const pending = useRef(new Set());   // hearts that are being saved right now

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

  useEffect(() => {
    if (user && !isAdmin) api('/favorites/ids').then(setFavIds).catch(() => {});
    else setFavIds([]);
  }, [user?.email]);

  // change one filter (empty = remove it from the link) and start the list from the first 12 again.
  // The page stays where it is (preventScrollReset): the list changes under the filters, it does not jump.
  function set(name, value) {
    setParams(now => {
      const next = new URLSearchParams(now);
      if (value === '' || value === null) next.delete(name); else next.set(name, value);
      next.delete('n');   // old links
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

  // The server is asked with the words as typed (it knows the same everyday words as petSearch.js: "kutta",
  // "puppy", "dogs"), taken from the link, which is written a moment after typing stops.
  const typeNames = new Map(categories.map(c => [c.name.toLowerCase(), c.name]));
  // what the browser does itself when it holds the whole list: the same search, on every letter typed
  const t = text.trim();
  const words = searchWords(t);
  const types = new Set(typeNames.keys());
  const fits = (p, w) =>
    matchesSearch(p, w, types) &&
    (category === '' || p.category?.name === category) &&
    (city === '' || p.city === city) &&
    (gender === '' || p.gender === gender) &&
    (!onlyAvailable || p.status === 'AVAILABLE');
  const urlWords = searchWords(urlText);
  const byName = (x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' });
  const list = usePaged('/pets', {
    size: PAGE,
    live: true,
    saveFirst: !urlText && !category && !city && !gender && sort === 'new' && onlyAvailable,
    query: { q: urlText.trim(), category, city, gender, sort: SORT[sort], status: onlyAvailable ? '' : 'ALL' },
    filter: p => fits(p, words),
    sort: sort === 'name' ? byName : sort === 'old' ? (x, y) => x.id - y.id : undefined,
    // a server that pages but does not filter or sort yet: checked against what the link asks for
    verify: p => fits(p, urlWords),
    verifySort: sort === 'name' ? byName : sort === 'old' ? (x, y) => x.id - y.id : undefined,
  });
  const shown = list.items;
  const loading = list.loading;
  // the cities come from the server; an older server has no such call, so they are read from the whole list
  const cities = [...new Set([...(cityList || (list.all || []).map(p => p.city)), city].filter(Boolean))].sort();
  // The shelter serves one city today, so a city filter and a "near me" search only confuse: show them
  // only once pets are listed in more than one city.
  const multiCity = cities.length > 1;

  const filtered = t || category || city || gender || sort !== 'new' || !onlyAvailable;
  function clear() {
    clearTimeout(writeTimer.current);
    writeTimer.current = null;
    written.current = '';
    setText('');
    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true });
  }
  // what the visitor asked for, in words: "puppy" in Pune
  // "Pets near me": the city of this phone or laptop. When pets are listed there, the City filter is set to it.
  function nearMe(found) {
    const match = cities.find(c => c.toLowerCase() === found.toLowerCase());
    if (!match) return 'No pets are listed in ' + found + ' yet. Pick a city close to you from the list.';
    set('city', match);
    return 'Showing pets in ' + match + '.';
  }

  const asked = [t && '“' + t + '”', category, gender, city && 'in ' + city].filter(Boolean).join(' ');

  return (
    <div className="container">
      <PageTitle tabTitle="Adopt a pet" title="Pets looking for a home" />

      <div className="pf-filters row g-2 mb-3" role="search">
        <div className="col-12 col-lg-4">
          <input type="search" className="form-control" placeholder="Search: dog, Persian, Labrador…" aria-label="Search by animal, name, breed or city"
            enterKeyHint="search" autoComplete="off" value={text} onChange={e => type(e.target.value)} onBlur={leaveSearch}
            onKeyDown={e => { if (e.key === 'Enter') { leaveSearch(); e.currentTarget.blur(); } }} />
        </div>
        <div className="col-6 col-md">
          <select className="form-select" aria-label="Animal type" value={category} onChange={e => set('category', e.target.value)}>
            <option value="">All types</option>
            {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        {multiCity &&
          <div className="col-6 col-md">
            <select className="form-select" aria-label="City" value={city} onChange={e => set('city', e.target.value)}>
              <option value="">All cities</option>
              {cities.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>}
        <div className="col-6 col-md">
          <select className="form-select" aria-label="Gender" value={gender} onChange={e => set('gender', e.target.value)}>
            <option value="">Any gender</option>
            <option>Male</option>
            <option>Female</option>
          </select>
        </div>
        <div className={(multiCity ? 'col-6' : 'col-12') + ' col-md'}>
          {/* Sort is by when the pet was listed, not its age: say so, so "oldest" is not read as the oldest animal. */}
          <select className="form-select" aria-label="Sort by" value={sort} onChange={e => set('sort', e.target.value === 'new' ? '' : e.target.value)}>
            <option value="new">Recently added</option>
            <option value="old">Added earliest</option>
            <option value="name">Name A-Z</option>
          </select>
        </div>
      </div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div className="form-check">
          <input className="form-check-input" type="checkbox" id="av" checked={onlyAvailable} onChange={e => set('all', e.target.checked ? '' : '1')} />
          <label className="form-check-label small" htmlFor="av">Show only pets available now</label>
        </div>
        {multiCity && <UseMyLocation label="Pets near me" onCity={nearMe} />}
        <div className="small text-muted" aria-live="polite">
          {loading ? 'Loading pets…' : list.error && !shown.length ? '' : <>{list.total} pet{list.total === 1 ? '' : 's'} found</>}
          {filtered && <> · <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={clear}>Clear filters</button></>}
        </div>
      </div>

      {loading ? <CardSkeleton count={PAGE} />
        : list.error && shown.length === 0
        ? <LoadError what="the pets" error={list.error} onRetry={list.reload} />
        : shown.length === 0
        ? <Empty title={asked ? 'No pets match ' + asked : 'No pets match'}
          text={filtered ? 'Clear the filters to see every pet, or try one simple word like "dog" or "Labrador".' : 'No pets are listed right now. Please come back soon.'}
          onAction={filtered ? clear : undefined} actionText="Clear filters" />
        : <>
          <div className={'row g-3 pf-list' + (list.busy ? ' is-busy' : '')} aria-busy={list.busy || undefined}>
            {shown.map((p, i) => <PetCard key={p.id} pet={p} eager={i < 2} saved={favIds.includes(p.id)} onToggleFavorite={isAdmin ? null : toggleFavorite} />)}
          </div>
          <Pager list={list} />
        </>}
    </div>
  )
}
