import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useToast } from '../../toast'
import { usePageTitle } from '../../components/PageTitle'

export default function AdminCategories() {
  const [list, setList] = useState([]);
  const [stats, setStats] = useState({});
  const [form, setForm] = useState({ name: '', icon: '', description: '' });
  const [editId, setEditId] = useState(null);
  const toast = useToast();
  usePageTitle('Admin · Categories');

  function load() { api('/categories').then(setList); api('/stats').then(setStats); }
  useEffect(load, []);

  async function save(e) {
    e.preventDefault();
    if (!/^[A-Za-z][A-Za-z ]{1,19}$/.test(form.name.trim())) { toast.show('Category name: only letters, 2 to 20'); return; }
    try {
      await api(editId ? '/admin/categories/' + editId : '/admin/categories', { method: editId ? 'PUT' : 'POST', body: form });
      toast.show(editId ? 'Category updated' : 'Category added');
      setForm({ name: '', icon: '', description: '' });
      setEditId(null);
      load();
    } catch (err) { toast.show(err.message, 'danger'); }
  }

  return (
    <>
      <h1 className="h3 mb-3">Categories</h1>
      <div className="row g-4">
        <div className="col-md-7">
          <div className="pf-box p-0">
            <table className="table table-hover mb-0 align-middle pf-table-cards">
              <thead><tr><th>Type</th><th>Description</th><th>Pets</th><th></th></tr></thead>
              <tbody>{list.map(c =>
                <tr key={c.id}><td><span className="fs-4 me-2">{c.icon}</span><b>{c.name}</b></td><td className="small">{c.description}</td><td data-label="Pets">{stats.perCategory?.[c.name] ?? 0}</td>
                  <td className="text-end pf-actions"><button className="btn btn-outline-primary btn-sm" onClick={() => { setEditId(c.id); setForm({ name: c.name, icon: c.icon || '', description: c.description || '' }); }}>Edit</button></td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-md-5">
          <form onSubmit={save} className="pf-box">
            <h2 className="h5">{editId ? 'Edit category' : 'Add category'}</h2>
            <div className="mb-2"><label className="form-label" htmlFor="cat-name">Name</label><input id="cat-name" className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="mb-2"><label className="form-label" htmlFor="cat-icon">Icon (emoji)</label><input id="cat-icon" className="form-control" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="🐹" /></div>
            <div className="mb-3"><label className="form-label" htmlFor="cat-desc">Description</label><input id="cat-desc" className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            <button className="btn btn-primary me-2">{editId ? 'Save' : 'Add'}</button>
            {editId && <button type="button" className="btn btn-outline-secondary" onClick={() => { setEditId(null); setForm({ name: '', icon: '', description: '' }); }}>Cancel</button>}
          </form>
        </div>
      </div>
    </>
  )
}
