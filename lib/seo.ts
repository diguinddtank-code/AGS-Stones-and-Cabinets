import type { Metadata } from 'next';

export const SITE = 'https://www.agsstonefabricators.com';
/** The one business entity, described in full in app/layout.tsx. Point to it instead of repeating it. */
export const ORG_ID = `${SITE}/#organization`;

const COVER = {
  url: `${SITE}/images/projects/kitchen-navy-cabinets-white-quartz-waterfall-island-atlanta.jpg`,
  width: 1600,
  height: 1200,
  alt: 'Navy blue kitchen cabinets with white quartz waterfall island countertop, fabricated and installed by AGS Stones in Atlanta, GA',
};

/** Share card. Next replaces the whole parent openGraph object, so each page needs all of it. */
export function og(path: string, title: string, description: string, image: { url: string; alt: string; width?: number; height?: number } = COVER): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: { type: 'website', locale: 'en_US', siteName: 'AGS Stones & Cabinets', url: `${SITE}${path}`, title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export function breadcrumbs(...trail: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', ''] as [string, string], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
  };
}
