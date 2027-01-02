import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useNavigate } from 'react-router-dom'
import { api, niceDate } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import PageTitle from '../components/PageTitle'
import ConfirmModal from '../components/ConfirmModal'
import { NAME, PHONE, PHONE_INPUT, CITY, optional, cleanPhone } from '../rules'
import { useBusy } from '../components/core/useBusy'
import { TellAFriend } from '../components/WhatsAppLink'
import UseMyLocation from '../components/UseMyLocation'

export default function Profile() {
  const { user, updateUser, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(false);
  const [busy, run] = useBusy();
  const [showDelete, setShowDelete] = useState(false);
  const [pwd, setPwd] = useState('');
  const [delBusy, runDelete] = useBusy();
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm({ defaultValues: { name: user.name, phone: user.phone, city: user.city || '', address: user.address || '' } });

  // the form always starts from the saved profile, not from what was typed and cancelled before
  function startEdit() {
    reset({ name: user.name, phone: user.phone, city: user.city || '', address: user.address || '' });
    setEdit(true);
  }

  const save = form => run(async () => {
    try {
      updateUser(await api('/me', { method: 'PUT', body: { ...form, phone: cleanPhone(form.phone) } }));
      toast.show('Profile saved');
      setEdit(false);
    } catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
  });

  function closeDelete() { if (!delBusy) { setShowDelete(false); setPwd(''); } }

  const doDelete = () => {
    if (!pwd) { toast.show('Please enter your password to confirm', 'warning'); return; }
    runDelete(async () => {
      try {
        await api('/me', { method: 'DELETE', body: { password: pwd } });
        await navigate('/', { flushSync: true });     // leave first: this page needs a login, and would send us to /login
        logout();
        toast.show('Your account and all your data have been deleted.');
      } catch (e) { if (!e.expired) toast.show(e.message, 'danger'); }
    });
  };

  return (
    <div className="container">
      <PageTitle title="My profile">
        <NavLink to="/change-password" className="btn btn-outline-secondary btn-sm">Change password</NavLink>
      </PageTitle>
      <div className="row g-4">
        <div className="col-md-4">
          <div className="pf-box text-center">
            <div className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold" style={{ width: 80, height: 80, fontSize: 32 }}>{(user.name || '?')[0]}</div>
            <h4 className="mt-3 mb-0">{user.name}</h4>
            <p className="text-muted small">{isAdmin ? 'Administrator' : 'Member'} since {niceDate(user.createdAt)}</p>
            <span className={'badge ' + (user.verified ? 'text-bg-success' : 'text-bg-warning')}>{user.verified ? 'Email verified' : 'Email not verified'}</span>
          </div>
          <div className="pf-box text-center mt-3">
            <p className="small text-muted mb-2">Know someone who wants a pet, or has to rehome one?</p>
            <TellAFriend />
          </div>
        </div>
        <div className="col-md-8">
          <div className="pf-box">
            {!edit ? <>
              <table className="table mb-3">
                <tbody>
                  <tr><td className="text-muted">Email</td><td>{user.email}</td></tr>
                  <tr><td className="text-muted">Mobile</td><td>{user.phone || '-'}</td></tr>
                  <tr><td className="text-muted">City</td><td>{user.city || '-'}</td></tr>
                  <tr><td className="text-muted">Address</td><td>{user.address || '-'}</td></tr>
                </tbody>
              </table>
              <button className="btn btn-primary" onClick={startEdit}>Edit profile</button>
            </> :
              <form onSubmit={handleSubmit(save)}>
                <div className="mb-3"><label className="form-label" htmlFor="p-name">Name</label><input id="p-name" autoComplete="name" className="form-control" {...register('name', NAME)} />{errors.name && <small className="text-danger">{errors.name.message}</small>}</div>
                <div className="mb-3"><label className="form-label" htmlFor="p-phone">Mobile</label><input id="p-phone" className="form-control" {...PHONE_INPUT} {...register('phone', PHONE)} />{errors.phone && <small className="text-danger">{errors.phone.message}</small>}</div>
                <div className="mb-3"><label className="form-label" htmlFor="p-city">City</label><input id="p-city" autoComplete="address-level2" className="form-control" {...register('city', CITY)} />{errors.city && <small className="text-danger">{errors.city.message}</small>}
                  <UseMyLocation onCity={city => setValue('city', city, { shouldValidate: true, shouldDirty: true })} /></div>
                <div className="mb-3"><label className="form-label" htmlFor="p-address">Address</label><input id="p-address" autoComplete="street-address" className="form-control" {...register('address', optional(200))} />{errors.address && <small className="text-danger">{errors.address.message}</small>}</div>
                <button className="btn btn-primary me-2" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
                <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => setEdit(false)}>Cancel</button>
              </form>}
          </div>

          {/* not for an admin: the shelter would be left with nobody to run it */}
          {!isAdmin && <div className="pf-box mt-3 border-danger-subtle">
            <h2 className="h6 text-danger">Delete my account</h2>
            <p className="text-muted small mb-3">
              This removes your account and everything tied to it &mdash; your profile, your adoption
              requests, your saved pets, any pets you listed and any stories you wrote. This cannot be undone.
            </p>
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setShowDelete(true)}>
              Delete my account
            </button>
          </div>}
        </div>
      </div>

      <ConfirmModal
        show={showDelete}
        title="Delete your account?"
        text="This permanently deletes your account and all your data. It cannot be undone. Enter your password to confirm."
        confirmText={delBusy ? 'Deleting…' : 'Delete my account'}
        danger
        busy={delBusy}
        onConfirm={doDelete}
        onCancel={closeDelete}
      >
        <label className="form-label" htmlFor="del-pwd">Your password</label>
        <input id="del-pwd" type="password" autoComplete="current-password" className="form-control"
          value={pwd} onChange={e => setPwd(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && pwd && !delBusy) doDelete(); }} />
      </ConfirmModal>
    </div>
  )
}
