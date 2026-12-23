import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { api, imageUrl } from '../api'
import { NAME, CITY, AGE, text, optional } from '../rules'
import { shrinkPhoto, MAX_UPLOAD } from './flow/shrinkPhoto'

const FIELDS = ['name', 'categoryId', 'breed', 'age', 'gender', 'size', 'color', 'city', 'description', 'healthNotes'];

// Shared pet form: used by the admin (add / edit) and by users (rehome)
export default function PetForm({ pet, onSave, saveText = 'Save', showStatus = false }) {
  const [categories, setCategories] = useState([]);
  const [photo, setPhoto] = useState(pet?.imageUrl || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, setValue, setError: setFieldError, formState: { errors } } = useForm({
    defaultValues: pet ? { ...pet, categoryId: pet.category?.id } : { gender: '', size: '', categoryId: '' }
  });

  useEffect(() => { api('/categories').then(setCategories).catch(() => {}); }, []);

  // the type list arrives after the form is drawn: once its options exist, choose the pet's type
  useEffect(() => {
    if (categories.length && pet?.category?.id) setValue('categoryId', String(pet.category.id));
  }, [categories, pet, setValue]);

  async function upload(e) {
    const chosen = e.target.files[0];
    e.target.value = '';                 // so the same photo can be chosen again
    if (!chosen) return;
    setUploading(true);
    setError('');
    try {
      const file = await shrinkPhoto(chosen);
      if (file.size > MAX_UPLOAD) throw new Error('This photo is still bigger than 5 MB after making it smaller. Please choose another photo.');
      const fd = new FormData();
      fd.append('file', file);
      const d = await api('/upload', { method: 'POST', body: fd });
      setPhoto(d.url);
    } catch (err) { setError(err.message); }
    finally { setUploading(false); }
  }

  async function submit(form) {
    setError('');
    setBusy(true);
    try {
      await onSave({ ...form, categoryId: Number(form.categoryId), imageUrl: photo, vaccinated: !!form.vaccinated, neutered: !!form.neutered });
    } catch (err) {
      const fieldErrors = err.data && err.data.errors ? Object.entries(err.data.errors) : [];
      let shown = false;
      fieldErrors.forEach(([field, msg]) => { if (FIELDS.includes(field)) { setFieldError(field, { type: 'server', message: msg }); shown = true; } });
      setError(shown ? 'Please fix the marked fields.' : err.message);
    }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="pf-box">
      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      <div className="row g-3">
        <div className="col-md-4 text-center">
          <img src={imageUrl(photo)} className="rounded w-100 mb-2" style={{ height: 220, objectFit: 'cover' }} alt="" />
          <input type="file" className="form-control form-control-sm" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={uploading} aria-label="Pet photo" />
          <small className="text-muted d-block">{uploading ? 'Making the photo smaller and uploading...' : 'JPG, PNG or WEBP. Big phone photos are made smaller for you.'}</small>
          {photo && !uploading && <button type="button" className="btn btn-link btn-sm text-danger p-0" onClick={() => setPhoto('')}>Remove photo</button>}
        </div>
        <div className="col-md-8">
          <div className="row g-2">
            <div className="col-md-6"><label className="form-label" htmlFor="f-name">Name</label><input id="f-name" className="form-control" {...register('name', NAME)} />{errors.name && <small className="text-danger">{errors.name.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-categoryId">Type</label>
              <select id="f-categoryId" className="form-select" {...register('categoryId', { required: 'Please choose a type' })}>
                <option value="">Choose...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>{errors.categoryId && <small className="text-danger">{errors.categoryId.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-breed">Breed</label><input id="f-breed" className="form-control" {...register('breed', optional(40))} />{errors.breed && <small className="text-danger">{errors.breed.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-age">Age</label><input id="f-age" className="form-control" placeholder="e.g. 2 years" {...register('age', AGE)} />{errors.age && <small className="text-danger">{errors.age.message}</small>}</div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-gender">Gender</label>
              <select id="f-gender" className="form-select" {...register('gender', { required: 'Please choose' })}><option value="">Choose...</option><option>Male</option><option>Female</option></select>
              {errors.gender && <small className="text-danger">{errors.gender.message}</small>}</div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-size">Size</label>
              <select id="f-size" className="form-select" {...register('size')}><option value="">Choose...</option><option>Small</option><option>Medium</option><option>Large</option></select></div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-color">Colour</label><input id="f-color" className="form-control" {...register('color', optional(30))} />{errors.color && <small className="text-danger">{errors.color.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-city">City</label><input id="f-city" className="form-control" {...register('city', CITY)} />{errors.city && <small className="text-danger">{errors.city.message}</small>}</div>
            <div className="col-md-6 d-flex align-items-end gap-3">
              <div className="form-check"><input className="form-check-input" type="checkbox" id="vac" {...register('vaccinated')} /><label className="form-check-label" htmlFor="vac">Vaccinated</label></div>
              <div className="form-check"><input className="form-check-input" type="checkbox" id="neu" {...register('neutered')} /><label className="form-check-label" htmlFor="neu">Neutered</label></div>
            </div>
            <div className="col-12"><label className="form-label" htmlFor="f-description">Description</label><textarea id="f-description" className="form-control" rows={3} {...register('description', text('description', 10, 500))} />{errors.description && <small className="text-danger">{errors.description.message}</small>}</div>
            <div className="col-12"><label className="form-label" htmlFor="f-healthNotes">Health notes</label><input id="f-healthNotes" className="form-control" {...register('healthNotes', optional(200))} />{errors.healthNotes && <small className="text-danger">{errors.healthNotes.message}</small>}</div>
            {showStatus && <div className="col-md-6"><label className="form-label" htmlFor="f-status">Status</label>
              <select id="f-status" className="form-select" {...register('status')}><option>AVAILABLE</option><option>REVIEW</option><option>ADOPTED</option><option>REJECTED</option></select></div>}
          </div>
        </div>
      </div>
      <button className="btn btn-primary mt-3" disabled={busy || uploading}>{busy ? 'Saving...' : saveText}</button>
    </form>
  )
}
