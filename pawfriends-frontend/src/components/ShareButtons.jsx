import { BASE } from '../api'
import { useToast } from '../toast'

// Share a pet with friends: WhatsApp, copy link, or the phone's share sheet
export default function ShareButtons({ pet }) {
  const toast = useToast();
  const link = window.location.origin + BASE + 'pets/' + pet.id;
  const text = `🐾 Meet ${pet.name}, a ${pet.age} old ${pet.breed} in ${pet.city} looking for a loving home. Adoption is FREE on Paw Friends: ${link}`;

  function copy() {
    navigator.clipboard.writeText(link).then(() => toast.show('Link copied'));
  }

  function nativeShare() {
    navigator.share({ title: 'Adopt ' + pet.name, text, url: link }).catch(() => {});
  }

  return (
    <div className="d-flex flex-wrap gap-2 align-items-center">
      <span className="small text-muted me-1">Share:</span>
      <a className="btn btn-success btn-sm" target="_blank" rel="noreferrer"
        href={'https://wa.me/?text=' + encodeURIComponent(text)}>
        WhatsApp
      </a>
      <button className="btn btn-outline-secondary btn-sm" onClick={copy}>Copy link</button>
      {navigator.share && <button className="btn btn-outline-secondary btn-sm" onClick={nativeShare}>More…</button>}
    </div>
  )
}
