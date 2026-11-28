// Sample Moroccan places used ONLY in demo mode (no API key configured).
// Names, phone numbers and websites are placeholders, not real businesses.

import { ALL_MOROCCO, getCityById } from './moroccoCities';

const DAY_NAMES_FR = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]; // 0 = Sunday (Google Places convention)
const WORK_WEEK = [1, 2, 3, 4, 5];
const SIX_DAYS = [1, 2, 3, 4, 5, 6];

const HOURS = {
  pharmacy: [{ days: SIX_DAYS, from: '08:30', to: '20:00' }],
  evening: [{ days: ALL_DAYS, from: '09:00', to: '23:30' }],
  nightShift: [{ days: ALL_DAYS, from: '19:00', to: '09:00' }],
  shop: [
    { days: SIX_DAYS, from: '09:00', to: '13:00' },
    { days: SIX_DAYS, from: '15:00', to: '19:30' },
  ],
  office: [
    { days: WORK_WEEK, from: '09:00', to: '12:30' },
    { days: WORK_WEEK, from: '14:30', to: '18:00' },
  ],
  bank: [{ days: WORK_WEEK, from: '09:00', to: '16:00' }],
  clinic: [{ days: SIX_DAYS, from: '09:00', to: '19:00' }],
  cafe: [{ days: ALL_DAYS, from: '07:00', to: '00:30' }],
  restaurant: [{ days: ALL_DAYS, from: '12:00', to: '23:00' }],
  always: 'always',
};

const TEMPLATES = [
  { id: 'ph-massira', name: 'Pharmacie Al Massira', category: 'Pharmacie', keywords: 'pharmacie pharmacy medicament', hours: 'pharmacy', street: 'Avenue Mohammed V', rating: 4.4, reviews: 87 },
  { id: 'ph-ennour', name: 'Pharmacie de Garde Ennour', category: 'Pharmacie', keywords: 'pharmacie pharmacy garde', hours: 'always', street: 'Boulevard Hassan II', rating: 4.6, reviews: 142 },
  { id: 'ph-amal', name: 'Pharmacie de Garde Al Amal', category: 'Pharmacie', keywords: 'pharmacie pharmacy garde', hours: 'nightShift', street: 'Rue Allal Ben Abdellah', rating: 4.3, reviews: 64 },
  { id: 'ph-atlas', name: 'Pharmacie Atlas', category: 'Pharmacie', keywords: 'pharmacie pharmacy', hours: 'evening', street: 'Boulevard Zerktouni', rating: 4.1, reviews: 53 },
  { id: 'ag-digital', name: 'Agence Digitale Atlas', category: 'Agence de marketing', keywords: 'agence agency marketing digital communication', hours: 'office', street: 'Avenue des FAR', rating: 4.8, reviews: 31, website: true },
  { id: 'ag-immo', name: 'Agence Immobilière Riad', category: 'Agence immobilière', keywords: 'agence immobilier immobiliere real estate', hours: 'office', street: 'Boulevard Mohammed VI', rating: 4.2, reviews: 48, website: true },
  { id: 'ag-voyage', name: 'Agence de Voyages Sahara', category: 'Agence de voyages', keywords: 'agence voyages travel tourisme', hours: 'shop', street: 'Rue de la Liberté', rating: 4.5, reviews: 96, website: true },
  { id: 'cl-amal', name: 'Clinique Al Amal', category: 'Clinique', keywords: 'clinique clinic hopital urgences medecin', hours: 'always', street: 'Avenue Hassan II', rating: 4.0, reviews: 210, website: true },
  { id: 'cl-ibnsina', name: 'Cabinet Médical Ibn Sina', category: 'Cabinet médical', keywords: 'clinique medecin doctor cabinet medical', hours: 'clinic', street: 'Rue Moulay Youssef', rating: 4.7, reviews: 76 },
  { id: 'cl-smile', name: 'Centre Dentaire Smile', category: 'Dentiste', keywords: 'clinique dentiste dentaire dentist', hours: 'clinic', street: 'Avenue Mohammed V', rating: 4.9, reviews: 118, website: true },
  { id: 're-zitoun', name: 'Restaurant Dar Zitoun', category: 'Restaurant marocain', keywords: 'restaurant tajine cuisine marocaine', hours: 'restaurant', street: 'Rue Ibn Batouta', rating: 4.5, reviews: 389 },
  { id: 're-cafe', name: 'Café Atlas', category: 'Café', keywords: 'cafe coffee', hours: 'cafe', street: 'Place des Nations Unies', rating: 4.2, reviews: 154 },
  { id: 'bk-centrale', name: 'Agence Bancaire Centrale', category: 'Banque', keywords: 'banque bank agence bancaire atm guichet', hours: 'bank', street: 'Boulevard Mohammed V', rating: 3.8, reviews: 42 },
  { id: 'bk-change', name: 'Bureau de Change Al Baraka', category: 'Bureau de change', keywords: 'banque change transfert argent services', hours: 'shop', street: 'Avenue Hassan II', rating: 4.3, reviews: 27 },
  { id: 'sv-mobile', name: 'Atelier Réparation Mobile Express', category: 'Réparation de téléphones', keywords: 'reparation repair telephone mobile services', hours: 'shop', street: 'Rue Oqba Ibn Nafii', rating: 4.6, reviews: 59 },
  { id: 'sv-garage', name: 'Garage Auto Al Wifaq', category: 'Garage automobile', keywords: 'garage mecanicien auto voiture repair reparation services', hours: 'shop', street: 'Route Principale', rating: 4.4, reviews: 38 },
  { id: 'sv-super', name: 'Supérette Al Baraka', category: 'Supérette', keywords: 'superette supermarche epicerie shop magasin boutique', hours: 'evening', street: 'Rue Al Massira', rating: 4.0, reviews: 71 },
];

