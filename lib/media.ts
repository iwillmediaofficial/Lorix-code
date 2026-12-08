import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

/** Just the parts of the R2 bucket binding we use (keeps us free of the workers-types package). */
export type R2Object = { body: ReadableStream; httpEtag: string; size: number; httpMetadata?: { contentType?: string } };
type R2Bucket = {
  put(key: string, value: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  get(key: string): Promise<R2Object | null>;
  delete(keys: string | string[]): Promise<void>;
};

export async function mediaBucket(): Promise<R2Bucket | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return ((env as unknown as { MEDIA?: R2Bucket }).MEDIA ?? null);
  } catch {
    return null;
  }
}

/** Public base URL for uploaded media: the R2 custom domain in production, or the /media route. */
export const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_URL || '/media').replace(/\/$/, '');

export const MEDIA_KEY = /^blog\/\d{4}\/\d{2}\/[a-z0-9-]{1,80}\.(webp|jpg|png|avif)$/;

export const ALLOWED_TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/avif': 'avif',
};

/** R2 keys of uploaded images referenced in a piece of text (a cover URL or Markdown body). */
export function mediaKeysIn(text: string | null | undefined): string[] {
  if (!text) return [];
  const base = MEDIA_BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:${base}|/media)/(blog/\\d{4}/\\d{2}/[a-z0-9-]{1,80}\\.(?:webp|jpg|png|avif))`, 'g');
  return [...new Set([...text.matchAll(re)].map((m) => m[1]).filter((k) => MEDIA_KEY.test(k)))];
}

/** Checks the first bytes of a file really are the image format its type claims. */
export function looksLikeImage(buf: ArrayBuffer, type: string): boolean {
  const b = new Uint8Array(buf.slice(0, 16));
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  switch (type) {
    case 'image/png': return b[0] === 0x89 && ascii(1, 4) === 'PNG';
    case 'image/jpeg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
    case 'image/avif': return ascii(4, 8) === 'ftyp' && /^(avif|avis|mif1|msf1)$/.test(ascii(8, 12));
    default: return false;
  }
}
