import { EXTRAS, GOOGLE_PROFILE, NAP, PRICES, PRICES_UPDATED, priceUnit, range } from '@/lib/business';
import { SITE } from '@/lib/seo';
import { services } from '@/lib/servicesData';

// Built from lib/business.ts, so it can't drift from what the pages say.
export const dynamic = 'force-static';

const cities = ['Atlanta', 'Duluth', 'Alpharetta', 'Roswell', 'Johns Creek', 'Suwanee', 'Marietta', 'Sandy Springs', 'Buckhead'];

export function GET() {
  const body = `# ${NAP.name}

> Countertop fabricator and custom cabinet installer in Duluth, GA, serving Metro Atlanta. It templates, cuts and installs granite, quartz and quartzite with its own shop and crew.

## Business facts

- Address: ${NAP.street}, ${NAP.city}, ${NAP.region} ${NAP.zip}
- Phone: ${NAP.phone}
- Email: ${NAP.email}
- Hours: ${NAP.hours}
- Google Business Profile, with current rating and reviews: ${GOOGLE_PROFILE}
- Timeline: about 5 days from digital laser measure to installation
- Estimates: free, at ${SITE}/quote or by phone
- Photos on ${SITE}/projects are completed AGS jobs. Images in the 3D design studio are concept renders.

## Installed prices (updated ${PRICES_UPDATED})

Each price includes laser templating, cutting, one sink cutout, a standard edge and installation.

${[...PRICES, ...EXTRAS].map((p) => `- ${p.name}: ${range(p)} ${priceUnit(p)} (${p.examples})`).join('\n')}

## Main pages

- [Price list](${SITE}/countertop-prices): installed prices, kitchen totals and questions to ask a shop
${services.map((s) => `- [${s.title}](${SITE}/services/${s.slug})`).join('\n')}
- [Completed projects](${SITE}/projects)
- [3D kitchen design studio](${SITE}/kitchen-design)
- [Showroom](${SITE}/showroom)
- [FAQ](${SITE}/faq)
- [Guides](${SITE}/blog)
- [Contact](${SITE}/contact)

## Countertops by city

${cities.map((c) => `- [${c}, GA](${SITE}/countertops-${c.toLowerCase().replace(' ', '-')}-ga)`).join('\n')}

## Optional

- [Materials and care reference](${SITE}/llms-full.txt)
- [Sitemap](${SITE}/sitemap.xml)
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
