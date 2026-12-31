// "Use my live location": the browser's own Geolocation API gives the latitude and longitude (it asks the
// person first), then a free service with no key turns them into a city name.
// Typing the city by hand always works: every failure here only shows a short message under the box.

const LOOKUP = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

// what a city box accepts (the same rule as CITY in rules.js): letters, spaces, . ' - and 2 to 30 characters
const CITY_OK = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]{1,29}$/u;

// "Navi Mumbai (Thane)" -> "Navi Mumbai". null when it is not a name the form would accept.
export function cleanCity(name) {
  const city = String(name || '').replace(/\(.*?\)/g, ' ').replace(/[^\p{L}\p{M} .'’-]/gu, ' ').replace(/\s+/g, ' ').trim();
  return CITY_OK.test(city) ? city : null;
}

// The first usable name in the service's answer: the city, else the locality, else the district
export function cityFromAnswer(answer) {
  const a = answer || {};
  const district = (a.localityInfo?.administrative || []).filter(x => x.adminLevel >= 5).map(x => x.name);
  for (const name of [a.city, a.locality, ...district.reverse()]) {
    const city = cleanCity(name);
    if (city) return city;
  }
  return null;
}

function position() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60 * 1000 });
  });
}

// Distance between two points on the Earth in km (the Haversine formula)
export function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = d => d * Math.PI / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Resolves with { city, latitude, longitude }. Rejects with an Error whose message can be shown as it is.
export async function findMyCity() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) throw new Error('This browser cannot share a location. Please type your city.');
  let place;
  try {
    place = await position();
  } catch (e) {
    if (e && e.code === 1) throw new Error('Location is turned off for this site. Please type your city.');
    if (e && e.code === 3) throw new Error('Finding your location took too long. Please type your city.');
    throw new Error('We could not find your location. Please type your city.');
  }
  const { latitude, longitude } = place.coords;
  let answer;
  try {
    const res = await fetch(LOOKUP + '?latitude=' + latitude + '&longitude=' + longitude + '&localityLanguage=en');
    if (!res.ok) throw new Error('lookup');
    answer = await res.json();
  } catch {
    throw new Error('We found your location but not the city name. Please type your city.');
  }
  const city = cityFromAnswer(answer);
  if (!city) throw new Error('We could not name your city. Please type it.');
  return { city, latitude, longitude };
}
