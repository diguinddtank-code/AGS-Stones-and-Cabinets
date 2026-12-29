import React from 'react';
import Link from 'next/link';
import { cityMiles, GOOGLE_PROFILE, GOOGLE_RATING, NAP, SERVICE_FACTS } from '@/lib/business';

// The facts a homeowner (or an AI assistant answering one) asks for first,
// in one plain passage and one table, right below the opening.
export default function ShortAnswer({ title, prefix, cityId, cityName }: { title: string; prefix: string; cityId?: string; cityName?: string }) {
  const f = SERVICE_FACTS[prefix];
  if (!f) return null;
  const miles = cityId ? cityMiles(cityId) : undefined;
  const place = cityName ? `${cityName}, GA` : 'Metro Atlanta';
  const rows: [string, React.ReactNode][] = [
    ['Typical price', <>{f.price}. <Link href="/countertop-prices" className="underline decoration-secondary underline-offset-4">See the full price list</Link></>],
    ['Timeline', f.time],
    ['Who does the work', 'Measured, cut and installed by AGS, not a broker'],
    ['Shop and showroom', <>{NAP.street}, {NAP.city}, {NAP.region} {NAP.zip}{miles ? `, about ${miles} miles from the center of ${cityName}` : ''}</>],
    ['Open', NAP.hours],
    ['Google rating', <a key="g" href={GOOGLE_PROFILE} target="_blank" rel="noopener noreferrer" className="underline decoration-secondary underline-offset-4">{GOOGLE_RATING} out of 5, read the reviews</a>],
  ];
  return (
    <section aria-labelledby="short-answer" className="px-4 pt-12 md:pt-16">
      <div className="container mx-auto grid max-w-6xl gap-8 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:p-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-secondary md:text-sm">The short answer</p>
          <h2 id="short-answer" className="font-serif text-2xl font-bold leading-tight text-primary md:text-4xl">{title} in {place}</h2>
          <p className="mt-4 leading-relaxed text-gray-600">
            AGS Stones &amp; Cabinets makes and installs {f.what} for homes in {place}, from its own shop in Duluth{miles ? ` about ${miles} miles away` : ''}. Typical price: {f.price}. You choose the slab in person, and estimates are free at <a href="tel:4049524534" className="whitespace-nowrap font-semibold text-primary">{NAP.phone}</a>.
          </p>
        </div>
        <dl className="divide-y divide-gray-100 lg:col-span-7">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10.5rem_1fr] sm:gap-4">
              <dt className="text-sm font-semibold text-gray-500">{k}</dt><dd className="font-medium text-primary">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
