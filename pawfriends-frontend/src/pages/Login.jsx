import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(form) {
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: form });
      login(data);
      // go back to the page they wanted, or home
      navigate(location.state?.from || (data.user.role === 'ROLE_ADMIN' ? '/admin' : '/'));
    } catch (e) {
      if (e.data?.code === 'NOT_VERIFIED') {
        navigate('/verify-email', { state: { email: e.data.email, message: e.message } });
        return;
      }
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h3 className="text-center mb-1">Welcome back</h3>
        <p className="text-center text-muted small mb-3">Login to adopt a pet</p>
        {params.get('expired') && <div className="alert alert-warning py-2 small">Your session ended. Please login again.</div>}
        {params.get('registered') && <div className="alert alert-success py-2 small">Your account is ready. Please login.</div>}
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" placeholder="name@gmail.com"
              {...register('email', { required: 'Please enter your email' })} />
            {errors.email && <small className="text-danger">{errors.email.message}</small>}
          </div>
          <div className="mb-2">
            <label className="form-label">Password</label>
            <input type="password" className="form-control"
              {...register('password', { required: 'Please enter your password' })} />
            {errors.password && <small className="text-danger">{errors.password.message}</small>}
          </div>
          <div className="text-end mb-3">
            <NavLink to="/forgot-password" className="small">Forgot password?</NavLink>
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
        </form>

        <p className="text-center small mt-3 mb-3">New here? <NavLink to="/register">Create an account</NavLink></p>
        <div className="pf-hint">
          <b>Demo logins</b><br />
          Admin: vineet@gmail.com / Vineet@123<br />
          User: amit@gmail.com / Amit@123
        </div>
      </div>
    </div>
  )
}
