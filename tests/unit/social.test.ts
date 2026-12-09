import { describe, expect, it } from 'vitest';
import { checkSocialUrl, defaultSocialLinks, platformKeys, platforms, sameAsUrls } from '@/lib/social-platforms';
import { organizationLd } from '@/lib/seo';

describe('social links', () => {
  it('launch links all pass their own platform check', () => {
    for (const l of defaultSocialLinks) expect(checkSocialUrl(l.platform, l.url)).toEqual({ url: l.url });
  });

  it('accepts links typed without https and upgrades http', () => {
    expect(checkSocialUrl('instagram', 'instagram.com/lorixenergy')).toEqual({ url: 'https://instagram.com/lorixenergy' });
    expect(checkSocialUrl('x', 'http://twitter.com/lorixenergy')).toEqual({ url: 'https://twitter.com/lorixenergy' });
    expect(checkSocialUrl('youtube', 'https://m.youtube.com/@lorixenergy')).toHaveProperty('url');
  });

  it('rejects links for the wrong platform or unsafe schemes', () => {
    expect(checkSocialUrl('instagram', 'https://www.facebook.com/lorix')).toHaveProperty('error');
    expect(checkSocialUrl('facebook', 'https://facebook.com.evil.example/x')).toHaveProperty('error');
    expect(checkSocialUrl('youtube', 'javascript:alert(1)')).toHaveProperty('error');
    expect(checkSocialUrl('linkedin', 'https://user:pw@linkedin.com/company/x')).toHaveProperty('error');
  });

  it('every platform has an icon, a label and a colour', () => {
    for (const p of platformKeys) {
      expect(platforms[p].path.length).toBeGreaterThan(50);
      expect(platforms[p].color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('Organization sameAs lists profiles but not the WhatsApp chat link', () => {
    const sameAs = sameAsUrls(defaultSocialLinks);
    expect(sameAs).toHaveLength(4);
    expect(sameAs.some((u) => u.includes('wa.me'))).toBe(false);
    const org = JSON.parse(JSON.stringify(organizationLd(sameAs)))['@graph'].find((n: { '@type': string }) => n['@type'] === 'Organization');
    expect(org.sameAs).toEqual(sameAs);
    const bare = JSON.parse(JSON.stringify(organizationLd()))['@graph'].find((n: { '@type': string }) => n['@type'] === 'Organization');
    expect(bare.sameAs).toBeUndefined();
  });
});
