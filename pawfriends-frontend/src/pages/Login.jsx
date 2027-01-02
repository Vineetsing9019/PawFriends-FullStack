import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { EMAIL } from '../rules'
import { usePageTitle } from '../components/PageTitle'
import { useBusy } from '../components/core/useBusy'
import { rememberVerify } from '../components/core/verifyStore'

// The two demo accounts: one tap logs in, so a visitor can try both sides without typing
const DEMO = [
  { label: 'Try as User', who: 'Amit', email: 'amit@gmail.com', password: 'Amit@123' },
  { label: 'Try as Admin', who: 'Vineet', email: 'vineet@gmail.com', password: 'Vineet@123' },
];

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  usePageTitle('Log in');

  // already logged in (an old /login link, or Back after logging in): go on to the page, do not show the form
  useEffect(() => {
    if (user) navigate(location.state?.from || (user.role === 'ROLE_ADMIN' ? '/admin' : '/'), { replace: true });
  }, []);

  const onSubmit = form => run(async () => {
    setError('');
    try {
      const data = await api('/auth/login', { method: 'POST', body: form });
      login(data);
      toast.show('Welcome back, ' + data.user.name.split(' ')[0] + '!');
      // go back to the page they wanted, or home. replace: Back does not open the login form again.
      navigate(location.state?.from || (data.user.role === 'ROLE_ADMIN' ? '/admin' : '/'), { replace: true });
    } catch (e) {
      if (e.data?.code === 'NOT_VERIFIED') {
        rememberVerify(e.data.email, e.message);
        navigate('/verify-email', { state: { email: e.data.email, message: e.message, from: location.state?.from } });
        return;
      }
      setError(e.message);
    }
  });

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h1 className="h3 text-center mb-1">Welcome back</h1>
        <p className="text-center text-muted small mb-3">Log in to adopt a pet</p>
        {params.get('expired') && <div className="alert alert-warning py-2 small">Your session ended. Please log in again.</div>}
        {params.get('registered') && <div className="alert alert-success py-2 small">Your account is ready. Please log in.</div>}
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label" htmlFor="login-email">Email</label>
            <input id="login-email" type="email" autoComplete="email" className="form-control" placeholder="name@gmail.com"
              {...register('email', EMAIL)} />
            {errors.email && <small className="text-danger">{errors.email.message}</small>}
          </div>
          <div className="mb-2">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input id="login-password" type="password" autoComplete="current-password" className="form-control"
              {...register('password', { required: 'Please enter your password' })} />
            {errors.password && <small className="text-danger">{errors.password.message}</small>}
          </div>
          <div className="text-end mb-3">
            <NavLink to="/forgot-password" className="small">Forgot password?</NavLink>
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        </form>

        <p className="text-center small mt-3 mb-3">New here? <NavLink to="/register" state={{ from: location.state?.from }}>Create an account</NavLink></p>
        <div className="pf-hint">
          <b>Try the demo in one tap</b>
          <div className="d-flex gap-2 mt-2">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="btn btn-outline-primary btn-sm flex-fill d-inline-flex justify-content-center gap-1" disabled={busy}
                onClick={() => onSubmit({ email: d.email, password: d.password })}>
                <span>{d.label}</span> <span className="text-muted">({d.who})</span>
              </button>
            ))}
          </div>
          <div className="text-muted mt-2" style={{ fontSize: 12 }}>
            Or type them: User amit@gmail.com / Amit@123 · Admin vineet@gmail.com / Vineet@123
          </div>
        </div>
      </div>
    </div>
  )
}
