import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PetForm from '../components/PetForm'
import PageTitle from '../components/PageTitle'

// A user lists their own pet. The admin reviews it before it shows on the site.
export default function Rehome() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  async function save(form) {
    await api('/pets', { method: 'POST', body: form });
    toast.show('Thank you! We will review your listing and tell you when it is live.');
    navigate('/my-pets');
  }

  return (
    <div className="container">
      <PageTitle title="Rehome a pet" text="Can't keep your pet? List it here and we will find it a safe home. It is free." />
      {!user ? (
        <div className="pf-box text-center">
          <p>Please login or register to list a pet.</p>
          <button className="btn btn-primary" onClick={() => navigate('/login', { state: { from: '/rehome' } })}>Login</button>
        </div>
      ) : (
        <>
          <div className="alert alert-info small">Your listing goes to our team first. Once approved, it shows to everyone and people can request it.</div>
          <PetForm onSave={save} saveText="Submit for review" />
        </>
      )}
    </div>
  )
}
