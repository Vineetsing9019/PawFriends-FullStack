import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { NAME, EMAIL, PHONE, PHONE_INPUT, CITY, PASSWORD, cleanPhone } from '../rules'
import { useBusy } from '../components/core/useBusy'
import { rememberVerify } from '../components/core/verifyStore'
import { usePageTitle } from '../components/PageTitle'
import UseMyLocation from '../components/UseMyLocation'

// Step 1: fill the form. The API emails a 6-digit code, then we go to /verify-email.
export default function Register() {
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm();
  const navigate = useNavigate();
  const from = useLocation().state?.from;   // the page that asked for a login (e.g. the adopt form): go there at the end
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  usePageTitle('Create an account');

  const onSubmit = form => run(async () => {
    setError('');
    try {
      const data = await api('/auth/register', { method: 'POST', body: { ...form, phone: cleanPhone(form.phone) } });
      rememberVerify(data.email, data.message);   // a refresh or a new tab on the next page still knows the email
      navigate('/verify-email', { state: { email: data.email, message: data.message, from } });
    } catch (e) {
      setError(e.message);
    }
  });

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h1 className="h3 text-center mb-1">Create your account</h1>
        <p className="text-center text-muted small mb-3">Free, and it takes a minute</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label" htmlFor="reg-name">Full name</label>
            <input id="reg-name" autoComplete="name" className="form-control" {...register('name', NAME)} />
            {errors.name && <small className="text-danger">{errors.name.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" autoComplete="email" className="form-control" aria-describedby="reg-email-hint" {...register('email', EMAIL)} />
            {errors.email
              ? <small className="text-danger">{errors.email.message}</small>
              : <small className="text-muted" id="reg-email-hint">We'll send a 6-digit code to verify it</small>}
          </div>
          <div className="row">
            <div className="col-6 mb-3">
              <label className="form-label" htmlFor="reg-phone">Mobile</label>
              <input id="reg-phone" className="form-control" {...PHONE_INPUT} placeholder="10 digits" {...register('phone', PHONE)} />
              {errors.phone && <small className="text-danger">{errors.phone.message}</small>}
            </div>
            <div className="col-6 mb-3">
              <label className="form-label" htmlFor="reg-city">City</label>
              <input id="reg-city" autoComplete="address-level2" className="form-control" {...register('city', CITY)} />
              {errors.city && <small className="text-danger">{errors.city.message}</small>}
            </div>
            <div className="col-12 mb-3 pf-locate-row">
              <UseMyLocation onCity={city => setValue('city', city, { shouldValidate: true, shouldDirty: true })} />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input id="reg-password" type="password" autoComplete="new-password" className="form-control"
              {...register('password', PASSWORD)} />
            {errors.password && <small className="text-danger">{errors.password.message}</small>}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="reg-confirm">Confirm password</label>
            <input id="reg-confirm" type="password" autoComplete="new-password" className="form-control"
              {...register('confirm', { validate: v => v === watch('password') || 'Passwords do not match' })} />
            {errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Sending code...' : 'Register'}</button>
        </form>
        <p className="text-center small mt-3 mb-0">Already have an account? <NavLink to="/login" state={{ from }}>Log in</NavLink></p>
      </div>
    </div>
  )
}
