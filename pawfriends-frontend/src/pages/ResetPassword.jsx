import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../toast'
import { EMAIL, OTP, PASSWORD } from '../rules'
import { usePageTitle } from '../components/PageTitle'
import { useBusy } from '../components/core/useBusy'

// Step 2 of forgot password: the code from the email + the new password
export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { email: location.state?.email || '' } });
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  usePageTitle('Set a new password');

  const onSubmit = form => run(async () => {
    setError('');
    try {
      await api('/auth/reset-password', { method: 'POST', body: { email: form.email, code: form.code, newPassword: form.newPassword } });
      // replace: Back from the login page does not return to this used-up form
      navigate('/login', { replace: true, state: { notice: 'Password changed. Please log in with your new password.' } });
    } catch (err) {
      setError(err.message);
    }
  });

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h1 className="h3 text-center mb-1">Set a new password</h1>
        <p className="text-center text-muted small mb-3">{location.state?.message || 'Enter the code from your email'}</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label" htmlFor="reset-email">Email</label>
            <input id="reset-email" type="email" autoComplete="email" className="form-control" {...register('email', EMAIL)} />
            {errors.email && <small className="text-danger">{errors.email.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reset-code">6-digit code</label>
            <input id="reset-code" autoComplete="one-time-code" className="form-control pf-otp" maxLength={6} inputMode="numeric" placeholder="______"
              {...register('code', OTP)} />
            {errors.code && <small className="text-danger">{errors.code.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reset-password">New password</label>
            <input id="reset-password" type="password" autoComplete="new-password" className="form-control"
              {...register('newPassword', PASSWORD)} />
            {errors.newPassword && <small className="text-danger">{errors.newPassword.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reset-confirm">Confirm new password</label>
            <input id="reset-confirm" type="password" autoComplete="new-password" className="form-control"
              {...register('confirm', { validate: v => v === watch('newPassword') || 'Passwords do not match' })} />
            {errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
        </form>
        <p className="text-center small mt-3 mb-0"><NavLink to="/forgot-password">Send the code again</NavLink> · <NavLink to="/login">Log in</NavLink></p>
      </div>
    </div>
  )
}
