import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { api } from '../api'
import { useAuth } from '../auth'
import PageTitle from '../components/PageTitle'

export default function Contact() {
  const { user } = useAuth();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '' } });
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  async function send(form) {
    setError('');
    try {
      const d = await api('/contact', { method: 'POST', body: form });
      setDone(d.message);
      reset({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="container">
      <PageTitle title="Contact us" text="Questions about a pet or adoption? Write to us." />
      <div className="row g-4">
        <div className="col-md-5">
          <div className="pf-box mb-3">
            <h5>Paw Friends Shelter</h5>
            <p className="mb-1">📍 Shelter Road, Badlapur, Mumbai 421503</p>
            <p className="mb-1">📞 +91 98765 43200</p>
            <p className="mb-1">✉️ hello@pawfriends.in</p>
            <p className="mb-0">🕘 Mon–Sat, 9 am to 6 pm</p>
          </div>
          <iframe className="pf-map" title="map" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=73.21%2C19.13%2C73.27%2C19.18&layer=mapnik"></iframe>
        </div>
        <div className="col-md-7">
          <form onSubmit={handleSubmit(send)} className="pf-box">
            {done && <div className="alert alert-success">{done}</div>}
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <div className="row g-2">
              <div className="col-md-6"><label className="form-label">Name</label><input className="form-control" {...register('name', { required: 'Please enter your name' })} />{errors.name && <small className="text-danger">{errors.name.message}</small>}</div>
              <div className="col-md-6"><label className="form-label">Email</label><input type="email" className="form-control" {...register('email', { required: 'Please enter your email' })} />{errors.email && <small className="text-danger">{errors.email.message}</small>}</div>
              <div className="col-12"><label className="form-label">Subject</label><input className="form-control" {...register('subject', { required: 'Please enter a subject' })} />{errors.subject && <small className="text-danger">{errors.subject.message}</small>}</div>
              <div className="col-12"><label className="form-label">Message</label><textarea className="form-control" rows={5} {...register('message', { required: 'Please write your message' })} />{errors.message && <small className="text-danger">{errors.message.message}</small>}</div>
            </div>
            <button className="btn btn-primary mt-3">Send message</button>
          </form>
        </div>
      </div>
    </div>
  )
}
