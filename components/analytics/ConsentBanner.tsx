'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readConsent, saveConsent, type Consent } from '@/lib/analytics';

export const OPEN_CONSENT_EVENT = 'lorix:consent-open';

/** Small cookie notice. Analytics cookies stay off until the visitor accepts. */
export function ConsentBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (readConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;
  const choose = (c: Consent) => { saveConsent(c); setOpen(false); };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-24 z-50 max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-[0_20px_50px_-12px_rgb(8_21_63/0.35)] md:bottom-8 md:left-8 md:right-auto"
    >
      <p>
        We use analytics cookies to understand how visitors use our site and improve it. No advertising.{' '}
        <Link href="/privacy-policy#analytics" className="font-semibold text-[#0062D6] underline underline-offset-2">Learn more</Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => choose('granted')} className="btn btn-primary !px-5 !py-2">
          Accept
        </button>
        <button type="button" onClick={() => choose('denied')} className="btn btn-outline !px-5 !py-2 text-navy-900">
          Decline
        </button>
      </div>
    </div>
  );
}

/** Footer link that reopens the banner so visitors can change their mind. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
      Cookie settings
    </button>
  );
}
