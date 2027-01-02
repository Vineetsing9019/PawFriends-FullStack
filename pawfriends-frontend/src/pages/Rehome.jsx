import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PetForm from '../components/PetForm'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import { NotFoundCard, freshApi } from '../components/flow/flow'
import { editBlockedText } from '../components/flow/owner'

// A user lists their own pet. The admin reviews it before it shows on the site.
// /rehome?edit=30 edits the user's own listing 30 (it goes back to review).
export default function Rehome() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');

  // an edit form always starts from the server's copy, never from a saved copy in the browser
  useEffect(() => {
    setPet(null); setError('');
    if (editId && user) freshApi('/pets/' + editId).then(setPet).catch(e => setError(e.message));
  }, [editId, user]);

  async function save(form) {
    if (editId) {
      const { status, ...body } = form;          // the owner cannot set the status
      await api('/pets/' + editId + '/mine', { method: 'PUT', body: { ...body, id: undefined } });
      toast.show('Saved. Our team will check the changes and put ' + form.name + ' back online.');
    } else {
      await api('/pets', { method: 'POST', body: form });
      toast.show('Thank you! We will review your listing and tell you when it is live.');
    }
    navigate('/my-pets');
  }

  if (!user) return (
    <div className="container">
      <PageTitle title="Give a pet for adoption" text="Can't keep your pet? List it here and we will find it a safe home. It is free." />
      <div className="pf-box text-center">
        <ol className="pf-steps">
          <li><span className="pf-step-n">1</span><span><b>Tell us about your pet</b><small className="text-muted d-block">A short form and a photo</small></span></li>
          <li><span className="pf-step-n">2</span><span><b>Our team checks it</b><small className="text-muted d-block">Then everyone can see it</small></span></li>
          <li><span className="pf-step-n">3</span><span><b>We find a new home</b><small className="text-muted d-block">We check every request and tell you who is chosen</small></span></li>
        </ol>
        <p className="small text-muted">New here? <NavLink to="/register" state={{ from: '/rehome' }}>Create an account</NavLink> first.</p>
        <button className="btn btn-primary" onClick={() => navigate('/login', { state: { from: '/rehome' } })}>Log in to list your pet</button>
      </div>
    </div>
  );

  if (editId) {
    if (error) return <NotFoundCard title="We couldn't find this listing" text={error} linkTo="/my-pets" linkText="Pets I listed" />;
    if (!pet) return <Loading />;
    if (pet.postedById != null && pet.postedById !== user.id)
      return <NotFoundCard title="This is not your listing" text="You can only edit pets you listed." linkTo="/my-pets" linkText="Pets I listed" />;
    if (['ADOPTED', 'WITHDRAWN'].includes(pet.status))
      return <NotFoundCard title={pet.name + ' can no longer be edited'} text={pet.status === 'ADOPTED' ? pet.name + ' already has a new home.' : 'This listing was removed.'} linkTo="/my-pets" linkText="Pets I listed" />;
    const asked = pet.openRequests ?? pet.pendingRequests ?? 0;
    if (asked > 0)
      return <NotFoundCard icon="⏳" title={asked + (asked === 1 ? ' person' : ' people') + ' already asked for ' + pet.name}
        text={editBlockedText(asked) + ' An edit would hide ' + pet.name + ' while they are waiting. If you cannot wait, you can remove the listing.'}
        linkTo="/my-pets" linkText="Pets I listed" />;
    return (
      <div className="container pf-toast-room">
        <NavLink to="/my-pets" className="small d-inline-block mt-3">&larr; Pets I listed</NavLink>
        <PageTitle title={'Edit ' + pet.name} text="Change the details or the photo of your listing." />
        <div className="alert alert-info small">Edits go back to review: {pet.name} is hidden until our team checks the changes (usually within a day).</div>
        <PetForm key={pet.id} pet={pet} onSave={save} saveText="Save and send for review" />
      </div>
    );
  }

  return (
    <div className="container pf-toast-room">
      <PageTitle title="Give a pet for adoption" text="Can't keep your pet? List it here and we will find it a safe home. It is free." />
      <div className="alert alert-info small">Your listing goes to our team first. Once approved, it shows to everyone and people can request it.</div>
      <PetForm key="new" onSave={save} saveText="Submit for review" draftKey={'rehome:new:' + user.id} />
    </div>
  )
}
