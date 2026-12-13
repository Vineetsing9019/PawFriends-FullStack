import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, imageUrl } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import Loading from '../components/Loading'

// The adoption request form for one pet
export default function AdoptForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { phone: user?.phone || '', address: user?.address || user?.city || '' }
  });

  useEffect(() => { api('/pets/' + id).then(setPet).catch(e => setError(e.message)); }, [id]);

  async function onSubmit(form) {
    setError('');
    setBusy(true);
    try {
      const r = await api('/requests', { method: 'POST', body: { ...form, petId: Number(id), hasOtherPets: form.hasOtherPets === 'yes' } });
      toast.show('Request sent! We emailed you a confirmation.');
      navigate('/my-requests/' + r.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !pet) return <div className="container mt-5 text-center"><h4>{error}</h4></div>;
  if (!pet) return <Loading />;

  return (
    <div className="container mt-4">
      <NavLink to={'/pets/' + id} className="small">&larr; Back to {pet.name}</NavLink>
      <div className="row g-4 mt-1">
        <div className="col-md-4">
          <div className="pf-box text-center pf-side">
            <img src={imageUrl(pet.imageUrl)} className="pf-detail-img rounded" alt={pet.name} style={{ maxHeight: 240 }} />
            <h4 className="mt-3 mb-0">{pet.name}</h4>
            <p className="text-muted small">{pet.breed} · {pet.age} · {pet.city}</p>
            {pet.pendingRequests > 0 && <p className="small text-warning-emphasis mb-0">Already requested by {pet.pendingRequests}. Tell us why your home is the right one!</p>}
          </div>
        </div>
        <div className="col-md-8">
          <div className="pf-adopt-form">
            <h4 className="mb-1">Adopt {pet.name}</h4>
            <p className="small mb-3">Adoption is free. Please tell us a little about your home.</p>
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-3">
                <label className="form-label">Why do you want to adopt {pet.name}?</label>
                <textarea className="form-control" rows={4} placeholder="Tell us about your family, your home and why you chose this pet"
                  {...register('message', { required: 'Please write a few lines', minLength: { value: 10, message: 'Please write at least 10 characters' } })} />
                {errors.message && <small className="text-warning">{errors.message.message}</small>}
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Your home</label>
                  <select className="form-select" {...register('homeType', { required: 'Please choose' })}>
                    <option value="">Choose...</option>
                    <option>Flat</option>
                    <option>House with yard</option>
                    <option>Farm</option>
                  </select>
                  {errors.homeType && <small className="text-warning">{errors.homeType.message}</small>}
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Experience with pets</label>
                  <select className="form-select" {...register('experience', { required: 'Please choose' })}>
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
                  <label className="form-label">Mobile (we will call you)</label>
                  <input className="form-control" maxLength={10} {...register('phone', { required: 'Please enter your mobile', pattern: { value: /^[6-9][0-9]{9}$/, message: '10-digit mobile number' } })} />
                  {errors.phone && <small className="text-warning">{errors.phone.message}</small>}
                </div>
                <div className="col-md-7 mb-3">
                  <label className="form-label">Address</label>
                  <input className="form-control" {...register('address', { required: 'Please enter your address' })} />
                  {errors.address && <small className="text-warning">{errors.address.message}</small>}
                </div>
              </div>
              <button className="btn btn-warning btn-lg fw-semibold w-100" disabled={busy}>{busy ? 'Sending...' : 'Send adoption request'}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
