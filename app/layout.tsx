import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import SiteMotion from "../components/motion/SiteMotion";
import { ORGANIZATION } from "@/lib/business";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.agsstonefabricators.com"),
  title: {
    default: "Quartz & Granite Countertops in Atlanta, GA | AGS Stones",
    // page titles already carry the brand
    template: "%s",
  },
  description: "Get factory-direct kitchen countertops and premium cabinetry. AGS Stones is the top custom fabricator in Duluth, GA. Serving Atlanta, Alpharetta, Roswell, and Johns Creek.",
  keywords: ["granite countertops near me", "granite fabricators near me", "quartz countertops near me", "stone suppliers atlanta", "duluth granite company", "ags stones", "kitchen remodeling", "bathroom vanities"],
  authors: [{ name: "AGS Stones & Cabinets" }],
  creator: "AGS Stones & Cabinets",
  publisher: "AGS Stones & Cabinets",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  // No fixed og:url / canonical here: every page sets its own, otherwise
  // pages without one would inherit the home URL.
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "AGS Stones & Cabinets | Local Granite Countertops Near You",
    description: "Stop searching. You found the best granite countertops near you. Buy direct from our Duluth factory and save.",
    siteName: "AGS Stones & Cabinets",
    images: [
      {
        url: "https://www.agsstonefabricators.com/images/projects/kitchen-navy-cabinets-white-quartz-waterfall-island-atlanta.jpg",
        width: 1600,
        height: 1200,
        alt: "Navy blue kitchen cabinets with white quartz waterfall island countertop, fabricated and installed by AGS Stones in Atlanta, GA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AGS Stones & Cabinets | Local Granite Countertops Near You",
    description: "Stop searching. You found the best granite countertops near you. Buy direct from our Duluth factory and save.",
    images: ["https://www.agsstonefabricators.com/images/projects/kitchen-navy-cabinets-white-quartz-waterfall-island-atlanta.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/images/brand/ags-icon.png" />
        <link rel="apple-touch-icon" href="/images/brand/ags-icon.png" />
      </head>
      <body className="bg-white text-gray-800 antialiased overflow-x-hidden selection:bg-secondary selection:text-white font-sans" suppressHydrationWarning>
        {/* Inline script on purpose: the browser paints the top of the page before parsing the rest. */}
        <script dangerouslySetInnerHTML={{ __html: '0' }} />
        {/* JSON-LD Structured Data */}
        <script
          id="layout-business-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(ORGANIZATION),
          }}
        />
        {/* Tracking (Google Ads gtag.js + Meta Pixel).
            The gtag/fbq queues are created right away, so every call made by
            the page (PageView, Lead, conversions) is recorded. The two heavy
            third-party scripts (~420 KB, ~1.4 s of main-thread work on a
            mid-range phone) are only downloaded on the visitor's first
            interaction or 3.5 s after the page has loaded, whichever comes
            first; they then flush the queued events. */}
        <Script id="tracking-loader" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', 'AW-16885125181');

            !function(f){if(f.fbq)return;var n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[]}(window);
            fbq('init', '1660874861583892');
            fbq('track', 'PageView');

            (function(){
              var done = false;
              var events = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel', 'mousemove'];
              function load() {
                if (done) return;
                done = true;
                events.forEach(function(ev){ window.removeEventListener(ev, load, true); });
                [
                  'https://www.googletagmanager.com/gtag/js?id=AW-16885125181',
                  'https://connect.facebook.net/en_US/fbevents.js'
                ].forEach(function(src){
                  var s = document.createElement('script');
                  s.async = true;
                  s.src = src;
                  document.head.appendChild(s);
                });
              }
              window.__loadTracking = load;
              events.forEach(function(ev){ window.addEventListener(ev, load, { capture: true, passive: true }); });
              function startTimer(){ setTimeout(load, 3500); }
              if (document.readyState === 'complete') startTimer();
              else window.addEventListener('load', startTimer);
            })();
          `}
        </Script>
        {/* Rendered as raw HTML so React does not preload the image: that
            preload fired a second, duplicate PageView on every visit. */}
        <noscript
          dangerouslySetInnerHTML={{
            __html: '<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=1660874861583892&ev=PageView&noscript=1" alt="" />',
          }}
        />
        {/* End Meta Pixel Code */}
        <Script id="conversion-tracking" strategy="afterInteractive">
          {`
            function gtag_report_conversion(url) {
              var sent = false;
              var callback = function () {
                if (sent) return;
                sent = true;
                if (typeof(url) != 'undefined') {
                  window.location = url;
                }
              };
              gtag('event', 'conversion', {
                  'send_to': 'AW-16885125181/R1mQCP6Dm5McEL2guvM-',
                  'event_callback': callback
              });
              // Never leave a tap-to-call hanging if gtag.js is still loading
              // or blocked (ad blockers): dial anyway after 1.5 s.
              setTimeout(callback, 1500);
              return false;
            }

            document.addEventListener('DOMContentLoaded', function() {
              document.body.addEventListener('click', function(e) {
                var target = e.target.closest('a[href^="tel:"]');
                if (target) {
                  e.preventDefault();
                  gtag_report_conversion(target.href);
                }
              });
            });
          `}
        </Script>
        {children}
        <SiteMotion />
      </body>
    </html>
  );
}