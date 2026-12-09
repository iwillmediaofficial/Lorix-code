import { describe, expect, it } from 'vitest';
import { hostAction } from '@/lib/canonical-host';

describe('hostAction', () => {
  it('redirects www to the bare domain, keeping path and query', () => {
    expect(hostAction(new URL('https://www.lorixenergy.com/blog/a?x=1'))).toEqual({ redirect: 'https://lorixenergy.com/blog/a?x=1' });
  });
  it('serves the bare domain as is', () => {
    expect(hostAction(new URL('https://lorixenergy.com/'))).toBeNull();
  });
  it('marks the workers.dev address noindex', () => {
    expect(hostAction(new URL('https://lorix-website.iwillmediaofficial.workers.dev/'))).toEqual({ noindex: true });
  });
  it('leaves localhost alone', () => {
    expect(hostAction(new URL('http://localhost:3000/'))).toBeNull();
  });
});
