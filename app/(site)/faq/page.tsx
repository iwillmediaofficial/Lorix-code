import type { Metadata } from 'next';
import Link from 'next/link';
import { CtaBand, Faq, PageHero } from '@/components/ui';
import { getFaqGroups } from '@/lib/faqs';
import { JsonLd, breadcrumbLd, faqLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'FAQ: Home Batteries, Hybrid Inverters & Solar Subsidy',
  description:
    'Answers to common questions about LORIX LFP batteries (5, 10, 16 kWh), hybrid solar inverters, system sizing, the PM Surya Ghar subsidy, net metering in Kerala, warranty and installation.',
  alternates: { canonical: '/faq' },
};

export default async function FaqPage() {
  const faqGroups = await getFaqGroups();
  const allFaqs = faqGroups.flatMap((g) => g.items);
  return (
    <>
      <PageHero
        eyebrow="Frequently asked questions"
        title={<>Straight answers about <span className="gradient-text">solar storage</span>.</>}
        intro="Everything homeowners and installers ask us about LORIX batteries, hybrid inverters, sizing, subsidies, warranty and buying. Can’t find your question? We reply within 24 hours."
      />

      <section className="py-16 lg:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[16rem_1fr]">
          <nav aria-label="FAQ topics" className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow mb-4 text-blue-600">Topics</p>
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {faqGroups.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`} className="inline-block rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy-900 transition-colors hover:border-blue-600 hover:text-blue-600 lg:rounded-lg lg:border-0 lg:px-3 lg:text-base">
                    {g.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-14">
            {faqGroups.map((g) => (
              <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-28">
                <h2 id={`${g.id}-h`} className="text-h3 mb-6 text-navy-900">{g.title}</h2>
                <Faq items={g.items} />
              </section>
            ))}
            <p className="text-slate-500">
              Want a recommendation for your home? Try the <Link href="/products#sizing" className="font-semibold text-blue-600 underline-offset-4 hover:underline">system sizing tool</Link> or{' '}
              <Link href="/contact" className="font-semibold text-blue-600 underline-offset-4 hover:underline">ask our team</Link>.
            </p>
          </div>
        </div>
      </section>

      <CtaBand title="Still have a question?" text="Call, email or WhatsApp us. We respond to every enquiry within 24 hours." />
      <JsonLd data={faqLd(allFaqs)} />
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])} />
    </>
  );
}
