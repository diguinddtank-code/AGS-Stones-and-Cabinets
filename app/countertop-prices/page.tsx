import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Phone } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { breadcrumbs, og, ORG_ID, SITE } from '@/lib/seo';
import { EXTRAS, NAP, PRICES, PRICES_UPDATED, priceUnit, range, type Price } from '@/lib/business';

const path = '/countertop-prices';
const title = 'Countertop Prices in Atlanta & Duluth, GA | AGS Stones';
const description = 'Installed prices from a Duluth, GA fabricator: granite from $45, quartz from $55, quartzite from $85 per sq ft. Templating, sink cutout and edges included.';

export const metadata: Metadata = { title, description, alternates: { canonical: `${SITE}${path}` }, ...og(path, title, description) };

const sizes = [
  { name: 'Small kitchen', sqft: 30 },
  { name: 'Average kitchen', sqft: 50 },
  { name: 'Kitchen with a large island', sqft: 70 },
];
const estimate = ['granite-1', 'granite-2', 'quartz-1', 'quartz-2', 'quartz-3', 'quartzite-1'].map((id) => PRICES.find((p) => p.id === id)!);
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

const included = ['Digital laser templating', 'The slab, cut and polished in our shop', 'One sink cutout', 'Standard eased or beveled edge', 'Delivery and installation'];
const questions = [
  { q: 'Who cuts and installs the stone?', a: 'AGS does both. The slab is cut in our Duluth shop and installed by our crew, so one company answers for the seams and the fit.' },
  { q: 'What does the price per square foot include?', a: 'Laser templating, cutting, a sink cutout, a standard edge, delivery and installation. Ask every shop for this list in writing: low per-foot specials often bill some of it separately.' },
  { q: 'What can raise the total?', a: 'Bold-veined slabs, waterfall sides, decorative edges, full-height backsplashes, extra cutouts, and removing the old countertop.' },
  { q: 'How long is the kitchen out of use?', a: 'About five days from laser measure to installation. The install itself usually takes 4 to 6 hours.' },
  { q: 'Can I see the slab before it is cut?', a: `Yes. Choose it in person at ${NAP.street}, ${NAP.city}, ${NAP.hours}.` },
  { q: 'What are the cabinets made of?', a: 'Plywood boxes with solid wood doors and frames, dovetail drawers and soft-close hardware. No particle board.' },
];
const faqs = [
  { q: 'How much do quartz countertops cost installed in Atlanta?', a: 'At AGS Stones in Duluth, most quartz runs $55 to $115 per square foot installed. An average 50 sq ft kitchen comes to about $2,750 to $5,750 depending on the pattern.' },
  { q: 'How much do granite countertops cost installed in Atlanta?', a: 'Level 1 granite usually runs $45 to $55 per square foot installed, with some colors as low as $35. Level 2 and 3 granite runs $60 to $85.' },
  { q: 'Is it cheaper to buy from a fabricator than from a big-box store?', a: 'Usually. Big-box stores hire a fabricator and add their margin. Buying direct from our shop typically saves 20% to 30%.' },
  { q: 'Why are some shops advertising lower prices per square foot?', a: 'Entry specials usually apply to a few in-stock colors and a minimum size. Compare the written total for your own layout, with cutouts, edges and tear-out listed, not the headline price.' },
];

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', '@id': `${SITE}${path}#webpage`, url: `${SITE}${path}`, name: title, description, dateModified: PRICES_UPDATED, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': ORG_ID }, publisher: { '@id': ORG_ID } },
    {
      '@type': 'OfferCatalog', name: 'Installed countertop and cabinet prices', provider: { '@id': ORG_ID },
      itemListElement: [...PRICES, ...EXTRAS].map((p) => ({
        '@type': 'Offer', priceCurrency: 'USD', seller: { '@id': ORG_ID }, areaServed: 'Metro Atlanta, Georgia',
        itemOffered: { '@type': 'Service', name: `${p.name}, installed`, description: p.examples },
        priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', minPrice: p.min, maxPrice: p.max, unitText: priceUnit(p), ...(p.unit === 'sq ft' ? { unitCode: 'FTK' } : {}) },
      })),
    },
    { '@type': 'FAQPage', mainEntity: [...questions, ...faqs].map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ],
};

const wrap = 'container mx-auto max-w-6xl px-4';
const eyebrow = 'mb-3 text-xs font-bold uppercase tracking-widest text-secondary md:text-sm';
const h2 = 'font-serif text-3xl font-bold leading-tight md:text-5xl';

