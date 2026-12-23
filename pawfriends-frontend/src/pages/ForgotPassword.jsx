import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { isEmail } from '../rules'
import { usePageTitle } from '../components/PageTitle'
import { useBusy } from '../components/core/useBusy'

// Step 1 of forgot password: ask for the email, the API sends a reset code
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  const navigate = useNavigate();
  usePageTitle('Forgot password');

  async function send(e) {
    e.preventDefault();
    setError('');
    if (!isEmail(email)) { setError('Please enter a valid email, like name@gmail.com'); return; }
    run(async () => {
      try {
        const data = await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() } });
        navigate('/reset-password', { state: { email: email.trim(), message: data.message } });
      } catch (err) {
        setError(err.message);
      }
    });
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h1 className="h3 text-center mb-1">Forgot password?</h1>
        <p className="text-center text-muted small mb-3">Enter your email and we will send you a reset code</p>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={send}>
          <label className="form-label" htmlFor="forgot-email">Email</label>
          <input id="forgot-email" type="email" autoComplete="email" className="form-control mb-3" placeholder="name@gmail.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Sending...' : 'Send reset code'}</button>
        </form>
        <p className="text-center small mt-3 mb-0"><NavLink to="/login">Back to login</NavLink></p>
      </div>
    </div>
  )
}
