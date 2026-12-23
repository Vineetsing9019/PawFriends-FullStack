// Bootstrap Icons as inline SVG: only the icons used here end up in the app (no 130 kB icon font)
import bell from 'bootstrap-icons/icons/bell.svg?raw'
import geo from 'bootstrap-icons/icons/geo-alt.svg?raw'
import phone from 'bootstrap-icons/icons/telephone.svg?raw'
import mail from 'bootstrap-icons/icons/envelope.svg?raw'
import clock from 'bootstrap-icons/icons/clock.svg?raw'
import person from 'bootstrap-icons/icons/person-circle.svg?raw'
import heart from 'bootstrap-icons/icons/heart.svg?raw'
import heartFill from 'bootstrap-icons/icons/heart-fill.svg?raw'
import whatsapp from 'bootstrap-icons/icons/whatsapp.svg?raw'
import link from 'bootstrap-icons/icons/link-45deg.svg?raw'
import share from 'bootstrap-icons/icons/share.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import logout from 'bootstrap-icons/icons/box-arrow-right.svg?raw'
import hourglass from 'bootstrap-icons/icons/hourglass-split.svg?raw'
import github from 'bootstrap-icons/icons/github.svg?raw'

import home from 'bootstrap-icons/icons/house-door.svg?raw'
import requests from 'bootstrap-icons/icons/card-checklist.svg?raw'
import stories from 'bootstrap-icons/icons/chat-heart.svg?raw'
import login from 'bootstrap-icons/icons/box-arrow-in-right.svg?raw'
import admin from 'bootstrap-icons/icons/speedometer2.svg?raw'

const ICONS = { home, requests, stories, login, admin, bell, geo, phone, mail, clock, person, heart, heartFill, whatsapp, link, share, search, logout, hourglass, github };

// <Icon name="bell" />  (1em, takes the text colour)
export default function Icon({ name, className = '', label }) {
  const svg = ICONS[name].replace(/width="16" height="16"/, 'width="1em" height="1em"');
  return <span className={'pf-icon ' + className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    dangerouslySetInnerHTML={{ __html: svg }} />;
}
