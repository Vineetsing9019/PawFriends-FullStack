// Runs after "vite build". GitHub Pages can only send files, so a shared pet link
// (…/pets/7) would normally get the 404 page and no preview. This writes one small copy of
// index.html per pet in public/snapshot.json, with that pet's title, text and photo in the
// og/twitter tags, so WhatsApp and others show the pet, and the page answers 200.
// It also writes dist/sitemap.xml.
//   node scripts/prerender-pets.mjs        (npm run build:pages does build + this)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE = (process.env.VITE_SITE_URL || 'https://vineetsing9019.github.io/PawFriends-FullStack/').replace(/\/?$/, '/');
const API = process.env.VITE_API_URL || 'https://pawfriends-demo-api.onrender.com';

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const snapshot = JSON.parse(fs.readFileSync(path.join(root, 'public', 'snapshot.json'), 'utf8'));

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function photo(image) {
  if (!image) return SITE + 'images/og.jpg';
  if (/^https?:/.test(image)) return image;
  if (image.startsWith('/uploads')) return API + image;
  return SITE + 'images/' + image.replace(/^\/?images\//, '');
}

// replace the content="" of one meta tag, or the <title>
function setMeta(page, attr, name, value) {
  const re = new RegExp(`(<meta ${attr}="${name}" content=")[^"]*(")`);
  if (!re.test(page)) throw new Error('index.html has no meta ' + name);
  return page.replace(re, `$1${esc(value)}$2`);
}

const pets = Object.entries(snapshot)
  .filter(([key]) => /^\/pets\/\d+$/.test(key))
  .map(([, pet]) => pet)
  .filter(p => p && (p.status === 'AVAILABLE' || p.status === 'ADOPTED'));

for (const p of pets) {
  const url = SITE + 'pets/' + p.id;
  const kind = [p.breed, p.category?.name].filter(Boolean).join(' · ');
  const title = p.status === 'ADOPTED' ? `${p.name} found a home · Animal Haven` : `Adopt ${p.name} · Animal Haven`;
  const facts = [kind, p.age, p.gender, p.city].filter(Boolean).join(', ');
  const text = (p.status === 'ADOPTED' ? `${p.name} was adopted for free. ` : `${p.name} is looking for a loving home. `) +
    (facts ? facts + '. ' : '') + 'Adoption is free on Animal Haven.';
  let page = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  page = setMeta(page, 'name', 'description', text);
  page = setMeta(page, 'property', 'og:type', 'article');
  page = setMeta(page, 'property', 'og:title', title);
  page = setMeta(page, 'property', 'og:description', text);
  page = setMeta(page, 'property', 'og:url', url);
  page = setMeta(page, 'property', 'og:image', photo(p.imageUrl));
  page = setMeta(page, 'property', 'og:image:alt', `Photo of ${p.name}`);
  page = setMeta(page, 'name', 'twitter:title', title);
  page = setMeta(page, 'name', 'twitter:description', text);
  page = setMeta(page, 'name', 'twitter:image', photo(p.imageUrl));
  // the photo is not 1200x630: drop the fixed size so apps measure it themselves
  page = page.replace(/\s*<meta property="og:image:(width|height)" content="\d+" \/>/g, '');
  page = page.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  // /pets/7 -> pets/7.html, /pets/7/ -> pets/7/index.html (GitHub Pages serves either with 200)
  fs.mkdirSync(path.join(dist, 'pets', String(p.id)), { recursive: true });
  fs.writeFileSync(path.join(dist, 'pets', p.id + '.html'), page);
  fs.writeFileSync(path.join(dist, 'pets', String(p.id), 'index.html'), page);
}

// the pet list itself: /pets must not fall into the 'pets' folder made above
const list = html.replace(/<title>[^<]*<\/title>/, '<title>Adopt a pet · Animal Haven</title>')
  .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}pets$2`);
fs.writeFileSync(path.join(dist, 'pets.html'), list);
fs.writeFileSync(path.join(dist, 'pets', 'index.html'), list);

const pages = ['', 'pets', 'adopted', 'stories', 'how-it-works', 'care-tips', 'faq', 'about', 'contact', 'rehome', 'privacy'];
const today = new Date().toISOString().slice(0, 10);
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  [...pages.map(p => SITE + p), ...pets.map(p => SITE + 'pets/' + p.id)]
    .map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap);

// GitHub Pages sends 404.html for every other link (e.g. /my-requests): the app then opens the right page
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));

console.log(`prerender: ${pets.length} pet pages, sitemap with ${pages.length + pets.length} links, 404.html`);
