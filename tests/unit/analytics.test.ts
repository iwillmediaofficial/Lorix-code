import { describe, expect, it } from 'vitest';
import { bootstrapScript, consentState, contactEventFor } from '@/lib/analytics';

describe('contactEventFor', () => {
  it('spots phone, email and WhatsApp links', () => {
    expect(contactEventFor('tel:+919633340051')).toBe('phone_click');
    expect(contactEventFor('mailto:lorixenergy@gmail.com')).toBe('email_click');
    expect(contactEventFor('https://wa.me/919633340051?text=Hi')).toBe('whatsapp_click');
    expect(contactEventFor('https://api.whatsapp.com/send?phone=91')).toBe('whatsapp_click');
  });
  it('ignores other links', () => {
    expect(contactEventFor('/contact')).toBeNull();
    expect(contactEventFor('https://www.instagram.com/lorix')).toBeNull();
    expect(contactEventFor('https://example.com/?u=wa.me')).toBeNull();
  });
});

describe('consent', () => {
  it('denies everything by default and only ever grants analytics', () => {
    const js = bootstrapScript('GTM-TEST');
    expect(js).toContain("analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'");
    expect(js.indexOf("'consent','default'")).toBeLessThan(js.indexOf('gtm.js?id=GTM-TEST'));
    expect(consentState('granted')).toEqual({ analytics_storage: 'granted' });
  });
});
