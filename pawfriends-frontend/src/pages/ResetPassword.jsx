import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../toast'

// Step 2 of forgot password: the code from the email + the new password
export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { email: location.state?.email || '' } });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(form) {
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/reset-password', { method: 'POST', body: { email: form.email, code: form.code, newPassword: form.newPassword } });
      toast.show(data.message);
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h3 className="text-center mb-1">Set a new password</h3>
        <p className="text-center text-muted small mb-3">{location.state?.message || 'Enter the code from your email'}</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" {...register('email', { required: 'Please enter your email' })} />
            {errors.email && <small className="text-danger">{errors.email.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label">6-digit code</label>
            <input className="form-control pf-otp" maxLength={6} inputMode="numeric" placeholder="______"
              {...register('code', { required: 'Please enter the code', pattern: { value: /^\d{6}$/, message: 'The code has 6 digits' } })} />
            {errors.code && <small className="text-danger">{errors.code.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label">New password</label>
            <input type="password" className="form-control"
              {...register('newPassword', { required: 'Please enter a new password', minLength: { value: 6, message: 'At least 6 characters' } })} />
            {errors.newPassword && <small className="text-danger">{errors.newPassword.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label">Confirm new password</label>
            <input type="password" className="form-control"
              {...register('confirm', { validate: v => v === watch('newPassword') || 'Passwords do not match' })} />
            {errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
        </form>
        <p className="text-center small mt-3 mb-0"><NavLink to="/forgot-password">Send the code again</NavLink> · <NavLink to="/login">Login</NavLink></p>
      </div>
    </div>
  )
}
