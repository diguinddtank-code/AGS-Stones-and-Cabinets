import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

const CITIES = ['Atlanta', 'Duluth', 'Alpharetta', 'Roswell', 'Johns Creek', 'Suwanee', 'Marietta', 'Sandy Springs', 'Buckhead'];

const Footer: React.FC = () => {
  return (
    <footer className="bg-primary text-gray-400 py-12 border-t border-gray-800 text-sm">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-1 md:col-span-1">
                 <Image 
                    src="/images/brand/ags-logo.png" 
                    alt="AGS Stones & Cabinets Logo" 
                    className="h-20 w-auto mb-4 brightness-0 invert"
                    width={200}
                    height={80}
                  />
                  <p className="mb-4">
                      AGS Stones & Cabinets: Your premier destination for luxury stone surfaces and custom cabinetry in Georgia.
                  </p>
                  <div className="text-xs text-gray-500">
                    <p className="font-bold text-gray-400 mb-1">Service Areas:</p>
                    <p>Atlanta, Duluth, Alpharetta, Johns Creek, Roswell, Suwanee, Sandy Springs, Norcross, Lawrenceville, Cumming, Milton.</p>
                  </div>
            </div>
            
            <div>
                <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">Navigation</h4>
                <ul className="space-y-2">
                    <li><Link href="/" className="hover:text-secondary transition-colors">Home</Link></li>
                    <li><Link href="/about" className="hover:text-secondary transition-colors">About Us</Link></li>
                    <li><Link href="/services" className="hover:text-secondary transition-colors">Our Services</Link></li>
                    <li><Link href="/countertop-prices" className="hover:text-secondary transition-colors">Countertop Prices</Link></li>
                    <li><Link href="/projects" className="hover:text-secondary transition-colors">Our Work</Link></li>
                    <li><Link href="/blog" className="hover:text-secondary transition-colors">Blog & Articles</Link></li>
                    <li><Link href="/kitchen-design" className="hover:text-secondary transition-colors">3D Kitchen Designer</Link></li>
                    <li><Link href="/faq" className="hover:text-secondary transition-colors">FAQ</Link></li>
                    <li><Link href="/contact" className="hover:text-secondary transition-colors">Contact Us</Link></li>
                    <li><Link href="/privacy-policy" className="hover:text-secondary transition-colors">Privacy Policy</Link></li>
                </ul>
            </div>

            <div>
                <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">Local Services</h4>
                <ul className="space-y-2">
                    <li><Link href="/granite-countertops-atlanta-ga" className="hover:text-secondary">Granite in Atlanta, GA</Link></li>
                    <li><Link href="/granite-countertops-duluth-ga" className="hover:text-secondary">Granite in Duluth, GA</Link></li>
                    <li><Link href="/granite-countertops-alpharetta-ga" className="hover:text-secondary">Granite in Alpharetta, GA</Link></li>
                    <li><Link href="/granite-countertops-roswell-ga" className="hover:text-secondary">Granite in Roswell, GA</Link></li>
                    <li><Link href="/granite-countertops-johns-creek-ga" className="hover:text-secondary">Granite in Johns Creek, GA</Link></li>
                    <li><Link href="/granite-countertops-marietta-ga" className="hover:text-secondary">Granite in Marietta, GA</Link></li>
                </ul>
            </div>

             <div>
                <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">Contact</h4>
                <address className="not-italic space-y-3">
                    <div className="flex gap-2">
                         <span className="text-secondary font-bold">HQ:</span>
                         <span>
                             4579 Abbotts Bridge Rd Suite -10<br/>
                             Duluth, GA 30097
                         </span>
                    </div>
                    <div className="flex gap-2">
                         <span className="text-secondary font-bold">Ph:</span>
                         <a href="tel:4049524534" className="hover:text-white transition-colors">(404) 952-4534</a>
                    </div>
                    <div className="flex gap-2">
                         <span className="text-secondary font-bold">Em:</span>
                         <a href="mailto:agsstonesandcabinets@gmail.com" className="min-w-0 break-all hover:text-white transition-colors">agsstonesandcabinets@gmail.com</a>
                    </div>
                    <p>Monday to Friday, 8:00 AM to 6:00 PM</p>
                    <p><a href="/review" rel="nofollow" className="border-b border-secondary pb-0.5 hover:text-white transition-colors">Review us on Google</a></p>
                </address>
            </div>
        </div>

        <nav aria-label="Services by city" className="mb-8 grid gap-x-8 gap-y-3 border-t border-gray-800 pt-8 text-xs text-gray-500 md:grid-cols-2">
          {([['Quartz countertops', 'quartz-countertops'], ['Custom cabinets', 'cabinets']] as const).map(([label, prefix]) => (
            <p key={prefix} className="leading-6"><span className="mr-2 text-gray-400">{label} in</span>{CITIES.map((c) => <Link key={c} prefetch={false} href={`/${prefix}-${c.toLowerCase().replace(' ', '-')}-ga`} className="mr-3 inline-block hover:text-white">{c}</Link>)}</p>
          ))}
        </nav>

        
        <div className="border-t border-gray-800 pt-8 text-center text-xs flex flex-col md:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} AGS Stones and Cabinets. All rights reserved.</p>
            <p className="text-gray-600">
                Atlanta's trusted Granite, Quartz, and Cabinet specialists.
            </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;