import 'server-only';
import { select, dbConfigured } from './db';
import { defaultSocialLinks, isPlatform, type SocialLink } from './social-platforms';

type Row = { platform: string; url: string | null };

/** Social links shown on the site, in admin order. Falls back to the launch set if the database is unreachable. */
export async function getSocialLinks(): Promise<SocialLink[]> {
  if (!dbConfigured) return defaultSocialLinks;
  try {
    // Every page reads this (footer), so re-read hourly rather than every few minutes. Saving in /admin refreshes it at once;
    // edits made straight in the database show up within the hour.
    const rows = await select<Row[]>('social_links?select=platform,url&active=eq.true&url=not.is.null&order=sort_order.asc,created_at.asc', ['social'], 3600);
    return rows.filter((r): r is SocialLink => isPlatform(r.platform) && Boolean(r.url));
  } catch (e) {
    console.error('getSocialLinks failed', e);
    return defaultSocialLinks;
  }
}
