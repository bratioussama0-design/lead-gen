// Moroccan cities (grouped by the 12 administrative regions), optional
// neighborhoods for the biggest cities, and quick category presets.

export const ALL_MOROCCO = { id: 'all', label: 'All Morocco', region: '', areas: [] };

const REGIONS = [
  'Tanger-Tétouan-Al Hoceïma',
  "L'Oriental",
  'Fès-Meknès',
  'Rabat-Salé-Kénitra',
  'Béni Mellal-Khénifra',
  'Casablanca-Settat',
  'Marrakech-Safi',
  'Drâa-Tafilalet',
  'Souss-Massa',
  'Guelmim-Oued Noun',
  'Laâyoune-Sakia El Hamra',
  'Dakhla-Oued Ed-Dahab',
];

const [TANGER, ORIENTAL, FES, RABAT, BENI, CASA, MARRAKECH, DRAA, SOUSS, GUELMIM, LAAYOUNE, DAKHLA] =
  REGIONS;

function city(id, label, region, areas = []) {
  return { id, label, region, areas };
}

export const MOROCCO_CITIES = [
  city('casablanca', 'Casablanca', CASA, [
    'Maarif',
    'Anfa',
    'Ain Diab',
    'Sidi Maarouf',
    'Derb Sultan',
    'Hay Hassani',
    'Ain Sebaa',
  ]),
  city('mohammedia', 'Mohammedia', CASA),
  city('el-jadida', 'El Jadida', CASA),
  city('settat', 'Settat', CASA),
  city('berrechid', 'Berrechid', CASA),

  city('rabat', 'Rabat', RABAT, ['Agdal', 'Hassan', 'Souissi', 'Hay Riad', "L'Océan"]),
  city('sale', 'Salé', RABAT, ['Hay Salam', 'Tabriquet', 'Bettana']),
  city('kenitra', 'Kenitra', RABAT, ['Centre-ville', 'Val Fleuri', 'Mimosas']),
  city('temara', 'Témara', RABAT),
  city('skhirat', 'Skhirat', RABAT),
  city('khemisset', 'Khémisset', RABAT),
  city('sidi-kacem', 'Sidi Kacem', RABAT),

  city('marrakesh', 'Marrakesh', MARRAKECH, [
    'Gueliz',
    'Hivernage',
    'Médina',
    'Palmeraie',
    'Sidi Youssef Ben Ali',
    'Daoudiate',
  ]),
  city('safi', 'Safi', MARRAKECH),
  city('essaouira', 'Essaouira', MARRAKECH),

  city('tangier', 'Tangier', TANGER, [
    'Centre-ville',
    'Malabata',
    'Marshan',
    'Iberia',
    'Boukhalef',
  ]),
  city('tetouan', 'Tetouan', TANGER, ['Centre-ville', 'Mhannech', 'Safir']),
  city('al-hoceima', 'Al Hoceima', TANGER),
  city('larache', 'Larache', TANGER),
  city('ksar-el-kebir', 'Ksar el-Kebir', TANGER),
  city('chefchaouen', 'Chefchaouen', TANGER),

  city('fes', 'Fes', FES, [
    'Ville Nouvelle',
    'Fès el-Bali',
    'Narjiss',
    "Route d'Immouzer",
    'Atlas',
  ]),
  city('meknes', 'Meknes', FES, ['Ville Nouvelle', 'Hamria', 'Marjane', 'Médina']),
  city('taza', 'Taza', FES),
  city('ifrane', 'Ifrane', FES),
  city('azrou', 'Azrou', FES),

  city('oujda', 'Oujda', ORIENTAL, ['Centre-ville', 'Hay Al Qods', 'Lazaret']),
  city('nador', 'Nador', ORIENTAL),
  city('berkane', 'Berkane', ORIENTAL),
  city('taourirt', 'Taourirt', ORIENTAL),

  city('beni-mellal', 'Beni Mellal', BENI),
  city('khouribga', 'Khouribga', BENI),

  city('ouarzazate', 'Ouarzazate', DRAA),
  city('errachidia', 'Errachidia', DRAA),
  city('midelt', 'Midelt', DRAA),

  city('agadir', 'Agadir', SOUSS, [
    'Talborjt',
    'Founty',
    'Secteur Touristique',
    'Hay Mohammadi',
    'Anza',
  ]),
  city('inezgane', 'Inezgane', SOUSS),
  city('tiznit', 'Tiznit', SOUSS),
  city('taroudant', 'Taroudant', SOUSS),

  city('guelmim', 'Guelmim', GUELMIM),
  city('laayoune', 'Laayoune', LAAYOUNE),
  city('dakhla', 'Dakhla', DAKHLA),
];

/** Cities grouped by region, in administrative order, for <optgroup> rendering. */
export const CITIES_BY_REGION = REGIONS.map((region) => ({
  region,
  cities: MOROCCO_CITIES.filter((item) => item.region === region),
})).filter((group) => group.cities.length > 0);

export function getCityById(id) {
  return MOROCCO_CITIES.find((item) => item.id === id) || ALL_MOROCCO;
}

/** Quick category presets. "custom" lets the person type anything. */
export const CATEGORY_PRESETS = [
  { id: 'pharmacies', label: 'Pharmacies', icon: '💊', query: 'pharmacie' },
  { id: 'agencies', label: 'Agencies', icon: '🏢', query: 'agence' },
  { id: 'clinics', label: 'Clinics', icon: '🏥', query: 'clinique' },
  { id: 'restaurants', label: 'Restaurants & Cafés', icon: '🍽️', query: 'restaurant café' },
  { id: 'banks', label: 'Banks & Services', icon: '🏦', query: 'banque' },
  { id: 'custom', label: 'Custom Search', icon: '🔎', query: '' },
];
