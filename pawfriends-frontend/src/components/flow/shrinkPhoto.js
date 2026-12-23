// Phone photos are often 8 to 12 MB; the server takes at most 5 MB.
// Before uploading, the browser draws the photo smaller (longest side 1600px) and saves it as a JPEG.
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_SIDE = 1600;
const QUALITY = 0.82;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This photo could not be opened. Please try another one.')); };
    img.src = url;
  });
}

// Returns a File ready to upload (the same file when it is already small)
export async function shrinkPhoto(file) {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Please choose a JPG, PNG or WEBP photo.');
  const img = await loadImage(file);
  const w = img.naturalWidth, h = img.naturalHeight;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  if (scale === 1 && file.size <= 1024 * 1024) return file;     // already small: send as it is

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';                                         // PNGs with see-through parts get a white back
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', QUALITY));
  if (!blob) return file;
  const small = blob.size < file.size ? blob : file;
  if (small === file) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}
