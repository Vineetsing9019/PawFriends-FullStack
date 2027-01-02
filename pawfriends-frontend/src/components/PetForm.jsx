import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { api, imageUrl } from '../api'
import { NAME, CITY, AGE, text, optional } from '../rules'
import StatusBadge, { statusWord } from './StatusBadge'
import UseMyLocation from './UseMyLocation'
import { shrinkPhoto, MAX_UPLOAD } from './flow/shrinkPhoto'
import { loadDraft, saveDraft, clearDraft } from './flow/flow'

const FIELDS = ['name', 'categoryId', 'breed', 'age', 'gender', 'size', 'color', 'city', 'description', 'healthNotes'];
const DRAFT_FIELDS = [...FIELDS, 'vaccinated', 'neutered'];
// what an admin may choose. Not ADOPTED: a pet becomes adopted only when a request is approved
const STATUSES = ['AVAILABLE', 'REVIEW', 'REJECTED'];
const EMPTY = { name: '', categoryId: '', breed: '', age: '', gender: '', size: '', color: '', city: '', description: '', healthNotes: '', vaccinated: false, neutered: false };

// Shared pet form: used by the admin (add / edit) and by users (rehome).
// draftKey (new listings only): what is typed is kept in this browser tab until the form is sent.
export default function PetForm({ pet, onSave, saveText = 'Save', showStatus = false, draftKey }) {
  const [draft] = useState(() => (draftKey && !pet ? loadDraft(draftKey) : null));
  const [restored, setRestored] = useState(() => !!draft && (!!draft.photo || FIELDS.some(f => String(draft[f] || '').trim())));
  const [categories, setCategories] = useState([]);
  const [photo, setPhoto] = useState(pet?.imageUrl || draft?.photo || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);     // stops a double tap from creating two listings
  const sent = useRef(false);        // after a good save nothing is written to the draft any more
  const photoNow = useRef(photo);
  const { register, handleSubmit, setValue, getValues, reset, watch, setError: setFieldError, formState: { errors } } = useForm({
    defaultValues: pet ? { ...pet, categoryId: pet.category?.id } : { ...EMPTY, ...(draft || {}), photo: undefined }
  });

  useEffect(() => { api('/categories').then(setCategories).catch(() => {}); }, []);

  // the type list arrives after the form is drawn: once its options exist, choose the pet's type
  useEffect(() => {
    const wanted = pet?.category?.id || draft?.categoryId;
    if (categories.length && wanted) setValue('categoryId', String(wanted));
  }, [categories, pet, draft, setValue]);

  function remember() {
    if (!draftKey || pet || sent.current) return;
    const v = getValues();
    const d = { photo: photoNow.current };
    DRAFT_FIELDS.forEach(f => { d[f] = v[f]; });
    saveDraft(draftKey, d);
  }

  // keep a draft of a NEW listing while the user types
  useEffect(() => {
    if (!draftKey || pet) return;
    const sub = watch((values, info) => { if (info.name) remember(); });
    return () => sub.unsubscribe();
  }, [draftKey, pet, watch]);

  function choosePhoto(url) {
    photoNow.current = url;
    setPhoto(url);
    remember();
  }

  function startAgain() {
    photoNow.current = '';
    setPhoto('');
    reset(EMPTY);
    clearDraft(draftKey);
    setRestored(false);
  }

  async function upload(e) {
    const chosen = e.target.files[0];
    e.target.value = '';                 // so the same photo can be chosen again
    if (!chosen) return;
    setUploading(true);
    setError('');
    try {
      const file = await shrinkPhoto(chosen);       // always a new JPEG: no GPS location inside
      if (file.size > MAX_UPLOAD) throw new Error('This photo is still bigger than 5 MB after making it smaller. Please choose another photo.');
      const fd = new FormData();
      fd.append('file', file);
      const d = await api('/upload', { method: 'POST', body: fd });
      choosePhoto(d.url);
    } catch (err) { setError(err.message); }
    finally { setUploading(false); }
  }

  async function submit(form) {
    if (sending.current) return;
    sending.current = true;
    setError('');
    setBusy(true);
    try {
      // imageUrl "" in an edit means "remove the photo"
      await onSave({ ...form, photo: undefined, categoryId: Number(form.categoryId), imageUrl: photo || '', vaccinated: !!form.vaccinated, neutered: !!form.neutered });
      sent.current = true;
      if (draftKey) clearDraft(draftKey);
    } catch (err) {
      const fieldErrors = err.data && err.data.errors ? Object.entries(err.data.errors) : [];
      let shown = false;
      fieldErrors.forEach(([field, msg]) => { if (FIELDS.includes(field)) { setFieldError(field, { type: 'server', message: msg }); shown = true; } });
      setError(shown ? 'Please fix the marked fields.' : err.message);
    }
    finally { sending.current = false; setBusy(false); }
  }

  const hadPhoto = !!pet?.imageUrl;
  const statuses = pet?.status && !STATUSES.includes(pet.status) ? [...STATUSES, pet.status] : STATUSES;

  return (
    <form onSubmit={handleSubmit(submit)} className="pf-box pf-flow">
      {restored && <div className="alert alert-info py-2 small d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span>We kept what you typed before.</span>
        <button type="button" className="btn btn-link btn-sm p-0" onClick={startAgain}>Start again</button>
      </div>}
      {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
      <div className="row g-3">
        <div className="col-md-4 text-center">
          <img src={imageUrl(photo)} className="rounded w-100 mb-2" style={{ height: 220, objectFit: 'cover' }} alt="" />
          <input type="file" className="form-control form-control-sm" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={uploading} aria-label="Pet photo" />
          <small className="text-muted d-block">{uploading ? 'Making the photo smaller and uploading...' : 'JPG, PNG or WEBP. Big phone photos are made smaller, and the place where the photo was taken is removed.'}</small>
          {photo && !uploading && <button type="button" className="btn btn-link btn-sm text-danger p-0" onClick={() => choosePhoto('')}>Remove photo</button>}
          {!photo && hadPhoto && !uploading && <small className="d-block mt-1">The photo will be removed when you save. <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => choosePhoto(pet.imageUrl)}>Keep it</button></small>}
        </div>
        <div className="col-md-8">
          <div className="row g-2">
            <div className="col-md-6"><label className="form-label" htmlFor="f-name">Name</label><input id="f-name" className="form-control" {...register('name', NAME)} />{errors.name && <small className="text-danger">{errors.name.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-categoryId">Type</label>
              <select id="f-categoryId" className="form-select" {...register('categoryId', { required: 'Please choose a type' })}>
                <option value="">Choose...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>{errors.categoryId && <small className="text-danger">{errors.categoryId.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-breed">Breed (optional)</label><input id="f-breed" className="form-control" {...register('breed', optional(40))} />{errors.breed && <small className="text-danger">{errors.breed.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-age">Age</label><input id="f-age" className="form-control" placeholder="e.g. 2 years" {...register('age', AGE)} />{errors.age && <small className="text-danger">{errors.age.message}</small>}</div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-gender">Gender</label>
              <select id="f-gender" className="form-select" {...register('gender', { required: 'Please choose' })}><option value="">Choose...</option><option>Male</option><option>Female</option></select>
              {errors.gender && <small className="text-danger">{errors.gender.message}</small>}</div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-size">Size (optional)</label>
              <select id="f-size" className="form-select" {...register('size')}><option value="">Choose...</option><option>Small</option><option>Medium</option><option>Large</option></select></div>
            <div className="col-md-4"><label className="form-label" htmlFor="f-color">Colour (optional)</label><input id="f-color" className="form-control" {...register('color', optional(30))} />{errors.color && <small className="text-danger">{errors.color.message}</small>}</div>
            <div className="col-md-6"><label className="form-label" htmlFor="f-city">City</label><input id="f-city" className="form-control" {...register('city', CITY)} />{errors.city && <small className="text-danger">{errors.city.message}</small>}
              <UseMyLocation onCity={city => setValue('city', city, { shouldValidate: true, shouldDirty: true })} /></div>
            <div className="col-md-6 d-flex flex-wrap align-items-end column-gap-3">
              <div className="form-check"><input className="form-check-input" type="checkbox" id="vac" {...register('vaccinated')} /><label className="form-check-label text-nowrap" htmlFor="vac">Vaccinated</label></div>
              <div className="form-check"><input className="form-check-input" type="checkbox" id="neu" {...register('neutered')} /><label className="form-check-label text-nowrap" htmlFor="neu">Neutered</label></div>
            </div>
            <div className="col-12"><label className="form-label" htmlFor="f-description">Description</label><textarea id="f-description" className="form-control" rows={3} {...register('description', text('description', 10, 500))} />{errors.description && <small className="text-danger">{errors.description.message}</small>}</div>
            <div className="col-12"><label className="form-label" htmlFor="f-healthNotes">Health notes (optional)</label><input id="f-healthNotes" className="form-control" {...register('healthNotes', optional(200))} />{errors.healthNotes && <small className="text-danger">{errors.healthNotes.message}</small>}</div>
            {showStatus && <div className="col-md-6">{pet?.status === 'ADOPTED'
              ? <><span className="form-label d-block">Status</span><StatusBadge status="ADOPTED" /> <small className="text-muted">An adopted pet keeps its status.</small></>
              : <><label className="form-label" htmlFor="f-status">Status</label>
                <select id="f-status" className="form-select" {...register('status')}>{statuses.map(st => <option key={st} value={st}>{statusWord(st)}</option>)}</select></>}</div>}
          </div>
        </div>
      </div>
      <button className="btn btn-primary mt-3" disabled={busy || uploading}>{busy ? 'Saving...' : saveText}</button>
    </form>
  )
}
