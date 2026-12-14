import { useState } from 'react'
import { imageUrl } from '../api'

// A pet photo in a fixed frame.
// Wide photos fill the frame. Tall photos (most phone uploads) are shown whole, so a head or
// tail is never cut off, on a soft blurred copy of the same photo instead of empty bars.
export default function PetPhoto({ image, alt, className = '', height }) {
  const [tall, setTall] = useState(false);
  const src = imageUrl(image);

  function measure(e) {
    const img = e.currentTarget;
    setTall(img.naturalHeight > img.naturalWidth * 1.1);
  }

  return (
    <div className={'pf-photo ' + (tall ? 'tall ' : '') + className}
      style={{ '--pf-photo': `url("${src}")`, ...(height ? { height } : {}) }}>
      <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={measure} />
    </div>
  )
}
