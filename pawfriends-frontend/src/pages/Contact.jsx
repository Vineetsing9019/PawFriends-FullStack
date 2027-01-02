import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { api } from '../api'
import { useAuth } from '../auth'
import PageTitle from '../components/PageTitle'
import Icon from '../components/Icon'
import { NAME, EMAIL, text } from '../rules'
import { useBusy } from '../components/core/useBusy'
import WhatsAppLink from '../components/WhatsAppLink'
import { supportChat } from '../whatsapp'

export default function Contact() {
  const { user } = useAuth();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '' } });
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, run] = useBusy();

  // one message per tap: a second tap while the first is being sent is ignored
  const send = form => run(async () => {
    setError('');
    setDone('');
    try {
      const d = await api('/contact', { method: 'POST', body: form });
      setDone(d.message);
      reset({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
    } catch (e) { setError(e.message); }
  });

  return (
    <div className="container">
      <PageTitle title="Contact us" text="Questions about a pet or adoption? Write to us." />
      <div className="row g-4">
        <div className="col-md-5">
          <div className="pf-box mb-3">
            <h2 className="h5">Animal Haven Shelter</h2>
            <p className="mb-1 d-flex gap-2"><Icon name="geo" className="mt-1" /> Shelter Road, Badlapur, Thane, Maharashtra 421503</p>
            <p className="mb-0 d-flex align-items-center gap-2"><Icon name="phone" /> <a className="pf-tap" href="tel:+919876543200">+91 98765 43200</a></p>
            <p className="mb-0 d-flex align-items-center gap-2"><Icon name="mail" /> <a className="pf-tap" href="mailto:hello@pawfriends.in">hello@pawfriends.in</a></p>
            <p className="mb-0 d-flex gap-2"><Icon name="clock" className="mt-1" /> Mon–Sat, 9 am to 6 pm</p>
            {/* only when the build has a number (VITE_SUPPORT_WHATSAPP); without one nothing shows */}
            <WhatsAppLink className="mt-3" href={supportChat()}>Chat with us on WhatsApp</WhatsAppLink>
          </div>
          <iframe className="pf-map" title="Map of the Animal Haven shelter" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=73.21%2C19.13%2C73.27%2C19.18&layer=mapnik"></iframe>
        </div>
        <div className="col-md-7">
          <form onSubmit={handleSubmit(send)} className="pf-box">
            {done && <div className="alert alert-success" role="status">{done}</div>}
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <div className="row g-2">
              <div className="col-md-6"><label className="form-label" htmlFor="c-name">Name</label><input id="c-name" autoComplete="name" className="form-control" {...register('name', NAME)} />{errors.name && <small className="text-danger">{errors.name.message}</small>}</div>
              <div className="col-md-6"><label className="form-label" htmlFor="c-email">Email</label><input id="c-email" autoComplete="email" type="email" className="form-control" {...register('email', EMAIL)} />{errors.email && <small className="text-danger">{errors.email.message}</small>}</div>
              <div className="col-12"><label className="form-label" htmlFor="c-subject">Subject</label><input id="c-subject" className="form-control" {...register('subject', text('subject', 3, 100))} />{errors.subject && <small className="text-danger">{errors.subject.message}</small>}</div>
              <div className="col-12"><label className="form-label" htmlFor="c-message">Message</label><textarea id="c-message" className="form-control" rows={5} {...register('message', text('message', 10, 1000))} />{errors.message && <small className="text-danger">{errors.message.message}</small>}</div>
            </div>
            <button className="btn btn-primary mt-3" disabled={busy}>{busy ? 'Sending...' : 'Send message'}</button>
          </form>
        </div>
      </div>
    </div>
  )
}
