import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import Loading from '../components/Loading'
import PetPhoto from '../components/PetPhoto'
import { PHONE, text } from '../rules'
import { NotFoundCard, useTabTitle } from '../components/flow/flow'

const FIELDS = ['message', 'homeType', 'experience', 'hasOtherPets', 'phone', 'address'];

// The adoption request form for one pet
export default function AdoptForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);   // stops a double tap from sending two requests
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm({
    defaultValues: { phone: user?.phone || '', address: user?.address || '' }
  });

  useTabTitle(pet ? 'Adopt ' + pet.name : 'Adopt a pet');

  useEffect(() => { api('/pets/' + id).then(setPet).catch(e => setError(e.message)); }, [id]);

  async function onSubmit(form) {
    if (sending.current) return;
    sending.current = true;
    setError('');
    setBusy(true);
    try {
      const r = await api('/requests', { method: 'POST', body: { ...form, petId: Number(id), hasOtherPets: form.hasOtherPets === 'yes' } });
      toast.show('Request sent! We emailed you a confirmation.');
      navigate('/my-requests/' + r.id);
    } catch (e) {
      // the server sends { message, errors: { field: 'text' } }: show each one under its field
      const fieldErrors = e.data && e.data.errors ? Object.entries(e.data.errors) : [];
      let shown = false;
      fieldErrors.forEach(([field, msg]) => {
        if (FIELDS.includes(field)) { setFieldError(field, { type: 'server', message: msg }); shown = true; }
      });
      setError(shown ? 'Please fix the marked fields.' : e.message);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (error && !pet) return <NotFoundCard title="We couldn't find this pet" text="It may have found a home already. Many other pets are waiting for you." />;
  if (!pet) return <Loading />;

  return (
    <div className="container mt-4">
      <NavLink to={'/pets/' + id} className="small">&larr; Back to {pet.name}</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-md-4 d-none d-md-block">
          <div className="pf-box text-center pf-side">
            <PetPhoto image={pet.imageUrl} alt={pet.name} className="rounded" height={240} />
            <h4 className="mt-3 mb-0">{pet.name}</h4>
            <p className="text-muted small">{[pet.breed, pet.age, pet.city].filter(Boolean).join(' · ')}</p>
            {pet.pendingRequests > 0 && <p className="small text-warning-emphasis mb-0">Already requested by {pet.pendingRequests}. Tell us why your home is the right one!</p>}
          </div>
        </div>
        <div className="col-md-8">
          {/* phones: a small pet row instead of the big card */}
          <div className="pf-box d-flex d-md-none align-items-center gap-3 p-2 mb-3">
            <div className="flex-shrink-0" style={{ width: 64 }}><PetPhoto image={pet.imageUrl} alt={pet.name} className="rounded" height={64} /></div>
            <div><b>{pet.name}</b><small className="text-muted d-block">{[pet.breed, pet.age, pet.city].filter(Boolean).join(' · ')}</small></div>
          </div>
          <div className="pf-adopt-form">
            <h1 className="h4 mb-1">Adopt {pet.name}</h1>
            <p className="small mb-3">Adoption is free. Please tell us a little about your home.</p>
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-3">
                <label className="form-label" htmlFor="f-message">Why do you want to adopt {pet.name}?</label>
                <textarea id="f-message" className="form-control" rows={4} placeholder="Tell us about your family, your home and why you chose this pet"
                  {...register('message', text('reason', 10, 500))} />
                {errors.message && <small className="text-warning">{errors.message.message}</small>}
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="f-homeType">Your home</label>
                  <select id="f-homeType" className="form-select" {...register('homeType', { required: 'Please choose' })}>
                    <option value="">Choose...</option>
                    <option>Flat</option>
                    <option>House with yard</option>
                    <option>Farm</option>
                  </select>
                  {errors.homeType && <small className="text-warning">{errors.homeType.message}</small>}
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="f-experience">Experience with pets</label>
                  <select id="f-experience" className="form-select" {...register('experience', { required: 'Please choose' })}>
                    <option value="">Choose...</option>
                    <option>First pet</option>
                    <option>Had pets before</option>
                    <option>Have pets now</option>
                  </select>
                  {errors.experience && <small className="text-warning">{errors.experience.message}</small>}
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label d-block">Do you have other pets at home?</label>
                <div className="form-check form-check-inline"><input className="form-check-input" type="radio" value="no" id="np" defaultChecked {...register('hasOtherPets')} /><label className="form-check-label" htmlFor="np">No</label></div>
                <div className="form-check form-check-inline"><input className="form-check-input" type="radio" value="yes" id="yp" {...register('hasOtherPets')} /><label className="form-check-label" htmlFor="yp">Yes</label></div>
              </div>
              <div className="row">
                <div className="col-md-5 mb-3">
                  <label className="form-label" htmlFor="f-phone">Mobile (we will call you)</label>
                  <input id="f-phone" className="form-control" maxLength={10} {...register('phone', PHONE)} />
                  {errors.phone && <small className="text-warning">{errors.phone.message}</small>}
                </div>
                <div className="col-md-7 mb-3">
                  <label className="form-label" htmlFor="f-address">Address</label>
                  <input id="f-address" className="form-control" {...register('address', text('address', 10, 200))} />
                  {errors.address && <small className="text-warning">{errors.address.message}</small>}
                </div>
              </div>
              <button className="btn btn-warning btn-lg fw-semibold w-100" disabled={busy}>{busy ? 'Sending...' : 'Send adoption request'}</button>
            </form>
            <div className="bg-white text-body rounded-3 p-3 mt-3 small">
              <b>What happens next</b>
              <ol className="mb-0 ps-3 mt-1">
                <li>The shelter reads your request, usually in 2 to 3 days.</li>
                <li>If it looks like a good match, they book a visit so you can meet {pet.name}.</li>
                <li>After the visit you take {pet.name} home. Everything is free.</li>
              </ol>
              <p className="mb-0 mt-2"><b>Never pay anyone.</b> No fee, no token money, no transport charge. If someone asks for money, tell us on the Contact page.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
