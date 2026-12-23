import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { useToast } from '../../toast'
import PetForm from '../../components/PetForm'
import Loading from '../../components/Loading'
import { usePageTitle } from '../../components/PageTitle'
import { freshApi } from '../../components/flow/flow'

// Add a new pet (no id) or edit one (with id)
export default function AdminPetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');
  usePageTitle(id ? 'Admin · Edit pet' : 'Admin · Add a pet');

  // the edit form always starts from the server's copy, never from a saved copy in the browser
  useEffect(() => {
    setPet(null); setError('');
    if (id) freshApi('/pets/' + id).then(setPet).catch(e => setError(e.message || 'Pet not found'));
  }, [id]);

  async function save(form) {
    if (id) {
      await api('/admin/pets/' + id, { method: 'PUT', body: form });
      toast.show(form.name + ' updated');
    } else {
      await api('/admin/pets', { method: 'POST', body: form });
      toast.show(form.name + ' added');
    }
    navigate('/admin/pets');
  }

  if (id && error) return (
    <div className="pf-box text-center mt-3 pf-flow">
      <div style={{ fontSize: 40 }}>🐾</div>
      <h1 className="h5 mt-2">Pet not found</h1>
      <p className="text-muted">There is no pet #{id}. It may have been deleted. ({error})</p>
      <NavLink to="/admin/pets" className="btn btn-primary btn-sm">All pets</NavLink>
    </div>
  );
  if (id && !pet) return <Loading />;
  return (
    <div className="pf-toast-room">
      <h1 className="h3 mb-3 pf-flow">{id ? 'Edit ' + pet.name : 'Add a pet'}</h1>
      <PetForm key={id || 'new'} pet={pet} onSave={save} saveText={id ? 'Save changes' : 'Add pet'} showStatus={!!id} />
    </div>
  )
}
