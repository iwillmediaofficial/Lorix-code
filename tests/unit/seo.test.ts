import { describe, expect, it } from 'vitest';
import { blogPostingLd, breadcrumbLd, faqLd, organizationLd, productLd } from '@/lib/seo';
import { allFaqs, faqGroups } from '@/content/faq';
import { lfpBattery, sodiumIon } from '@/content/products';

const roundTrip = (o: object) => JSON.parse(JSON.stringify(o));

describe('structured data', () => {
  it('organisation graph has company, both offices and website', () => {
    const g = roundTrip(organizationLd())['@graph'];
    const org = g.find((n: { '@type': string }) => n['@type'] === 'Organization');
    expect(org.legalName).toBe('LORIX ENERGY PRIVATE LIMITED');
    expect(org.logo.url).toMatch(/^https:\/\/.+\.png$/);
    expect(org.telephone).toBe('+919633340051');
    const offices = g.filter((n: { '@type': string }) => n['@type'] === 'LocalBusiness');
    expect(offices.map((o: { address: { postalCode: string } }) => o.address.postalCode)).toEqual(['682021', '641009']);
    expect(g.some((n: { '@type': string }) => n['@type'] === 'WebSite')).toBe(true);
  });

  it('FAQ page has 15–25 unique questions with answers', () => {
    expect(allFaqs.length).toBeGreaterThanOrEqual(15);
    expect(allFaqs.length).toBeLessThanOrEqual(25);
    expect(new Set(allFaqs.map((f) => f.q)).size).toBe(allFaqs.length);
    expect(new Set(faqGroups.map((g) => g.id)).size).toBe(faqGroups.length);
    const ld = faqLd(allFaqs);
    expect(ld.mainEntity.every((q) => q.name && q.acceptedAnswer.text)).toBe(true);
  });

  it('products never carry prices or ratings', () => {
    for (const p of [lfpBattery, sodiumIon]) {
      const ld = productLd(p, { name: p.name, description: 'x', category: 'y', image: '/a.webp' });
      expect(ld).not.toHaveProperty('offers');
      expect(ld).not.toHaveProperty('aggregateRating');
      expect(ld.image).toBe('https://lorixenergy.com/a.webp');
    }
    const lfp = productLd(lfpBattery, { name: 'n', description: 'd', category: 'c' });
    expect(JSON.stringify(lfp)).not.toContain('To be confirmed');
  });

  it('blog posting uses absolute image and company author for staff accounts', () => {
    const post = { slug: 's', title: 't', excerpt: 'e', published_at: '2026-12-01T00:00:00Z', updated_at: '', cover_url: '/media/blog/c.webp', author_name: 'LORIX Admin', tags: ['solar'], reading_minutes: 4 };
    const ld = roundTrip(blogPostingLd(post));
    expect(ld.image[0]).toBe('https://lorixenergy.com/media/blog/c.webp');
    expect(ld.author['@type']).toBe('Organization');
    expect(ld.dateModified).toBe(post.published_at);
    expect(roundTrip(blogPostingLd({ ...post, author_name: 'Anu Joseph', cover_url: 'https://media.lorixenergy.com/x.webp' })).author['@type']).toBe('Person');
  });

  it('breadcrumb home item has no trailing slash duplication', () => {
    const ld = breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }]);
    expect(ld.itemListElement.map((i) => i.item)).toEqual(['https://lorixenergy.com', 'https://lorixenergy.com/faq']);
  });
});

describe('faq grouping', async () => {
  const { groupFaqs, topicId } = await import('@/lib/faq-format');
  it('keeps topic order by first question and builds anchors', () => {
    const g = groupFaqs([
      { topic: 'B topic', question: 'q1', answer: 'a1' },
      { topic: 'A & more', question: 'q2', answer: 'a2' },
      { topic: 'B topic', question: 'q3', answer: 'a3' },
    ]);
    expect(g.map((x) => x.title)).toEqual(['B topic', 'A & more']);
    expect(g[0].items.map((i) => i.q)).toEqual(['q1', 'q3']);
    expect(topicId('Warranty, installation and service')).toBe('warranty-installation-and-service');
  });
  it('seed migration matches the launch FAQ set', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync('supabase/migrations/20261209000008_faqs.sql', 'utf8');
    for (const f of allFaqs) expect(sql).toContain(`'${f.q.replace(/'/g, "''")}'`);
    expect(faqGroups.map((g) => g.id)).toEqual(faqGroups.map((g) => topicId(g.title)));
  });
});
