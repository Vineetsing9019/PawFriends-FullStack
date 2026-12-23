import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { isEmail } from '../rules'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { usePageTitle } from '../components/PageTitle'
import Icon from '../components/Icon'
import { useBusy } from '../components/core/useBusy'
import { rememberVerify, recallVerify, forgetVerify } from '../components/core/verifyStore'

// Step 2 of register: type the 6-digit code from the email
export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const [known] = useState(() => (location.state?.email ? location.state : recallVerify()));   // from Register / Login, or saved
  const [email, setEmail] = useState(known?.email || '');
  const [message, setMessage] = useState(known?.message || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  const [sending, runSend] = useBusy();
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
    run(async () => {
      try {
        const data = await api('/auth/verify-email', { method: 'POST', body: { email: email.trim(), code } });
        forgetVerify();
        login(data);
        toast.show('Email verified. Welcome, ' + data.user.name.split(' ')[0] + '!');
        // replace: Back does not return to this used-up code page
        navigate(location.state?.from || '/dashboard', { replace: true });
      } catch (err) {
        setError(err.message);
      }
    });
  }

  function resend() {
    setError('');
    if (!isEmail(email)) { setError('Please enter your email first'); return; }
    runSend(async () => {
      try {
        const data = await api('/auth/resend-code', { method: 'POST', body: { email: email.trim() } });
        rememberVerify(email.trim(), data.message);
        setMessage(data.message);
        toast.show(data.message);
        setWait(60);
      } catch (err) {
        setError(err.message);
      }
    });
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100 text-center">
        <div style={{ fontSize: 44 }} className="text-primary"><Icon name="mail" /></div>
        <h1 className="h3 mb-1">Check your email</h1>
        <p className="text-muted small">{message || 'Enter the 6-digit code we sent you.'}</p>
        {known?.email && <p className="small mb-3">Code sent to <b>{known.email}</b></p>}
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={verify}>
          {!known?.email &&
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
            : <button type="button" className="btn btn-link btn-sm p-0" onClick={resend} disabled={sending}>{sending ? 'Sending...' : 'Send again'}</button>}
        </p>
        <p className="small text-muted mb-0">Check the spam folder too. <NavLink to="/login">Back to login</NavLink></p>
      </div>
    </div>
  )
}
