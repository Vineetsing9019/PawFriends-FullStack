import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../toast'
import PageTitle from '../components/PageTitle'
import Empty from '../components/Empty'
import Loading from '../components/Loading'
import { useBusy } from '../components/core/useBusy'

// Only for pets the user adopted
export default function WriteStory() {
  const [adopted, setAdopted] = useState(null);   // null = still loading
  const [loadError, setLoadError] = useState('');
  const [busy, run] = useBusy();
  const [petId, setPetId] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api('/requests/my'), api('/stories', { fresh: true })]).then(([list, stories]) => {
      // only pets that do not have a story yet
      const done = new Set(stories.map(s => s.pet?.id));
      const mine = list.filter(r => r.status === 'APPROVED' && !done.has(r.pet.id)).map(r => r.pet);
      setAdopted(mine);
      if (mine[0]) setPetId(mine[0].id);
    }).catch(e => { setAdopted([]); if (!e.expired) setLoadError(e.message); });
  }, []);

  function save(e) {
    e.preventDefault();
    setError('');
    if (!petId) { setError('Please choose your pet'); return; }
    const t = text.trim();
    if (t.length < 20) { setError('Please write at least 20 characters'); return; }
    if (t.length > 1000) { setError('Please keep it under 1000 characters'); return; }
    // one story per tap: a second tap while the first is being saved is ignored
    run(async () => {
      try {
        await api('/stories', { method: 'POST', body: { petId: Number(petId), text: t } });
        toast.show('Thank you for sharing your story!');
        navigate('/stories', { replace: true });
      } catch (err) { if (!err.expired) setError(err.message); }
    });
  }

  return (
    <div className="container">
      <PageTitle title="Write your happy story" text="Tell others how adoption changed your life." />
      {adopted === null ? <Loading />
        : loadError ? <Empty icon="📡" title="Could not load your pets" text={loadError} />
        : adopted.length === 0 ? <Empty title="No pet is waiting for a story" text="You can write one story for each pet you adopt." linkTo="/pets" linkText="Find a pet" /> :
        <form onSubmit={save} className="pf-box" style={{ maxWidth: 640 }}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="mb-3"><label className="form-label" htmlFor="f-story-pet">Which pet?</label>
            <select id="f-story-pet" className="form-select" value={petId} onChange={e => setPetId(e.target.value)}>{adopted.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="mb-3"><label className="form-label" htmlFor="f-story-text">Your story</label>
            <textarea id="f-story-text" className="form-control" rows={6} value={text} onChange={e => setText(e.target.value)} minLength={20} maxLength={1000} required placeholder="How did your pet settle in? What do you love about them?" /></div>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Publish story'}</button>
        </form>}
    </div>
  )
}
