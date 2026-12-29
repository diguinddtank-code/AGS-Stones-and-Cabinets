import type { Metadata } from "next";
import Script from "next/script";
import BlogPostClient from "../../../components/BlogPostClient";
import { blogContent } from "../../../lib/blogData";

export async function generateStaticParams() {
  return Object.keys(blogContent).map((slug) => ({
    slug,
  }));
}

// "September 25, 2026" -> "2026-09-25", the form search engines read
const iso = (d: string) => { const t = new Date(`${d} UTC`); return isNaN(+t) ? d : t.toISOString().slice(0, 10); };

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = blogContent[params.slug];
  
  if (!post) {
    return { title: 'Guide Not Found | AGS Stones & Cabinets' };
  }

  const canonicalUrl = `https://www.agsstonefabricators.com/blog/${params.slug}`;
  const imageUrl = `https://www.agsstonefabricators.com${post.image}`;
  const pageTitle = `${post.title} | Atlanta & Duluth, GA | AGS Stones`;

  return {
    title: pageTitle,
    description: post.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: pageTitle,
      description: post.excerpt,
      url: canonicalUrl,
      type: "article",
      publishedTime: iso(post.date),
      modifiedTime: iso(post.modifiedDate),
      siteName: "AGS Stones & Cabinets",
      locale: "en_US",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 675,
          alt: post.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: post.excerpt,
      images: [imageUrl],
    },
  };
}

export default function Page({ params }: { params: { slug: string } }) {
  const post = blogContent[params.slug];

  if (!post) {
    return <BlogPostClient slug={params.slug} />;
  }

  const canonicalUrl = `https://www.agsstonefabricators.com/blog/${params.slug}`;
  const imageUrl = `https://www.agsstonefabricators.com${post.image}`;

  // Complete Schema Graph (Inspired by top-ranking local home service sites)
  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://www.agsstonefabricators.com/#website",
        "url": "https://www.agsstonefabricators.com",
        "name": "AGS Stones & Cabinets",
        "description": "Factory-direct granite, quartz, and custom cabinetry fabrication in Duluth, GA and Metro Atlanta"
      },
      {
        "@type": "BlogPosting",
        "@id": `${canonicalUrl}#blogposting`,
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": canonicalUrl
        },
        "headline": post.title,
        "description": post.excerpt,
        "image": imageUrl,
        "datePublished": iso(post.date),
        "dateModified": iso(post.modifiedDate),
        "author": {
          "@type": "Organization",
          "name": "AGS Stones and Cabinets",
          "url": "https://www.agsstonefabricators.com"
        },
        "publisher": {
          "@type": "Organization",
          "name": "AGS Stones & Cabinets",
          "logo": {
            "@type": "ImageObject",
            "url": "https://www.agsstonefabricators.com/images/brand/ags-logo.png"
          }
        },
        "articleSection": post.category
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://www.agsstonefabricators.com"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Blog & Guides",
            "item": "https://www.agsstonefabricators.com/blog"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": post.title,
            "item": canonicalUrl
          }
        ]
      },
      ...(post.faqs && post.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${canonicalUrl}#faq`,
              "mainEntity": post.faqs.map((faq) => ({
                "@type": "Question",
                "name": faq.q,
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": faq.a
                }
              }))
            }
          ]
        : [])
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <BlogPostClient slug={params.slug} />
    </>
  );
}
