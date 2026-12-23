import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../toast'
import { PASSWORD } from '../rules'
import { usePageTitle } from '../components/PageTitle'
import { useBusy } from '../components/core/useBusy'

export default function ChangePassword() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  usePageTitle('Change password');

  // one save at a time: a second tap would fail with "wrong current password" after the first one worked
  const save = form => run(async () => {
    setError('');
    try {
      const d = await api('/me/password', { method: 'PUT', body: { oldPassword: form.oldPassword, newPassword: form.newPassword } });
      if (d.token) localStorage.setItem('token', d.token); // stay logged in here; other devices are logged out
      toast.show(d.message);
      navigate('/profile', { replace: true });
    } catch (e) { if (!e.expired) setError(e.message); }
  });

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h1 className="h3 text-center mb-3">Change password</h1>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={handleSubmit(save)}>
          <div className="mb-3"><label className="form-label" htmlFor="cp-old">Current password</label><input id="cp-old" autoComplete="current-password" type="password" className="form-control" {...register('oldPassword', { required: 'Please enter your current password' })} />{errors.oldPassword && <small className="text-danger">{errors.oldPassword.message}</small>}</div>
          <div className="mb-3"><label className="form-label" htmlFor="cp-new">New password</label><input id="cp-new" autoComplete="new-password" type="password" className="form-control" {...register('newPassword', { ...PASSWORD, validate: v => v !== watch('oldPassword') || 'The new password must be different from the current one' })} />{errors.newPassword && <small className="text-danger">{errors.newPassword.message}</small>}</div>
          <div className="mb-3"><label className="form-label" htmlFor="cp-confirm">Confirm new password</label><input id="cp-confirm" autoComplete="new-password" type="password" className="form-control" {...register('confirm', { validate: v => v === watch('newPassword') || 'Passwords do not match' })} />{errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}</div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Saving...' : 'Save new password'}</button>
        </form>
      </div>
    </div>
  )
}
