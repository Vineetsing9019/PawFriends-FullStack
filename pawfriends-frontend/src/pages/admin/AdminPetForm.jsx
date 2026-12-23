import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { useToast } from '../../toast'
import PetForm from '../../components/PetForm'
import Loading from '../../components/Loading'
import { usePageTitle } from '../../components/PageTitle'

// Add a new pet (no id) or edit one (with id)
export default function AdminPetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [pet, setPet] = useState(null);
  usePageTitle(id ? 'Admin · Edit pet' : 'Admin · Add a pet');

  useEffect(() => { if (id) api('/pets/' + id).then(setPet).catch(e => toast.show(e.message, 'danger')); }, [id]);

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

  if (id && !pet) return <Loading />;
  return (
    <>
      <h1 className="h3 mb-3">{id ? 'Edit ' + pet.name : 'Add a pet'}</h1>
      <PetForm key={id || 'new'} pet={pet} onSave={save} saveText={id ? 'Save changes' : 'Add pet'} showStatus={!!id} />
    </>
  )
}
