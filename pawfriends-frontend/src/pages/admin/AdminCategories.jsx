import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useToast } from '../../toast'
import ConfirmModal from '../../components/ConfirmModal'
import { usePageTitle } from '../../components/PageTitle'

export default function AdminCategories() {
  const [list, setList] = useState([]);
  const [stats, setStats] = useState({});
  const [form, setForm] = useState({ name: '', icon: '', description: '' });
  const [editId, setEditId] = useState(null);
  const [ask, setAsk] = useState(null);     // the category waiting for "Yes, delete"
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  usePageTitle('Admin · Categories');

  // the server's own answer, never a saved copy: a name that was just changed must show at once
  function load() {
    api('/categories', { fresh: true }).then(setList).catch(e => { if (!e.expired) toast.show(e.message, 'danger'); });
    api('/stats', { fresh: true }).then(setStats).catch(() => {});
  }
  useEffect(load, []);

  async function save(e) {
    e.preventDefault();
    if (!/^[A-Za-z][A-Za-z ]{1,19}$/.test(form.name.trim())) { toast.show('Category name: only letters, 2 to 20', 'danger'); return; }
    if (busy) return;
    setBusy(true);
    try {
      await api(editId ? '/admin/categories/' + editId : '/admin/categories', { method: editId ? 'PUT' : 'POST', body: form });
      toast.show(editId ? 'Category updated' : 'Category added');
      setForm({ name: '', icon: '', description: '' });
      setEditId(null);
      load();
    } catch (err) { if (!err.expired) toast.show(err.message, 'danger'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (busy) return;
    const c = ask;
    setBusy(true);
    try {
      await api('/admin/categories/' + c.id, { method: 'DELETE' });
      toast.show('Category deleted');
      if (editId === c.id) { setEditId(null); setForm({ name: '', icon: '', description: '' }); }
      load();
    } catch (err) { if (!err.expired) toast.show(err.message, 'danger'); }   // e.g. "still has 13 pets"
    finally { setBusy(false); setAsk(null); }
  }

  return (
    <>
      <h1 className="h3 mb-3">Categories</h1>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="pf-box p-0">
            <table className="table table-hover mb-0 align-middle pf-table-cards">
              <thead><tr><th>Type</th><th>Description</th><th className="text-nowrap text-center">Pets</th><th></th></tr></thead>
              <tbody>{list.map(c =>
                <tr key={c.id}><td className="text-nowrap"><span className="fs-4 me-2">{c.icon}</span><b>{c.name}</b></td><td className="small">{c.description}</td><td data-label="Pets" className="text-center">{stats.perCategory?.[c.name] ?? 0}</td>
                  <td className="text-end pf-actions" style={{ whiteSpace: 'nowrap' }}>
                    <div className="d-inline-flex gap-2 justify-content-end">
                      <button className="btn btn-outline-primary btn-sm" onClick={() => { setEditId(c.id); setForm({ name: c.name, icon: c.icon || '', description: c.description || '' }); }}>Edit</button>
                      <button className="btn btn-outline-danger btn-sm" onClick={() => setAsk(c)}>Delete</button>
                    </div>
                  </td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-lg-4">
          <form onSubmit={save} className="pf-box">
            <h2 className="h5">{editId ? 'Edit category' : 'Add category'}</h2>
            <div className="mb-2"><label className="form-label" htmlFor="cat-name">Name</label><input id="cat-name" className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={20} required /></div>
            <div className="mb-2"><label className="form-label" htmlFor="cat-icon">Icon (emoji)</label><input id="cat-icon" className="form-control" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="🐹" maxLength={8} /></div>
            <div className="mb-3"><label className="form-label" htmlFor="cat-desc">Description</label><input id="cat-desc" className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={100} /></div>
            <button className="btn btn-primary me-2" disabled={busy}>{editId ? 'Save' : 'Add'}</button>
            {editId && <button type="button" className="btn btn-outline-secondary" onClick={() => { setEditId(null); setForm({ name: '', icon: '', description: '' }); }}>Cancel</button>}
          </form>
        </div>
      </div>
      <ConfirmModal show={!!ask} title={'Delete the “' + (ask?.name || '') + '” category?'} text="This cannot be undone. A category that still has pets is kept."
        confirmText={busy ? 'Deleting...' : 'Delete'} busy={busy} danger onConfirm={remove} onCancel={() => !busy && setAsk(null)} />
    </>
  )
}
