import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle } from '@/components/admin/ui';
import { FaqForm, type EditableFaq } from '@/components/admin/FaqForm';

export const metadata = { title: 'Edit question' };

export default async function EditFaq({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [rows, all] = await Promise.all([
    staffJson<EditableFaq[]>(`faqs?select=id,topic,question,answer,sort_order,active&id=eq.${id}`).catch(() => []),
    staffJson<{ topic: string }[]>('faqs?select=topic&order=sort_order.asc').catch(() => []),
  ]);
  const faq = rows[0];
  if (!faq) notFound();
  return (
    <>
      <Link href="/admin/faqs" className="link mb-4 inline-block text-sm">← All FAQs</Link>
      <PageTitle title="Edit question" />
      <FaqForm faq={faq} topics={[...new Set(all.map((r) => r.topic))]} isAdmin={staff.role === 'admin'} />
    </>
  );
}
