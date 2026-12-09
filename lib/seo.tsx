import { site } from './site';
import type { Product } from '@/content/products';

const ORG_ID = `${site.url}/#org`;

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

/** Turns a site-relative path (e.g. /media/x.webp) into an absolute URL; leaves absolute URLs alone. */
export function absoluteUrl(pathOrUrl: string) {
  return /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${site.url}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

const telephone = site.phone.replace(/\s+/g, '');

function postalAddress(street: string, locality: string, region: string, postalCode: string) {
  return { '@type': 'PostalAddress', streetAddress: street, addressLocality: locality, addressRegion: region, postalCode, addressCountry: 'IN' };
}

/** Site-wide graph: the company, its two public offices and the website. Rendered once in the site layout. */
export function organizationLd(sameAs: string[] = []) {
  const offices = [
    {
      id: 'office',
      name: `${site.name} – Kochi office`,
      address: postalAddress(site.office.street, site.office.locality, 'Kerala', site.office.postalCode),
    },
    {
      id: 'coimbatore',
      name: `${site.name} – Coimbatore regional office`,
      address: postalAddress('35/9, Desabandhu Street, Ram Nagar', 'Coimbatore', 'Tamil Nadu', '641009'),
    },
  ];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: site.name,
        alternateName: 'LORIX',
        legalName: site.legalName.toUpperCase(),
        url: site.url,
        logo: { '@type': 'ImageObject', url: `${site.url}/brand/logo-tex.png`, width: 1024, height: 469 },
        image: `${site.url}/og.jpg`,
        description: site.description,
        slogan: site.tagline,
        email: site.email,
        telephone,
        address: postalAddress('21/152, Corrazone, Panadans, P.O. Kalamassery, Kochi University', 'Ernakulam', 'Kerala', '682022'),
        areaServed: { '@type': 'Country', name: 'India' },
        ...(sameAs.length ? { sameAs } : {}),
        knowsAbout: ['LFP battery energy storage', 'Hybrid solar inverters', 'Sodium-ion batteries', 'Residential solar storage'],
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            telephone,
            email: site.email,
            areaServed: 'IN',
            availableLanguage: ['English'],
          },
          { '@type': 'ContactPoint', contactType: 'sales', telephone, email: site.email, areaServed: 'IN' },
        ],
        subOrganization: offices.map((o) => ({ '@id': `${site.url}/#${o.id}` })),
      },
      ...offices.map((o) => ({
        '@type': 'LocalBusiness',
        '@id': `${site.url}/#${o.id}`,
        name: o.name,
        parentOrganization: { '@id': ORG_ID },
        url: `${site.url}/contact`,
        image: `${site.url}/og.jpg`,
        logo: `${site.url}/brand/logo-tex.png`,
        telephone,
        email: site.email,
        address: o.address,
        areaServed: { '@type': 'Country', name: 'India' },
      })),
      {
        '@type': 'WebSite',
        '@id': `${site.url}/#website`,
        url: site.url,
        name: site.name,
        description: site.description,
        inLanguage: 'en-IN',
        publisher: { '@id': ORG_ID },
      },
    ],
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${site.url}${it.path === '/' ? '' : it.path}` })),
  };
}

export function faqLd(faq: { q: string; a: string }[], path?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(path ? { '@id': `${site.url}${path}#faq`, url: `${site.url}${path}` } : {}),
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

/**
 * Product markup without offers or ratings: we publish no prices or reviews, and inventing them breaks Google's rules.
 * Specs come from content/products.ts so the markup always matches the visible table.
 */
export function productLd(p: Product, opts: { name: string; description: string; image?: string; category: string; extra?: { name: string; value: string }[] }) {
  const specProps = (p.specs ?? [])
    .map((s) => ({ name: s.label, value: [...new Set(s.values)].filter((v) => v !== 'To be confirmed').join(' / ') }))
    .filter((s) => s.value);
  const props = [...(opts.extra ?? []), ...specProps];
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${site.url}/products/${p.slug}#product`,
    name: opts.name,
    url: `${site.url}/products/${p.slug}`,
    description: opts.description,
    ...(opts.image ? { image: absoluteUrl(opts.image) } : {}),
    category: opts.category,
    brand: { '@type': 'Brand', name: site.name },
    manufacturer: { '@id': ORG_ID },
    ...(props.length ? { additionalProperty: props.map((x) => ({ '@type': 'PropertyValue', name: x.name, value: x.value })) } : {}),
  };
}

export function blogPostingLd(post: {
  slug: string; title: string; excerpt: string; published_at: string; updated_at: string; cover_url: string | null; author_name: string; tags: string[]; reading_minutes: number | null;
}) {
  const url = `${site.url}/blog/${post.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title.slice(0, 110),
    description: post.excerpt,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: post.published_at,
    dateModified: post.updated_at || post.published_at,
    inLanguage: 'en-IN',
    image: [absoluteUrl(post.cover_url ?? '/og.jpg')],
    author: post.author_name && !/lorix/i.test(post.author_name) // staff accounts like "LORIX Admin" are the company, not a person
      ? { '@type': 'Person', name: post.author_name, worksFor: { '@id': ORG_ID } }
      : { '@type': 'Organization', '@id': ORG_ID, name: site.name, url: site.url },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': `${site.url}/#website` },
    ...(post.tags?.length ? { keywords: post.tags.join(', ') } : {}),
    ...(post.reading_minutes ? { timeRequired: `PT${post.reading_minutes}M` } : {}),
  };
}