function PriceTable({ caption, rows }: { caption: string; rows: Price[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <table className="w-full text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="sr-only"><tr><th scope="col">Item</th><th scope="col">Installed price</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((p) => (
            <tr key={p.id} className="align-baseline">
              <th scope="row" className="px-5 py-4 font-normal md:px-7"><span className="block font-bold text-primary md:text-lg">{p.name}</span><span className="block text-sm text-gray-500">{p.examples}</span></th>
              <td className="w-[9.5rem] px-5 py-4 text-right md:w-60 md:px-7"><span className="block font-bold tabular-nums text-primary md:text-xl">{range(p)}</span><span className="text-sm text-gray-500">{priceUnit(p)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-gray-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs(['Countertop prices', path])) }} />
      <Header />
      <main className="flex-grow">
        <section className="relative overflow-hidden bg-primary pb-28 pt-36 text-white md:pb-36 md:pt-48">
          <Image src="/images/projects/kitchen-white-raised-panel-cabinets-black-appliances-atlanta.jpg" alt="Kitchen with a white quartz waterfall island made and installed by AGS Stones" fill priority sizes="100vw" className="object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/60 to-primary/20" />
          <div className={`${wrap} relative`}>
            <h1 className="max-w-3xl font-serif text-4xl font-bold leading-[1.12] md:text-6xl">What countertops cost, <span className="bg-gradient-to-r from-[#eab308] via-[#fde047] to-[#eab308] bg-clip-text text-transparent">installed</span></h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/90 md:text-lg">Granite from $45, quartz from $55 and quartzite from $85 per square foot in Metro Atlanta. Templating, cutting, a sink cutout, a standard edge and installation are in the price.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/quote" className="flex items-center justify-center gap-2 rounded-xl bg-secondary px-7 py-4 font-bold text-white shadow-lg transition-colors hover:bg-yellow-600">Get my exact price <ArrowRight size={18} aria-hidden="true" /></Link>
              <a href="tel:4049524534" className="flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-black/30 px-7 py-4 font-bold transition-colors hover:bg-black/50"><Phone size={18} aria-hidden="true" /> {NAP.phone}</a>
            </div>
          </div>
        </section>

        <section className="relative z-10 -mt-10 rounded-t-[2.25rem] bg-white py-16 md:-mt-14 md:rounded-t-[3.5rem] md:py-24">
          <div className={`${wrap} grid gap-10 lg:grid-cols-12 lg:gap-12`}>
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-36">
                <p className={eyebrow}>Price list</p>
                <h2 className={`${h2} text-primary`}>Price by stone</h2>
                <p className="mt-4 leading-relaxed text-gray-600">Typical installed ranges from our Duluth shop. Your written quote depends on the slab, the layout and the edges.</p>
                <div className="mt-6 rounded-2xl bg-gray-50 p-6">
                  <h3 className="font-sans font-bold text-primary">Included in every price</h3>
                  <ul className="mt-3 space-y-2 text-[15px] text-gray-600">{included.map((t) => <li key={t} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />{t}</li>)}</ul>
                </div>
                <p className="mt-4 text-sm text-gray-500">Updated <time dateTime={PRICES_UPDATED}>December 29, 2026</time></p>
              </div>
            </div>
            <div className="lg:col-span-8">
              <PriceTable caption="Installed countertop prices per square foot, Metro Atlanta" rows={PRICES} />
              <h3 className="mb-5 mt-12 font-serif text-2xl font-bold text-primary md:text-3xl">Cabinets, backsplashes and extras</h3>
              <PriceTable caption="Installed prices for cabinets, backsplashes and upgrades" rows={EXTRAS} />
            </div>
          </div>
        </section>

        <section className="bg-primary py-16 text-white md:py-24">
          <div className={wrap}>
            <h2 className={h2}>What a whole kitchen comes to</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-white/75">Most Metro Atlanta kitchens have 45 to 60 square feet of countertop. These totals are the ranges above multiplied by the area.</p>
            <div className="mt-10 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04]">
              <table className="w-full min-w-[640px] text-left">
                <thead><tr className="align-bottom"><th scope="col" className="px-6 py-5 font-bold text-secondary">Stone</th>{sizes.map((s) => <th key={s.sqft} scope="col" className="px-4 py-5 font-bold">{s.name}<span className="block text-sm font-normal text-white/60">{s.sqft} sq ft</span></th>)}</tr></thead>
                <tbody className="divide-y divide-white/10 border-t border-white/10">
                  {estimate.map((p) => (
                    <tr key={p.id}><th scope="row" className="px-6 py-4 font-semibold">{p.name}</th>{sizes.map((s) => <td key={s.sqft} className="px-4 py-4 tabular-nums text-white/85">{usd(p.min * s.sqft)} to {usd(p.max * s.sqft)}{p.plus ? '+' : ''}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="bg-gray-50 py-16 md:py-24">
          <div className={wrap}>
            <h2 className={`${h2} max-w-2xl text-primary`}>Six questions to ask any countertop shop</h2>
            <dl className="mt-10 grid gap-5 md:grid-cols-2">
              {questions.map((f) => <div key={f.q} className="rounded-2xl border border-gray-200 bg-white p-6 md:p-7"><dt className="text-lg font-bold text-primary">{f.q}</dt><dd className="mt-2 leading-relaxed text-gray-600">{f.a}</dd></div>)}
            </dl>
          </div>
        </section>

        <section className="py-16 md:py-24">
          <div className="container mx-auto max-w-3xl px-4">
            <h2 className={`${h2} mb-8 text-center text-primary`}>Price questions</h2>
            <div className="space-y-3">
              {faqs.map((f) => (
                <details key={f.q} className="group rounded-xl border border-gray-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-primary">{f.q}<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-secondary transition-transform group-open:rotate-180" /></summary>
                  <p className="px-5 pb-5 leading-relaxed text-gray-600">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-8 text-center text-gray-600">Read more: <Link className="underline decoration-secondary underline-offset-4" href="/blog/how-much-do-countertops-cost-atlanta-duluth">what changes the cost of a countertop</Link>, <Link className="underline decoration-secondary underline-offset-4" href="/services/countertops">how we make countertops</Link>, or <Link className="underline decoration-secondary underline-offset-4" href="/kitchen-design">try the stones in 3D</Link>.</p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
