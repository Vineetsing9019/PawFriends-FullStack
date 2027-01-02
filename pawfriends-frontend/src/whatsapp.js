// WhatsApp, the free way: plain links that open WhatsApp with a message already typed.
// No WhatsApp Business API, no account, no key, no library.
//   https://wa.me/919876543210?text=...   opens a chat with that number
//   https://wa.me/?text=...               lets the person pick a friend or a group
//
// PRIVACY: a chat link holds a phone number. Make one only from a number this person already sees on the
// screen (the adopter of my pet / the owner of the pet I was approved for), never for guests or strangers.
// A SHARED message never has anyone's phone or email in it: only pet names, first names and links.

// Any way of writing an Indian mobile -> "919876543210". Anything else -> null, and the button hides itself.
// Digits only, the last 10, and they must start with 6, 7, 8 or 9 (a real Indian mobile).
export function waPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  if (digits.length > 10 && !/^(0|91|091|0091)$/.test(digits.slice(0, -10))) return null;   // some other country, or a mistyped number
  const ten = digits.slice(-10);
  return /^[6-9]\d{9}$/.test(ten) ? '91' + ten : null;
}

// Chat with one person. null when the number is not a real mobile.
export function waChat(phone, text) {
  const to = waPhone(phone);
  if (!to) return null;
  return 'https://wa.me/' + to + (text ? '?text=' + encodeURIComponent(text) : '');
}

// Share with anyone: WhatsApp asks who to send it to.
export function waShare(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text || '');
}

// Full link to a page of this site: "pets/12" -> "https://…/PawFriends-FullStack/pets/12" ('' = the home page)
export function siteLink(path = '') {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const base = import.meta.env?.BASE_URL || '/';
  return origin + base + String(path).replace(/^\/+/, '');
}

function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || '';
}

// one line, no line breaks, at most `max` characters (cut at a word, with …)
function oneLine(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return (cut.lastIndexOf(' ') > max * 0.6 ? cut.slice(0, cut.lastIndexOf(' ')) : cut) + '…';
}

// ---- the messages (all of them in one place) ----

// The shelter's WhatsApp number comes from the build (VITE_SUPPORT_WHATSAPP). Not set = no button anywhere.
export function supportChat() {
  return waChat(import.meta.env?.VITE_SUPPORT_WHATSAPP, 'Hi Animal Haven, I have a question about adoption.');
}

// "Hi Kiran, this is about Jalebi on Animal Haven: <link to the pet>"
export function petChatText(name, pet, link) {
  const who = firstName(name);
  return 'Hi' + (who ? ' ' + who : '') + ', this is about ' + pet.name + ' on Animal Haven: ' + (link || siteLink('pets/' + pet.id));
}

// The shelter to the person who sent an adoption request (the admin's request page)
// "Hi Amit, regarding your adoption request for Bruno on Animal Haven: " (the admin types the rest)
export function requestChatText(userName, petName) {
  const who = firstName(userName);
  return 'Hi' + (who ? ' ' + who : '') + ', regarding your adoption request for ' + petName + ' on Animal Haven: ';
}

// An adopted pet (the Adopted page)
export function adoptedShareText(pet, link) {
  const kind = pet.breed || pet.category?.name;
  return pet.name + (kind ? ' the ' + kind : '') + ' found a loving home through Animal Haven 🏡\nAdoption is always free. See ' + pet.name + ': '
    + (link || siteLink('pets/' + pet.id));
}

// A happy story (the Stories page): the story, who wrote it (the name the page already shows) and the link
export function storyShareText(story, link) {
  const who = firstName(story.userName);
  const by = [who, story.pet?.name ? 'adopted ' + story.pet.name : ''].filter(Boolean).join(', ');
  return 'A happy adoption story from Animal Haven 🐾\n“' + oneLine(story.text, 280) + '”' + (by ? '\n' + by : '')
    + '\nRead more stories: ' + (link || siteLink('stories'));
}

// Tell a friend about the site
export const APP_SHARE_TEXT = 'Animal Haven: adopt a rescued pet for free, or find a loving home for a pet you can no longer keep. 🐾';
export function appShareText(link) {
  return APP_SHARE_TEXT + '\n' + (link || siteLink());
}
