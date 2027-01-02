// The WhatsApp links (src/whatsapp.js). Run: npm test   (plain Node, no test library)
import test from 'node:test'
import assert from 'node:assert/strict'
import { requestChatText } from '../src/whatsapp.js'
import { waPhone, waChat, waShare, petChatText, adoptedShareText, storyShareText, appShareText, supportChat } from '../src/whatsapp.js'

const textOf = href => new URL(href).searchParams.get('text');

test('a phone becomes 91 + ten digits, or null', () => {
  for (const ok of ['9876543210', '+91 98765 43210', '098765-43210', '91 9876543210', '0091 98765 43210', '(+91) 98765.43210', 9876543210]) {
    assert.equal(waPhone(ok), '919876543210', String(ok));
  }
  for (const bad of ['', null, undefined, '12345', '5876543210', '0123456789', '98765 4321', '+1 415 987 6543 210', '+44 9876543210', '987654321012', 'call me', '-']) {
    assert.equal(waPhone(bad), null, String(bad));
  }
});

test('no real number = no chat link', () => {
  assert.equal(waChat('', 'hi'), null);
  assert.equal(waChat(undefined, 'hi'), null);
  assert.equal(waChat('12345', 'hi'), null);
  assert.equal(supportChat(), null);            // VITE_SUPPORT_WHATSAPP is not set here
});

test('a chat link: the number, then the text exactly as written', () => {
  const text = 'Hi मीरा, this is about मोती & Raja #1 🐶 on Animal Haven: https://example.com/PawFriends-FullStack/pets/7?a=1&b=2\nSecond line + 100%';
  const href = waChat('+91 98765 43210', text);
  assert.match(href, /^https:\/\/wa\.me\/919876543210\?text=[A-Za-z0-9%._~!*'()-]+$/);   // nothing raw: no &, #, space, newline
  assert.equal(textOf(href), text);
  assert.equal(new URL(href).hash, '');
  assert.equal([...new URL(href).searchParams.keys()].join(), 'text');
});

test('a share link has no number', () => {
  const text = 'Tom & Jerry #1\n“quotes” राजा 🏡 100% free?';
  const href = waShare(text);
  assert.ok(href.startsWith('https://wa.me/?text='));
  assert.equal(textOf(href), text);
});

test('the shelter to an applicant', () => {
  assert.equal(requestChatText('Amit Sharma', 'Bruno'), 'Hi Amit, regarding your adoption request for Bruno on Animal Haven: ');
  assert.equal(waChat('98765 43210', requestChatText('Amit', 'Bruno')), 'https://wa.me/919876543210?text=' + encodeURIComponent('Hi Amit, regarding your adoption request for Bruno on Animal Haven: '));
  assert.equal(waChat('', requestChatText('Amit', 'Bruno')), null);
});

test('the messages', () => {
  const link = 'https://example.com/PawFriends-FullStack/pets/7';
  assert.equal(petChatText('Kiran Test Adopter', { id: 7, name: 'Jalebi' }, link), 'Hi Kiran, this is about Jalebi on Animal Haven: ' + link);
  assert.equal(petChatText('', { id: 7, name: 'Jalebi' }, link), 'Hi, this is about Jalebi on Animal Haven: ' + link);
  assert.equal(adoptedShareText({ id: 7, name: 'Misty', breed: 'Persian', category: { name: 'Cat' } }, link),
    'Misty the Persian found a loving home through Animal Haven 🏡\nAdoption is always free. See Misty: ' + link);
  assert.equal(adoptedShareText({ id: 7, name: 'Misty' }, link), 'Misty found a loving home through Animal Haven 🏡\nAdoption is always free. See Misty: ' + link);
  assert.equal(storyShareText({ text: ' Best  decision\never! ', userName: 'Neha Joshi', pet: { name: 'Misty' } }, 'https://example.com/stories'),
    'A happy adoption story from Animal Haven 🐾\n“Best decision ever!”\nNeha, adopted Misty\nRead more stories: https://example.com/stories');
  const long = storyShareText({ text: 'word '.repeat(200), userName: 'Neha' }, 'L');
  assert.ok(long.length < 400 && long.includes('…”\nNeha\nRead more stories: L'));
  assert.equal(appShareText('https://example.com/'), 'Animal Haven: adopt a rescued pet for free, or find a loving home for a pet you can no longer keep. 🐾\nhttps://example.com/');
});
