import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import PageTitle, { usePageTitle } from '../components/PageTitle'
import { TellAFriend } from '../components/WhatsAppLink'
import { useAuth } from '../auth'

// The simple text pages, all in one file

export function About() {
  return (
    <div className="container">
      <PageTitle tabTitle="About us" title="About Animal Haven" />
      <div className="row g-4">
        <div className="col-md-7">
          <div className="pf-box">
            <p>Animal Haven is a <b>free animal adoption website</b>. We rescue abandoned and injured animals, nurse them back to health, and find them loving homes.</p>
            <p>We never charge for an adoption. We only ask that you give the animal a safe home, food, love and regular vet visits.</p>
            <h5 className="mt-4">What we do</h5>
            <ul>
              <li>Rescue dogs, cats, birds, rabbits and farm animals.</li>
              <li>Give every shelter animal a vet check before adoption. Each pet's page says if it is vaccinated and neutered.</li>
              <li>Check every adoption request so each pet goes to the right family.</li>
              <li>Help families who can no longer keep their pet to rehome it safely.</li>
            </ul>
            <h5 className="mt-4">Your safety</h5>
            <ul>
              <li>Adoption is always free. Never pay anyone for a pet, a booking or transport.</li>
              <li>Your phone number and address are seen only by the shelter team. When the shelter approves a request for a pet listed by its owner, the owner and the adopter see each other's mobile number, to plan the hand-over. Nobody else does.</li>
              <li>Every listing from a pet owner is checked by our team before it is shown.</li>
            </ul>
            <h5 className="mt-4">About this website</h5>
            <p className="mb-0">Animal Haven is a free demo project built by Vineetsing Girase with React and Spring Boot. The pets, people and stories on the online demo are sample data, and it resets from time to time. The code is open on <a href="https://github.com/Vineetsing9019/Animal-Haven" target="_blank" rel="noreferrer">GitHub</a>.</p>
          </div>
        </div>
        <div className="col-md-5">
          <div className="pf-box text-center mb-3"><div style={{ fontSize: 48 }}>🐾</div><h5>Adopt, don't shop</h5><p className="text-muted small mb-0">Every adoption makes space for one more rescue.</p></div>
          <NavLink to="/pets" className="btn btn-warning w-100 fw-semibold">See the pets</NavLink>
          <TellAFriend className="w-100 mt-2" />
        </div>
      </div>
    </div>
  )
}

export function HowItWorks() {
  const { isAdmin } = useAuth()
  const steps = [
    ['Create an account', 'Register with your email. We send a 6-digit code to make sure the email is really yours.'],
    ['Find a pet', 'Browse by type and gender. Tap the heart to save your favourites and share pets with friends on WhatsApp.'],
    ['Send a request', 'Tell us about your home, your experience and why you chose this pet. You can have up to 3 open requests.'],
    ['We check', 'Our team reads every request. If several people asked for the same pet, we pick the best home. You get our answer by email and in the app.'],
    ['Meet and take home', 'If it looks like a good match, we book a visit so you can meet the pet. After we approve, you take them home. Adoption is free.'],
    ['Share your story', 'Once settled, write a happy story so others are inspired to adopt.'],
  ];
  return (
    <div className="container">
      <PageTitle title="How adoption works" text="Six simple steps." />
      <div className="row g-3">
        {steps.map(([t, d], i) =>
          <div key={i} className="col-md-6 col-lg-4"><div className="pf-step h-100"><b>{i + 1}. {t}</b><p>{d}</p></div></div>)}
      </div>
      {!isAdmin && <div className="text-center mt-4"><NavLink to="/pets" className="btn btn-warning fw-semibold">Start now</NavLink></div>}
    </div>
  )
}

