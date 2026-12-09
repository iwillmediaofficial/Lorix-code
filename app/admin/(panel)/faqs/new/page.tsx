import Link from 'next/link';
import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle } from '@/components/admin/ui';
import { FaqForm } from '@/components/admin/FaqForm';

export const metadata = { title: 'Add question' };

export default async function NewFaq({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const staff = await requireStaff();
  const { topic } = await searchParams;
  const rows = await staffJson<{ topic: string }[]>('faqs?select=topic&order=sort_order.asc').catch(() => []);
  return (
    <>
      <Link href="/admin/faqs" className="link mb-4 inline-block text-sm">← All FAQs</Link>
      <PageTitle title="Add a question" />
      <FaqForm topics={[...new Set(rows.map((r) => r.topic))]} isAdmin={staff.role === 'admin'} defaultTopic={topic?.slice(0, 60)} />
    </>
  );
}
