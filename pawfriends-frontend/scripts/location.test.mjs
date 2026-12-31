// npm test: the "Use my live location" helpers (no network, no browser)
import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanCity, cityFromAnswer, distanceKm, findMyCity } from '../src/location.js'

test('a city name the form accepts', () => {
  assert.equal(cleanCity('Mumbai'), 'Mumbai');
  assert.equal(cleanCity('  Navi Mumbai (Thane) '), 'Navi Mumbai');
  assert.equal(cleanCity('Pimpri-Chinchwad'), 'Pimpri-Chinchwad');
  assert.equal(cleanCity('पुणे'), 'पुणे');
  assert.equal(cleanCity(''), null);
  assert.equal(cleanCity('12345'), null);
  assert.equal(cleanCity('A'), null);
  assert.equal(cleanCity('x'.repeat(40)), null);
});

test('the city comes first, then the locality, then the district', () => {
  assert.equal(cityFromAnswer({ city: 'Pune', locality: 'Kothrud' }), 'Pune');
  assert.equal(cityFromAnswer({ city: '', locality: 'Badlapur' }), 'Badlapur');
  assert.equal(cityFromAnswer({ city: '', locality: '', localityInfo: { administrative: [{ name: 'India', adminLevel: 2 }, { name: 'Maharashtra', adminLevel: 4 }, { name: 'Thane', adminLevel: 5 }] } }), 'Thane');
  assert.equal(cityFromAnswer({}), null);
  assert.equal(cityFromAnswer(null), null);
});

test('Haversine distance: Mumbai to Pune is about 120 km', () => {
  const km = distanceKm(19.076, 72.8777, 18.5204, 73.8567);
  assert.ok(km > 110 && km < 130, String(km));
  assert.equal(distanceKm(19, 72, 19, 72), 0);
});

test('no location support = a message that says to type the city', async () => {
  await assert.rejects(findMyCity(), /type your city/);
});
