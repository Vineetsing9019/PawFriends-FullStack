import { useState } from 'react'
import { BASE } from '../api'
import { useToast } from '../toast'
import Icon from './Icon'

// "2 years" -> "2-year-old", "6 months" -> "6-month-old", anything else -> "<age> old"
function ageWords(age) {
  const m = /^(\d+)\s*(year|yr|month|week|day)s?$/i.exec((age || '').trim());
  if (m) return m[1] + '-' + (m[2].toLowerCase() === 'yr' ? 'year' : m[2].toLowerCase()) + '-old';
  return '';   // "Adult", "Young"…: leave it out rather than say "Adult old"
}

// "Meet Bella, a 2-year-old Labrador in Thane, looking for a loving home." Parts that are missing are left out.
export function shareText(pet) {
  const kind = pet.breed || pet.category?.name;
  const age = ageWords(pet.age);
  const who = age ? age + ' ' + (kind || 'pet') : kind;
  let line = 'Meet ' + pet.name;
  if (who) line += ', ' + (/^(8|11-|18-|[aeiou])/i.test(who) ? 'an ' : 'a ') + who;
  if (pet.city) line += ' in ' + pet.city;
  return line + ', looking for a loving home. Adoption is FREE on Paw Friends:';
}

// Share a pet with friends: WhatsApp, copy link, or the phone's share sheet
export default function ShareButtons({ pet }) {
  const toast = useToast();
  const [showLink, setShowLink] = useState(false);
  const link = window.location.origin + BASE + 'pets/' + pet.id;
  const text = shareText(pet) + ' ' + link;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.show('Link copied');
    } catch {
      setShowLink(true);   // clipboard blocked (old browser, no https): show the link to copy by hand
    }
  }

  function nativeShare() {
    navigator.share({ title: 'Adopt ' + pet.name, text: shareText(pet), url: link }).catch(() => {});
  }

  return (
    <div>
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <span className="small text-muted me-1">Share:</span>
        <a className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1" target="_blank" rel="noreferrer"
          href={'https://wa.me/?text=' + encodeURIComponent(text)}>
          <Icon name="whatsapp" /> WhatsApp
        </a>
        <button type="button" className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1" onClick={copy}><Icon name="link" /> Copy link</button>
        {navigator.share && <button type="button" className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1" onClick={nativeShare}><Icon name="share" /> More…</button>}
      </div>
      {showLink &&
        <div className="mt-2">
          <label htmlFor="share-link" className="form-label small mb-1">Copy this link:</label>
          <input id="share-link" className="form-control form-control-sm" readOnly value={link} autoFocus onFocus={e => e.target.select()} />
        </div>}
    </div>
  )
}
