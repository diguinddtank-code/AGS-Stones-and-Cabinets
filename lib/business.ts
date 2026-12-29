// The one place for facts search engines and AI assistants compare with the
// Google Business Profile. Address, phone, hours and pin must stay identical
// to that profile: a mismatch makes them trust the site less.
const SITE = 'https://www.agsstonefabricators.com';

export const PLACE_ID = 'ChIJJVCbu56Z9YgR8Fg2TDUMXQk';
/** The Google Business Profile itself, not a name search. */
export const GOOGLE_PROFILE = 'https://www.google.com/maps?cid=674708942226872560';
export const MAP_EMBED = 'https://maps.google.com/maps?cid=674708942226872560&hl=en&z=12&output=embed';
export const GOOGLE_RATING = '5.0';

export const NAP = {
  name: 'AGS Stones & Cabinets',
  street: '4579 Abbotts Bridge Rd Suite -10',
  city: 'Duluth',
  region: 'GA',
  zip: '30097',
  phone: '(404) 952-4534',
  email: 'agsstonesandcabinets@gmail.com',
  hours: 'Monday to Friday, 8:00 AM to 6:00 PM',
};

export const PRICES_UPDATED = '2026-12-29';

export interface Price { id: string; name: string; examples: string; min: number; max: number; plus?: boolean; unit: 'sq ft' | 'linear ft' | 'each'; }

/** Installed prices already published in the blog's cost guides. Change them here and there together. */
export const PRICES: Price[] = [
  { id: 'granite-1', name: 'Level 1 granite', examples: 'Uba Tuba, New Venetian Gold, Caledonia, Dallas White', min: 45, max: 55, unit: 'sq ft' },
  { id: 'granite-2', name: 'Level 2 to 3 granite', examples: 'Absolute Black, Colonial White, leathered finishes', min: 60, max: 85, unit: 'sq ft' },
  { id: 'quartz-1', name: 'Entry quartz', examples: 'Solid whites, sparkling grays', min: 55, max: 70, unit: 'sq ft' },
  { id: 'quartz-2', name: 'Mid-tier quartz', examples: 'Subtle Carrara-style veining', min: 75, max: 95, unit: 'sq ft' },
  { id: 'quartz-3', name: 'Premium quartz', examples: 'Bold Calacatta Gold styles, bookmatched', min: 100, max: 115, plus: true, unit: 'sq ft' },
  { id: 'quartzite-1', name: 'Standard quartzite', examples: 'White Macaubas, Perla Venata', min: 85, max: 110, unit: 'sq ft' },
  { id: 'quartzite-2', name: 'Taj Mahal quartzite', examples: 'Premium Brazilian slabs', min: 115, max: 145, unit: 'sq ft' },
  { id: 'quartzite-3', name: 'Exotic quartzite', examples: 'Blue Macaubas, Cristallo, Sea Pearl', min: 150, max: 180, plus: true, unit: 'sq ft' },
];

export const EXTRAS: Price[] = [
  { id: 'cabinets', name: 'Custom kitchen cabinets', examples: 'Installed, plywood boxes, soft-close hardware', min: 300, max: 650, unit: 'linear ft' },
  { id: 'backsplash', name: 'Full-height stone backsplash', examples: 'Slab behind the range or sink wall', min: 65, max: 125, unit: 'sq ft' },
  { id: 'outdoor', name: 'Outdoor granite countertops', examples: 'Grill islands and patio bars', min: 50, max: 95, unit: 'sq ft' },
  { id: 'waterfall', name: 'Waterfall island side', examples: 'Mitered, vein-matched, per side', min: 1200, max: 2500, unit: 'each' },
  { id: 'edge', name: 'Decorative edge upgrade', examples: 'Ogee, Dupont or chiseled; eased and beveled are included', min: 15, max: 45, unit: 'linear ft' },
];

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
export const range = (p: Pick<Price, 'min' | 'max' | 'plus'>) => `${usd(p.min)} to ${usd(p.max)}${p.plus ? '+' : ''}`;
const per = { 'sq ft': 'per sq ft', 'linear ft': 'per linear ft', each: 'per side' };
export const priceUnit = (p: Price) => per[p.unit];

