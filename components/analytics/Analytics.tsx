'use client';

import Script from 'next/script';
import { useEffect } from 'react';
import { GTM_ID, bootstrapScript, contactEventFor, track } from '@/lib/analytics';
import { ConsentBanner } from './ConsentBanner';

/** Google Tag Manager with Consent Mode v2, plus site-wide WhatsApp / phone / email click events. */
export function Analytics() {
  useEffect(() => {
    if (!GTM_ID) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      const event = contactEventFor(a.getAttribute('href') ?? '');
      if (!event) return;
      track(event, {
        link_url: a.href.split('?')[0],
        link_text: (a.getAttribute('aria-label') || a.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80),
        page_path: location.pathname,
      });
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  if (!GTM_ID) return null;
  return (
    <>
      <Script id="gtm" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: bootstrapScript(GTM_ID) }} />
      <ConsentBanner />
    </>
  );
}
