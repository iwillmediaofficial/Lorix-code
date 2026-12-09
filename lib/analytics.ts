/** Google Tag Manager container. Empty means no tracking (local dev, tests). */
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? '';

export const CONSENT_KEY = 'lorix-consent';
export type Consent = 'granted' | 'denied';

type DataLayerEvent = Record<string, unknown> & { event: string };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Sends an event to GTM. Safe to call before GTM loads or when tracking is off. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  (window.dataLayer = window.dataLayer || []).push({ event, ...params } satisfies DataLayerEvent);
}

/** Works out which contact event a link is, if any. */
export function contactEventFor(href: string): string | null {
  const h = href.trim().toLowerCase();
  if (h.startsWith('tel:')) return 'phone_click';
  if (h.startsWith('mailto:')) return 'email_click';
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com\/send)/.test(h)) return 'whatsapp_click';
  return null;
}

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(c: Consent) {
  try { localStorage.setItem(CONSENT_KEY, c); } catch {}
  window.gtag?.('consent', 'update', consentState(c));
  track('consent_update', { consent: c });
}

export function consentState(c: Consent) {
  // Advertising signals stay off: the site uses analytics only.
  return { analytics_storage: c };
}

/**
 * Runs before GTM: Consent Mode v2 defaults (everything denied until the visitor says yes),
 * re-applies a saved choice, then loads the container.
 */
export function bootstrapScript(id: string) {
  return `(function(w,d){w.dataLayer=w.dataLayer||[];function g(){w.dataLayer.push(arguments)}w.gtag=g;
g('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
g('set','ads_data_redaction',true);g('set','url_passthrough',false);
try{var c=localStorage.getItem('${CONSENT_KEY}');if(c==='granted'){g('consent','update',{analytics_storage:'granted'})}}catch(e){}
w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${id}';d.head.appendChild(s);
})(window,document);`;
}