/** Straight-line miles from the shop's Google pin to each city center, rounded. */
const CITY_MILES: Record<string, number> = { duluth: 2, 'johns-creek': 2, suwanee: 6, alpharetta: 8, roswell: 11, 'sandy-springs': 14, buckhead: 18, marietta: 23, atlanta: 23 };
export const cityMiles = (id: string) => CITY_MILES[id];

const FIVE_DAYS = 'About 5 days from laser measure to install';
interface ServiceFacts { what: string; price: string; min?: number; max?: number; unitCode?: 'FTK' | 'LF'; time: string; }

/** Short, checkable answers per service, keyed by the city-page prefix and /services slug. */
export const SERVICE_FACTS: Record<string, ServiceFacts> = {
  countertops: { what: 'granite, quartz and quartzite countertops', price: '$45 to $145 per sq ft installed for most stones', min: 45, max: 145, unitCode: 'FTK', time: FIVE_DAYS },
  'granite-countertops': { what: 'granite countertops', price: '$45 to $85 per sq ft installed', min: 45, max: 85, unitCode: 'FTK', time: FIVE_DAYS },
  'quartz-countertops': { what: 'quartz countertops', price: '$55 to $115 per sq ft installed', min: 55, max: 115, unitCode: 'FTK', time: FIVE_DAYS },
  cabinets: { what: 'custom kitchen and bath cabinets', price: '$300 to $650 per linear ft installed', min: 300, max: 650, unitCode: 'LF', time: 'Cabinet lead time is confirmed with your quote' },
  'outdoor-kitchens': { what: 'outdoor kitchen countertops', price: '$50 to $95 per sq ft installed in granite', min: 50, max: 95, unitCode: 'FTK', time: FIVE_DAYS + ' for the stone' },
  'kitchen-remodeling': { what: 'kitchen remodels with cabinets and countertops from one shop', price: 'Countertops from $45 per sq ft, cabinets from $300 per linear ft, installed', time: 'Schedule set with your quote; the stone takes about 5 days from laser measure' },
  'bathroom-remodeling': { what: 'bathroom remodels with vanities, showers and stone tops', price: 'Stone tops from $45 per sq ft installed; the full bath is quoted per project', time: 'Schedule set with your quote; the stone takes about 5 days from laser measure' },
  'vanity-tops': { what: 'bathroom vanity tops', price: 'From $45 per sq ft installed, less when cut from a remnant', min: 45, max: 145, unitCode: 'FTK', time: FIVE_DAYS },
  'backsplash-tile': { what: 'tile and full-height stone backsplashes', price: '$65 to $125 per sq ft installed for a stone slab; tile is quoted per project', min: 65, max: 125, unitCode: 'FTK', time: 'Slab backsplashes go in with the countertops' },
};

/** schema.org offer matching the price printed on the page. */
export function offerFor(prefix: string, url: string) {
  const f = SERVICE_FACTS[prefix];
  if (!f?.min) return undefined;
  return {
    '@type': 'Offer', url, priceCurrency: 'USD',
    priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', minPrice: f.min, maxPrice: f.max, ...(f.unitCode === 'FTK' ? { unitCode: 'FTK' } : {}), unitText: f.unitCode === 'FTK' ? 'square foot, installed' : 'linear foot, installed' },
  };
}

const wiki = (n: string) => `https://en.wikipedia.org/wiki/${n}`;
const city = (name: string, slug = `${name.replace(/ /g, '_')},_Georgia`) => ({ '@type': 'City', name, sameAs: wiki(slug) });
const service = (name: string, path: string, key: string, description: string) => ({
  ...(offerFor(key, `${SITE}${path}`) ?? { '@type': 'Offer', url: `${SITE}${path}` }),
  itemOffered: { '@type': 'Service', name, description, url: `${SITE}${path}` },
});

