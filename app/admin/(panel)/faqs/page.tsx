import Link from 'next/link';
import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle, Empty } from '@/components/admin/ui';
import { FaqRowActions, FaqTopicActions } from '@/components/admin/FaqRowActions';
import type { EditableFaq } from '@/components/admin/FaqForm';

export const metadata = { title: 'FAQs' };

export default async function FaqsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireStaff();
  const rows = await staffJson<EditableFaq[]>('faqs?select=id,topic,question,answer,sort_order,active&order=sort_order.asc,created_at.asc').catch(() => null);
  const { saved } = await searchParams;
  const list = rows ?? [];
  const topics = [...new Set(list.map((r) => r.topic))];
  const shown = list.filter((r) => r.active).length;
  return (
    <>
      <PageTitle title="FAQs" sub={`${shown} questions shown on the FAQ page${list.length > shown ? `, ${list.length - shown} hidden` : ''}, in ${topics.length} topics.`}>
        <a href="/faq" target="_blank" className="btn btn-outline">View on site ↗</a>
        <Link href="/admin/faqs/new" className="btn btn-primary">Add question</Link>
      </PageTitle>
      {saved === '1' && <p role="status" className="mb-4 rounded-xl bg-green-400/15 px-4 py-3 text-sm font-semibold text-green-700">Question added.</p>}
      {rows === null ? (
        <Empty>Could not load the FAQs. Refresh the page to try again.</Empty>
      ) : list.length === 0 ? (
        <Empty>No questions yet. <Link href="/admin/faqs/new" className="link">Add the first one</Link>. Until then the site shows the original 24 questions.</Empty>
      ) : (
        <div className="space-y-8">
          {topics.map((t, ti) => {
            const items = list.filter((r) => r.topic === t);
            return (
              <section key={t} aria-label={t}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold">{t} <span className="text-sm font-semibold text-slate-500">({items.length})</span></h2>
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/faqs/new?topic=${encodeURIComponent(t)}`} className="text-sm font-semibold text-blue-600 hover:underline">+ Add to this topic</Link>
                    <FaqTopicActions topic={t} first={ti === 0} last={ti === topics.length - 1} />
                  </div>
                </div>
                <ul className="card divide-y divide-line">
                  {items.map((f, i) => (
                    <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                      <div className="min-w-0 flex-1 basis-full sm:basis-0">
                        <Link href={`/admin/faqs/${f.id}`} className={`font-bold hover:text-blue-600 ${f.active ? '' : 'text-slate-500'}`}>{f.question}</Link>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{f.answer}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <FaqRowActions id={f.id} active={f.active} first={i === 0} last={i === items.length - 1} />
                        <Link href={`/admin/faqs/${f.id}`} className="text-sm font-semibold text-blue-600 hover:underline">Edit</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
