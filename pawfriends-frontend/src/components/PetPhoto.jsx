import { useState } from 'react'
import { imageUrl, sampleWebp, BASE } from '../api'

// A pet photo in a fixed frame.
// Wide photos fill the frame. Tall photos (most phone uploads) are shown whole, so a head or
// tail is never cut off, on a soft blurred copy of the same photo instead of empty bars.
// Sample photos (bella.jpg) come as small WebP files (300 / 600 px) with the jpg as a fallback;
// uploaded photos are shown as they are.
export default function PetPhoto({ image, alt, className = '', height, sizes, eager = false }) {
  const [tall, setTall] = useState(false);
  const [webpFailed, setWebpFailed] = useState(false);
  const [broken, setBroken] = useState(false);   // a dead link shows the paw placeholder, never the browser's broken icon
  const src = broken ? BASE + 'images/no-photo.svg' : imageUrl(image);
  const webp = webpFailed || broken ? null : sampleWebp(image);
  const big = className.includes('pf-photo-detail') || height;
  const size = sizes || (big ? '(max-width: 767px) 100vw, 600px' : '(max-width: 575px) 50vw, (max-width: 991px) 33vw, 300px');

  function measure(e) {
    const img = e.currentTarget;
    setTall(img.naturalHeight > img.naturalWidth * 1.1);
  }

  const img = <img src={src} alt={alt} width={600} height={400} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async"
    onLoad={measure} onError={() => webp ? setWebpFailed(true) : setBroken(true)} />;

  return (
    <div className={'pf-photo ' + (tall ? 'tall ' : '') + className}
      style={{ ...(tall ? { '--pf-photo': `url("${webp ? webp[300] : src}")` } : {}), ...(height ? { height } : {}) }}>
      {webp
        ? <picture>
          <source type="image/webp" srcSet={`${webp[300]} 300w, ${webp[600]} 600w`} sizes={size} />
          {img}
        </picture>
        : img}
    </div>
  )
}
