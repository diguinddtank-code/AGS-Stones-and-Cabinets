import { breadcrumbs, ORG_ID, SITE } from '@/lib/seo';
import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { services } from '@/lib/servicesData';
import ShortAnswer from '@/components/ShortAnswer';
import { offerFor } from '@/lib/business';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { Metadata } from 'next';
import ServiceDynamicContent from '@/components/ServiceDynamicContent';

export async function generateStaticParams() {
  return services.map((service) => ({
    slug: service.slug,
  }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const service = services.find(s => s.slug === params.slug);
  
  if (!service) {
    return { title: 'Service Not Found' };
  }

  // these three have an Atlanta city page with the same name; tell them apart in results
  const area = ['cabinets', 'kitchen-remodeling', 'bathroom-remodeling'].includes(service.slug) ? 'Metro Atlanta, GA' : 'Atlanta, GA';

  return {
    title: `${service.title} in ${area} | Factory Direct | AGS Stones`,
    description: `Get factory-direct ${service.title.toLowerCase()} in Atlanta & Duluth, GA. AGS Stones provides custom fabrication and flawless professional installation. Get a free estimate today!`,
    keywords: service.keywords.join(', '),
    alternates: {
      canonical: `https://www.agsstonefabricators.com/services/${service.slug}`,
    },
    openGraph: {
      url: `https://www.agsstonefabricators.com/services/${service.slug}`,
      title: `${service.title} in Atlanta, GA | AGS Stones`,
      description: `Get factory-direct ${service.title.toLowerCase()} in Atlanta & Duluth, GA. AGS Stones provides custom fabrication and flawless professional installation. Get a free estimate today!`,
      images: [{ url: service.image }]
    }
  };
}

export default function ServicePage({ params }: { params: { slug: string } }) {
  const service = services.find(s => s.slug === params.slug);

  if (!service) {
    notFound();
  }

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    serviceType: service.title,
    description: service.shortDesc,
    url: `${SITE}/services/${service.slug}`,
    provider: { '@id': ORG_ID },
    offers: offerFor(service.slug, `${SITE}/services/${service.slug}`),
    areaServed: { '@type': 'AdministrativeArea', name: 'Metro Atlanta, Georgia' },
  };

  return (
    <div className="font-sans text-gray-900 bg-[#0a0a0a] min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs(['Services', '/services'], [service.title, `/services/${service.slug}`])) }} />
      <Header />
      <main>
        <Suspense fallback={<div className="h-screen bg-[#0a0a0a]"></div>}>
          <ServiceDynamicContent service={service} facts={<ShortAnswer title={service.title} prefix={service.slug} />} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

