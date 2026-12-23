import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { isEmail } from '../rules'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { usePageTitle } from '../components/PageTitle'
import Icon from '../components/Icon'

// Step 2 of register: type the 6-digit code from the email
export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  usePageTitle('Verify your email');
  const [wait, setWait] = useState(60);     // seconds before "Send again" works

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(e) {
    e.preventDefault();
    setError('');
    if (!isEmail(email)) { setError('Please enter a valid email, like name@gmail.com'); return; }
    if (!/^\d{6}$/.test(code)) { setError('The code has 6 digits'); return; }
    setBusy(true);
    try {
      const data = await api('/auth/verify-email', { method: 'POST', body: { email, code } });
      login(data);
      toast.show('Email verified. Welcome, ' + data.user.name + '!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError('');
    try {
      const data = await api('/auth/resend-code', { method: 'POST', body: { email } });
      toast.show(data.message);
      setWait(60);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100 text-center">
        <div style={{ fontSize: 44 }} className="text-primary"><Icon name="mail" /></div>
        <h1 className="h3 mb-1">Check your email</h1>
        <p className="text-muted small">{location.state?.message || 'Enter the 6-digit code we sent you.'}</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={verify}>
          {!location.state?.email &&
            <input type="email" className="form-control mb-3" placeholder="Your email" aria-label="Your email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
          }
          <input className="form-control pf-otp mb-3" aria-label="6-digit code" autoComplete="one-time-code" maxLength={6} inputMode="numeric" placeholder="______"
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} required autoFocus />
          <button className="btn btn-primary w-100" disabled={busy || code.length !== 6}>{busy ? 'Checking...' : 'Verify'}</button>
        </form>

        <p className="small mt-3 mb-1">
          Did not get it?{' '}
          {wait > 0
            ? <span className="text-muted">Send again in {wait}s</span>
            : <button className="btn btn-link btn-sm p-0" onClick={resend}>Send again</button>}
        </p>
        <p className="small text-muted mb-0">Check the spam folder too. <NavLink to="/login">Back to login</NavLink></p>
      </div>
    </div>
  )
}
