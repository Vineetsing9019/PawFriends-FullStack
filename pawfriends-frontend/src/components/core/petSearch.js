// The search box on the pet list. Every word typed must match the pet (AND):
// "mumbai dog" finds dogs in Mumbai, "dogs" finds dogs, "puppy" finds young dogs.

// "dogs" -> "dog", "puppies" -> "puppy", "bus" stays
function single(word) {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

// everyday words -> the animal type on the site ("puppy" also means young: under 2 years)
const WORDS = {
  puppy: { type: 'dog', young: true }, pup: { type: 'dog', young: true },
  doggy: { type: 'dog' }, doggie: { type: 'dog' }, kutta: { type: 'dog' }, kutra: { type: 'dog' }, 'कुत्ता': { type: 'dog' }, 'कुत्रा': { type: 'dog' },
  kitten: { type: 'cat' }, kitty: { type: 'cat' }, billi: { type: 'cat' }, manjar: { type: 'cat' }, 'बिल्ली': { type: 'cat' }, 'मांजर': { type: 'cat' },
  cow: { type: 'cattle' }, bull: { type: 'cattle' }, calf: { type: 'cattle' }, ox: { type: 'cattle' }, gai: { type: 'cattle' }, 'गाय': { type: 'cattle' },
  bunny: { type: 'rabbit' }, parrot: { type: 'bird' }, popat: { type: 'bird' },
  young: { young: true }, baby: { young: true },
  boy: { gender: 'male' }, girl: { gender: 'female' },
};

// under 2 years: "5 months", "1 year"
function isYoung(age) {
  const m = /^(\d+)\s*(year|month)/i.exec(age || '');
  return !!m && (m[2].toLowerCase() === 'month' || Number(m[1]) <= 1);
}

const low = v => (v || '').toString().toLowerCase();

function wordMatches(pet, word, types) {
  const type = low(pet.category?.name);
  // gender and size must be the whole word: "male" must not find "female"
  if (low(pet.gender) === word || low(pet.size) === word) return true;
  // a full type name must be that type: "cat" must not find "Cattle"
  if (types.has(word)) return type === word;
  if ([low(pet.name), low(pet.breed), low(pet.city), type, low(pet.age), low(pet.colour || pet.color)].some(t => t.includes(word))) return true;
  const rule = WORDS[word];
  if (!rule) return false;
  return (!rule.type || type === rule.type) && (!rule.young || isYoung(pet.age)) && (!rule.gender || low(pet.gender) === rule.gender);
}

// "  Mumbai  dogs " -> ["mumbai", "dog"]
export function searchWords(text) {
  return low(text).split(/[\s,]+/).filter(Boolean).map(w => (WORDS[w] ? w : single(w)));
}

// types = the animal types on the site, in small letters: new Set(['dog', 'cat', ...])
export function matchesSearch(pet, words, types = new Set()) {
  return words.every(w => wordMatches(pet, w, types));
}

// The same search, asked from the server (GET /api/pets?q=&category=&gender=&petSize=).
// The server only knows the real words, so everyday words are turned into them first:
// "kutta" -> type Dog, "girl" -> gender Female, "small" -> size Small; the rest stays in q.
//   types  = Map of the animal types: 'dog' -> 'Dog'
//   picked = what the dropdowns already say: { category, gender }
// local: true = only the browser can do this search ("puppy" = a dog under 2 years, or two words that
// disagree with each other), so the page filters the whole list itself, as it always did.
const cap = w => w[0].toUpperCase() + w.slice(1);
export function serverSearch(words, types = new Map(), picked = {}) {
  let category = picked.category || '';
  let gender = picked.gender || '';
  let petSize = '';
  let local = false;
  const q = [];
  // one value per filter: a second, different one can never match on the server either, so the browser decides
  const one = (now, value) => { if (now && low(now) !== low(value)) local = true; return now || value; };

  for (const w of words) {
    const rule = WORDS[w] || {};
    const type = types.has(w) ? w : rule.type;
    if (rule.young) local = true;
    if (type) {
      if (types.has(type)) category = one(category, types.get(type)); else q.push(type);
    } else if (w === 'male' || w === 'female' || rule.gender) {
      gender = one(gender, cap(rule.gender || w));
    } else if (w === 'small' || w === 'medium' || w === 'large') {
      petSize = one(petSize, cap(w));
    } else if (!rule.young) {
      q.push(w);
    }
  }
  return { q: q.join(' '), category, gender, petSize, local };
}
