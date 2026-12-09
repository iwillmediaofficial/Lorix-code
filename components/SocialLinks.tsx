import { platforms, type SocialLink, type SocialPlatform } from '@/lib/social-platforms';

export function SocialIcon({ platform, className = 'h-5 w-5' }: { platform: SocialPlatform; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d={platforms[platform].path} />
    </svg>
  );
}

const verb = (p: SocialPlatform) => (p === 'whatsapp' ? 'Chat with LORIX Energy on WhatsApp' : `LORIX Energy on ${platforms[p].label}`);

/**
 * Round brand icons. "dark" sits on navy (white icons that fill with the brand colour on hover);
 * "light" sits on white cards (icons in brand colour that fill on hover).
 */
export function SocialLinks({ links, tone = 'dark', className = '' }: { links: SocialLink[]; tone?: 'dark' | 'light'; className?: string }) {
  if (!links.length) return null;
  return (
    <ul className={`flex flex-wrap gap-2.5 ${className}`}>
      {links.map((l) => (
        <li key={l.platform}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={`${verb(l.platform)} (opens in a new tab)`}
            title={platforms[l.platform].label}
            style={{ '--brand': platforms[l.platform].color } as React.CSSProperties}
            className={`social-icon social-${l.platform} grid h-11 w-11 place-items-center rounded-full border transition-all duration-300 hover:-translate-y-0.5 focus-visible:-translate-y-0.5 ${
              tone === 'dark'
                ? 'border-white/15 bg-white/[0.06] text-white hover:border-transparent focus-visible:border-transparent'
                : 'border-line bg-white text-[var(--brand)] hover:border-transparent hover:text-white focus-visible:border-transparent focus-visible:text-white'
            }`}
          >
            <SocialIcon platform={l.platform} />
          </a>
        </li>
      ))}
    </ul>
  );
}
