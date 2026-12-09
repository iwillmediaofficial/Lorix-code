import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: async () => ({ env: {} }) }));

const { looksLikeImage, mediaKeysIn } = await import('@/lib/media');

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]).buffer;
const text = (s: string) => new TextEncoder().encode(s.padEnd(16, '\0')).buffer;

describe('looksLikeImage', () => {
  it('accepts real image headers', () => {
    expect(looksLikeImage(bytes(0x89, 0x50, 0x4e, 0x47), 'image/png')).toBe(true);
    expect(looksLikeImage(bytes(0xff, 0xd8, 0xff, 0xe0), 'image/jpeg')).toBe(true);
    expect(looksLikeImage(text('RIFF\0\0\0\0WEBPVP8 '), 'image/webp')).toBe(true);
    expect(looksLikeImage(text('\0\0\0\x1cftypavif'), 'image/avif')).toBe(true);
  });
  it('rejects files that only claim to be images', () => {
    expect(looksLikeImage(text('hello'), 'image/png')).toBe(false);
    expect(looksLikeImage(bytes(0x89, 0x50, 0x4e, 0x47), 'image/jpeg')).toBe(false);
    expect(looksLikeImage(text('<svg'), 'image/svg+xml')).toBe(false);
  });
});

describe('mediaKeysIn', () => {
  it('finds uploaded images in a cover URL and Markdown body', () => {
    const md = 'Intro\n\n![a](/media/blog/2026/12/one-28ac8abe.webp)\n\n![b](https://example.com/x.png)\n![c](/media/blog/2026/11/two-1.jpg) again ![a](/media/blog/2026/12/one-28ac8abe.webp)';
    expect(mediaKeysIn(md)).toEqual(['blog/2026/12/one-28ac8abe.webp', 'blog/2026/11/two-1.jpg']);
    expect(mediaKeysIn('/media/blog/2026/12/cover-dc7662f1.webp')).toEqual(['blog/2026/12/cover-dc7662f1.webp']);
    expect(mediaKeysIn(null)).toEqual([]);
  });
  it('ignores paths outside the blog folder', () => {
    expect(mediaKeysIn('/media/../secret.png /media/other/2026/12/x.png')).toEqual([]);
  });
});
