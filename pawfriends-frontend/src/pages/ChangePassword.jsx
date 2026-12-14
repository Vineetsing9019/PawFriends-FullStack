import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../toast'
import { PASSWORD } from '../rules'

export default function ChangePassword() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function save(form) {
    setError('');
    try {
      const d = await api('/me/password', { method: 'PUT', body: { oldPassword: form.oldPassword, newPassword: form.newPassword } });
      toast.show(d.message);
      navigate('/profile');
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="container d-flex justify-content-center mt-5">
      <div className="pf-form-box w-100">
        <h3 className="text-center mb-3">Change password</h3>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        <form onSubmit={handleSubmit(save)}>
          <div className="mb-3"><label className="form-label">Current password</label><input type="password" className="form-control" {...register('oldPassword', { required: 'Please enter your current password' })} />{errors.oldPassword && <small className="text-danger">{errors.oldPassword.message}</small>}</div>
          <div className="mb-3"><label className="form-label">New password</label><input type="password" className="form-control" {...register('newPassword', { ...PASSWORD, validate: v => v !== watch('oldPassword') || 'The new password must be different from the current one' })} />{errors.newPassword && <small className="text-danger">{errors.newPassword.message}</small>}</div>
          <div className="mb-3"><label className="form-label">Confirm new password</label><input type="password" className="form-control" {...register('confirm', { validate: v => v === watch('newPassword') || 'Passwords do not match' })} />{errors.confirm && <small className="text-danger">{errors.confirm.message}</small>}</div>
          <button className="btn btn-primary w-100">Save new password</button>
        </form>
      </div>
    </div>
  )
}
