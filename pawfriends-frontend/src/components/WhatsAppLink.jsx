import Icon from './Icon'
import { appShareText, siteLink, waShare, APP_SHARE_TEXT } from '../whatsapp'

// Every WhatsApp button on the site: an outlined green link with the WhatsApp icon, 44px tall, opening in a
// new tab. It is never the page's main button. No href (no number, nothing to send) = nothing is drawn.
//   <WhatsAppLink href={waShare(text)}>Share on WhatsApp</WhatsAppLink>
export default function WhatsAppLink({ href, children, className = '', ...rest }) {
  if (!href) return null;
  return (
    <a className={'btn btn-outline-success btn-sm pf-wa ' + className} href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      <Icon name="whatsapp" /> <span>{children}</span>
    </a>
  )
}

// "Tell a friend about Animal Haven": the phone's own share sheet when it has one, else WhatsApp
export function TellAFriend({ className = '' }) {
  function share(e) {
    if (!navigator.share) return;          // the link opens WhatsApp
    e.preventDefault();
    navigator.share({ title: 'Animal Haven', text: APP_SHARE_TEXT, url: siteLink() }).catch(() => {});
  }
  return <WhatsAppLink href={waShare(appShareText())} onClick={share} className={className}>Tell a friend about Animal Haven</WhatsAppLink>;
}