export function CareTips() {
  const tips = [
    ['🐶', 'Dogs', ['Two walks a day, more for big breeds.', 'Vaccines: first at 6–8 weeks, booster every year.', 'Never leave a dog in a parked car.', 'Deworm every 3 months.']],
    ['🐱', 'Cats', ['Keep the litter tray clean every day.', 'Cats need scratching posts, or they use your sofa.', 'Indoor cats live longer: fit nets on the windows.', 'Fresh water in a wide bowl.']],
    ['🦜', 'Birds', ['The cage should let the bird stretch both wings.', 'Fresh fruit and vegetables daily, never avocado or chocolate.', 'Cover the cage at night so the bird sleeps.', 'Let them fly in a closed room every day.']],
    ['🐰', 'Rabbits', ['Hay is 80% of the diet.', 'Rabbits chew wires: cover them.', 'Keep them cool, above 28°C is dangerous.', 'They need a friend: adopt in pairs if you can.']],
    ['🐄', 'Cows', ['Shade, clean water and space to walk.', 'Green fodder plus dry fodder every day.', 'Deworm and vaccinate with your local vet.', 'Clean the shed daily to avoid foot problems.']],
  ];
  return (
    <div className="container pb-5">
      <PageTitle title="Pet care tips" text="Simple basics to keep your new friend happy and healthy." />
      <div className="row g-3 g-lg-4">
        {tips.map(([icon, name, list]) =>
          <div key={name} className="col-md-6 col-lg-4">
            <div className="card border-0 shadow-sm h-100 rounded-4">
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span className="pf-care-icon d-inline-flex align-items-center justify-content-center rounded-circle"
                    style={{ width: 48, height: 48, fontSize: 26, background: '#eef4ff' }}>{icon}</span>
                  <h5 className="mb-0 fw-bold">{name}</h5>
                </div>
                <ul className="list-unstyled small mb-0 d-grid gap-2">
                  {list.map(l =>
                    <li key={l} className="d-flex gap-2">
                      <span aria-hidden="true" style={{ color: '#2563eb', fontWeight: 700 }}>✓</span>
                      <span>{l}</span>
                    </li>)}
                </ul>
              </div>
            </div>
          </div>)}
      </div>
      <div className="text-center mt-4 p-4 rounded-4" style={{ background: '#eef4ff' }}>
        <p className="h5 mb-2">Ready to give one of them a home?</p>
        <p className="text-muted mb-3">Every adoption at Animal Haven is free.</p>
        <NavLink to="/pets" className="btn btn-warning fw-semibold px-4">Adopt a pet</NavLink>
      </div>
    </div>
  )
}

export function Faq() {
  const faqs = [
    ['Is adoption really free?', 'Yes. We never charge any fee. We only check that the pet goes to a good home.'],
    ['Why do I need to verify my email?', 'So we can reach you about your request, and so nobody can register with your email.'],
    ['What does "already requested" mean on a pet?', 'Someone else has already sent a request for that pet. You can still request it: the shelter chooses the best home.'],
    ['How long does approval take?', 'We usually answer within 3 days. You get an email and a notification in the app.'],
    ['Can I cancel a request?', 'Yes, from My Requests, as long as the shelter has not approved or rejected it.'],
    ['Can I list my own pet?', 'Yes, use "Give a Pet" in the menu. Our team reviews it before it shows on the site.'],
    ['What if I forget my password?', 'Click "Forgot password" on the login page. We email you a reset code.'],
    ['Can I visit the pet before adopting?', 'Yes. If your request looks like a good match, the shelter books a visit so you can meet the pet before the final answer.'],
  ];
  const [open, setOpen] = useState(0);   // the question that is open (one at a time; tap it again to close)
  return (
    <div className="container">
      <PageTitle title="Frequently asked questions" />
      <div className="accordion" id="faq">
        {faqs.map(([q, a], i) =>
          <div key={i} className="accordion-item">
            <h2 className="accordion-header"><button type="button" className={'accordion-button ' + (open === i ? '' : 'collapsed')} aria-expanded={open === i} aria-controls={'f' + i} onClick={() => setOpen(open === i ? -1 : i)}>{q}</button></h2>
            <div id={'f' + i} className={'accordion-collapse collapse ' + (open === i ? 'show' : '')}><div className="accordion-body">{a}</div></div>
          </div>)}
      </div>
    </div>
  )
}

export function Privacy() {
  return (
    <div className="container">
      <PageTitle title="Privacy policy" />
      <div className="pf-box">
        <p>We keep only what we need to arrange adoptions: your name, email, mobile, city, address (if you give one) and the requests you send.</p>
        <ul>
          <li>Your email is used for the verification code, password reset and updates on your requests.</li>
          <li>Your mobile is shared only with our shelter team to arrange the pick-up. One exception: when a request for a pet listed by its owner is approved, the owner and the adopter see each other's mobile, so they can call or WhatsApp to plan the hand-over.</li>
          <li>Passwords are stored encrypted. We cannot see them.</li>
          <li>"Use my live location" is optional. Your browser asks you first. The location is sent once to a free lookup service (BigDataCloud) to find the city name. Only the city name goes into the form; we do not save your exact location.</li>
          <li>We never sell or share your details with anyone else.</li>
          <li>You can delete your account and all its data yourself, from <NavLink to="/profile">My profile</NavLink>.</li>
        </ul>
      </div>
    </div>
  )
}

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="container text-center py-5">
      <div style={{ fontSize: 64 }}>🐾</div>
      <h1 className="h2">Page not found</h1>
      <p className="text-muted">This page ran away. Let's go home.</p>
      <NavLink to="/" className="btn btn-primary">Home</NavLink>
    </div>
  )
}
