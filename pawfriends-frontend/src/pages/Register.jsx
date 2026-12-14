import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { NAME, EMAIL, PHONE, CITY, PASSWORD } from '../rules'

// Step 1: fill the form. The API emails a 6-digit code, then we go to /verify-email.
export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(form) {
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/register', { method: 'POST', body: form });
      navigate('/verify-email', { state: { email: data.email, message: data.message } });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h3 className="text-center mb-1">Create your account</h3>
        <p className="text-center text-muted small mb-3">We will send a code to your email to verify it</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label">Full name</label>
            <input className="form-control" {...register('name', NAME)} />
            {errors.name && <small className="text-danger">{errors.name.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label">Email (a real one, the code goes here)</label>
            <input type="email" className="form-control" {...register('email', EMAIL)} />
            {errors.email && <small className="text-danger">{errors.email.message}</small>}
          </div>
          <div className="row">
            <div className="col-6 mb-3">
              <label className="form-label">Mobile</label>
              <input className="form-control" maxLength={10}
                {...register('phone', PHONE)} />
              {errors.phone && <small className="text-danger">{errors.phone.message}</small>}
            </div>
            <div className="col-6 mb-3">
              <label className="form-label">City</label>
              <input className="form-control" {...register('city', CITY)} />
              {errors.city && <small className="text-danger">{errors.city.message}</small>}
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control"
              {...register('password', PASSWORD)} />
            {errors.password && <small className="text-danger">{errors.password.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label">Confirm password</label>
            <input type="password" className="form-control"
              {...register('confirm', { validate: v => v === watch('password') || 'Passwords do not match' })} />
            {errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Sending code...' : 'Register'}</button>
        </form>
        <p className="text-center small mt-3 mb-0">Already have an account? <NavLink to="/login">Login</NavLink></p>
      </div>
    </div>
  )
}