const SPOTLIGHT_CITY_IDS = ['casablanca', 'marrakesh', 'rabat', 'tangier', 'agadir', 'fes'];
const MAX_DEMO_RESULTS = 36;

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function buildHours(schedule) {
  if (schedule === 'always') {
    return {
      periods: [{ open: { day: 0, hour: 0, minute: 0 } }],
      weekdayDescriptions: DAY_NAMES_FR.map((name) => `${name}: Ouvert 24h/24`),
    };
  }

  const periods = [];
  const weekdayDescriptions = [];
  for (let index = 0; index < 7; index += 1) {
    const day = (index + 1) % 7; // descriptions start on Monday
    const ranges = schedule.filter((item) => item.days.includes(day));
    ranges.forEach(({ from, to }) => {
      const [openHour, openMinute] = from.split(':').map(Number);
      const [closeHour, closeMinute] = to.split(':').map(Number);
      const crossesMidnight = closeHour * 60 + closeMinute <= openHour * 60 + openMinute;
      periods.push({
        open: { day, hour: openHour, minute: openMinute },
        close: { day: crossesMidnight ? (day + 1) % 7 : day, hour: closeHour, minute: closeMinute },
      });
    });
    const text = ranges.length > 0 ? ranges.map((r) => `${r.from} – ${r.to}`).join(', ') : 'Fermé';
    weekdayDescriptions.push(`${DAY_NAMES_FR[index]}: ${text}`);
  }
  return { periods, weekdayDescriptions };
}

function toPlace(template, cityItem, area, cityIndex, sequence) {
  const hours = buildHours(HOURS[template.hours]);
  const neighborhood =
    area || (cityItem.areas.length > 0 ? cityItem.areas[cityIndex % cityItem.areas.length] : 'Centre-ville');
  const lineA = pad(sequence % 100);
  const lineB = pad((sequence * 7) % 100);
  const ratingShift = ((cityIndex % 3) - 1) * 0.1;

  return {
    id: `demo-${template.id}-${cityItem.id}`,
    name: template.name,
    category: template.category,
    address: `${template.street}, ${neighborhood}, ${cityItem.label}, Maroc`,
    phone: `05 00 00 ${lineA} ${lineB}`,
    phoneHref: `+2125000000${lineA}${lineB}`.slice(0, 13),
    website: template.website ? 'https://example.com' : '',
    rating: Math.round((template.rating + ratingShift) * 10) / 10,
    reviews: template.reviews + cityIndex * 11,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${template.name} ${cityItem.label}`
    )}`,
    currentOpeningHours: hours,
    regularOpeningHours: hours,
    isDemo: true,
  };
}

export function buildDemoPlaces({ query, city, area }) {
  const tokens = normalizeText(query)
    .split(/\s+/)
    .filter((token) => token.length >= 3);

  const matching = TEMPLATES.filter(
    (template) =>
      tokens.length === 0 ||
      tokens.some((token) =>
        normalizeText(`${template.name} ${template.category} ${template.keywords}`).includes(token)
      )
  );

  const cities = city.id === ALL_MOROCCO.id ? SPOTLIGHT_CITY_IDS.map(getCityById) : [city];

  const places = [];
  matching.forEach((template) => {
    cities.forEach((cityItem, cityIndex) => {
      places.push(toPlace(template, cityItem, area, cityIndex, places.length + 1));
    });
  });
  return places.slice(0, MAX_DEMO_RESULTS);
}