// No aggregateRating here on purpose: Google treats a rating a business gives
// itself as self-serving and ignores it, and assistants read the real one from
// the Google profile.
export const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': ['HomeAndConstructionBusiness', 'LocalBusiness'],
  '@id': `${SITE}/#organization`,
  name: NAP.name,
  alternateName: ['AGS Stones', 'AGS Stone Fabricators', 'AGS Stones and Cabinets'],
  legalName: 'AGS Stones and Cabinets LLC',
  description: 'Granite, quartz and quartzite countertop fabricator and custom cabinet installer in Duluth, GA, serving Metro Atlanta. Stone is laser-templated, cut and installed by the same company, about 5 days from measure to install.',
  disambiguatingDescription: 'Countertop and cabinet shop at 4579 Abbotts Bridge Rd, Duluth, Georgia. Not related to American Gaming Systems (AGS), which also has a Duluth office.',
  url: SITE,
  image: `${SITE}/images/projects/kitchen-navy-cabinets-white-quartz-waterfall-island-atlanta.jpg`,
  logo: `${SITE}/images/brand/ags-logo.png`,
  telephone: '+14049524534',
  email: NAP.email,
  priceRange: '$45-$180 per sq ft installed',
  currenciesAccepted: 'USD',
  paymentAccepted: 'Cash, Credit Card, Check, Financing',
  hasMap: GOOGLE_PROFILE,
  address: { '@type': 'PostalAddress', streetAddress: NAP.street, addressLocality: NAP.city, addressRegion: NAP.region, postalCode: NAP.zip, addressCountry: 'US' },
  geo: { '@type': 'GeoCoordinates', latitude: 34.0269421, longitude: -84.1678717 },
  identifier: { '@type': 'PropertyValue', propertyID: 'Google Place ID', value: PLACE_ID },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' }],
  contactPoint: { '@type': 'ContactPoint', telephone: '+14049524534', contactType: 'sales', areaServed: 'US-GA', availableLanguage: ['English', 'Spanish', 'Portuguese'] },
  potentialAction: { '@type': 'QuoteAction', name: 'Request a free estimate', target: `${SITE}/quote` },
  areaServed: [
    city('Atlanta', 'Atlanta'), city('Duluth'), city('Alpharetta'), city('Johns Creek'), city('Roswell'), city('Suwanee'), city('Marietta'), city('Sandy Springs'), city('Lawrenceville'), city('Brookhaven'),
    { '@type': 'Place', name: 'Buckhead', sameAs: wiki('Buckhead') },
    { '@type': 'AdministrativeArea', name: 'Gwinnett County', sameAs: wiki('Gwinnett_County,_Georgia') },
    { '@type': 'AdministrativeArea', name: 'Fulton County', sameAs: wiki('Fulton_County,_Georgia') },
  ],
  knowsAbout: [
    'Countertop', 'Granite countertop fabrication', 'Quartz countertop installation', 'Quartzite and marble slab cutting', 'Digital laser templating', 'Mitered waterfall islands',
    'Custom kitchen cabinets', 'Full-height stone backsplash', 'Kitchen remodeling', 'Bathroom vanity tops', 'Outdoor kitchen granite tops',
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog', name: 'Countertops, cabinets and remodeling', url: `${SITE}/countertop-prices`,
    itemListElement: [
      service('Granite, quartz and quartzite countertops', '/services/countertops', 'countertops', 'Laser templating, in-house cutting, sink cutout, standard edge and installation in Metro Atlanta.'),
      service('Custom kitchen and bath cabinets', '/services/cabinets', 'cabinets', 'Plywood boxes, solid wood doors and soft-close hardware, with a 3D layout.'),
      service('Kitchen remodeling', '/services/kitchen-remodeling', 'kitchen-remodeling', 'Demo, cabinets, countertops, sink cutouts and backsplash through one company.'),
      service('Bathroom vanity tops', '/services/vanity-tops', 'vanity-tops', 'Granite and quartz vanity tops, including tops cut from remnants.'),
    ],
  },
  // Only profiles confirmed to be this business (checked December 2026).
  sameAs: [GOOGLE_PROFILE, 'https://www.instagram.com/agsstones', 'https://nextdoor.com/pages/ags-stones-cabinets-llc-duluth-ga/'],
};
