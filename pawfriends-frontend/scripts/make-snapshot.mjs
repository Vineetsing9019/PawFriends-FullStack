// Writes public/snapshot.json: the copy of the public pet data the site shows when the free server is
// asleep, and the list scripts/prerender-pets.mjs makes the link-preview pages from.
// Run it after the sample data (DemoData.java) changes, with a freshly started API (demo profile):
//   npm run snapshot                                        (reads http://localhost:8085)
//   VITE_API_URL=https://... npm run snapshot               (reads another server)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = (process.env.VITE_API_URL || 'http://localhost:8085') + '/api';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'snapshot.json');

async function get(url) {
  const r = await fetch(API + url);
  if (!r.ok) throw new Error(url + ' answered ' + r.status);
  return r.json();
}

const snapshot = {};
for (const url of ['/pets', '/pets/adopted', '/pets/cities', '/categories', '/stats', '/stories']) snapshot[url] = await get(url);
for (const pet of snapshot['/pets']) snapshot['/pets/' + pet.id] = pet;

fs.writeFileSync(file, JSON.stringify(snapshot));
console.log(`snapshot: ${snapshot['/pets'].length} pets, ${snapshot['/categories'].length} types`);
