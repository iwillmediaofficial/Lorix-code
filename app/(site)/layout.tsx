import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Motion } from '@/components/Motion';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { Analytics } from '@/components/analytics/Analytics';
import { JsonLd, organizationLd } from '@/lib/seo';
import { getSocialLinks } from '@/lib/social';
import { sameAsUrls } from '@/lib/social-platforms';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const social = await getSocialLinks();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:font-bold">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer social={social} />
      <WhatsAppButton />
      <Motion />
      <Analytics />
      <JsonLd data={organizationLd(sameAsUrls(social))} />
    </>
  );
}
