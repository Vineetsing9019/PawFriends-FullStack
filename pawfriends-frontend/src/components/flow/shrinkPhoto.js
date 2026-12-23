// Phone photos are often 8 to 12 MB; the server takes at most 5 MB.
// Before uploading, the browser ALWAYS draws the photo again on a canvas (longest side 1600px) and saves
// it as a new JPEG. The new file has only the picture: the hidden EXIF data of the camera, with the GPS
// place where the photo was taken (often the family's home), is not copied.
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_SIDE = 1600;
const QUALITY = 0.85;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This photo could not be opened. Please try another one.')); };
    img.src = url;
  });
}

// Returns a new JPEG File ready to upload. The original file is never sent.
export async function shrinkPhoto(file) {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Please choose a JPG, PNG or WEBP photo.');
  const img = await loadImage(file);
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h) throw new Error('This photo could not be opened. Please try another one.');
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This photo could not be prepared on this phone. Please try another photo.');
  ctx.fillStyle = '#fff';                                         // PNGs with see-through parts get a white back
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', QUALITY));
  // no fallback to the original file: it could carry the GPS location
  if (!blob) throw new Error('This photo could not be prepared on this phone. Please try another photo.');
  return new File([blob], (file.name.replace(/\.[^.]+$/, '') || 'photo') + '.jpg', { type: 'image/jpeg' });
}
