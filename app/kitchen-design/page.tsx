import { og, ORG_ID, SITE } from '@/lib/seo';
import type { Metadata } from 'next';
import KitchenDesignClient from '../../components/kitchen-design/KitchenDesignClient';

export const metadata: Metadata = {
  title: '3D Kitchen Design Studio | Design Your Kitchen Online | AGS Stones',
  description: 'Design your dream kitchen in 3D. Choose from three luxury layouts, compare quartz, quartzite and granite countertops, cabinet colors and hardware, then get pricing from AGS Stones in Duluth, GA.',
  alternates: { canonical: 'https://www.agsstonefabricators.com/kitchen-design' },
  ...og('/kitchen-design', '3D Kitchen Design Studio | AGS Stones & Cabinets', 'Try quartz, quartzite and granite countertops on three luxury kitchens in 3D, then get pricing for your design.', { url: `${SITE}/images/kitchen-design/share.jpg`, width: 1200, height: 630, alt: 'Concept render of a kitchen in the AGS Stones 3D design studio' }),
};

const schema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: '3D Kitchen Design Studio',
  url: 'https://www.agsstonefabricators.com/kitchen-design',
  description: 'Interactive 3D kitchen designer with quartz, quartzite and granite countertops by AGS Stones & Cabinets.',
  provider: { '@type': 'HomeAndConstructionBusiness', '@id': ORG_ID, name: 'AGS Stones & Cabinets', telephone: '+1-404-952-4534', areaServed: 'Metro Atlanta, GA' },
};

export default function Page() {
  return (
    <>
      <script id="kitchen-design-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <KitchenDesignClient />
    </>
  );
}
