/** The one address search engines should see. www and the workers.dev URL are secondary. */
export const CANONICAL_HOST = 'lorixenergy.com';

/**
 * Decides what to do with a request before Next.js sees it:
 * - www.lorixenergy.com -> permanent redirect to the same path on lorixenergy.com
 * - *.workers.dev -> serve it, but tell search engines not to index it (avoids duplicate content)
 * - anything else -> serve normally
 */
export function hostAction(url: URL): { redirect: string } | { noindex: true } | null {
  const host = url.hostname.toLowerCase();
  if (host === `www.${CANONICAL_HOST}`) {
    return { redirect: `https://${CANONICAL_HOST}${url.pathname}${url.search}` };
  }
  if (host.endsWith('.workers.dev')) return { noindex: true };
  return null;
}
