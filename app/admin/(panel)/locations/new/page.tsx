import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { PageTitle } from '@/components/admin/ui';
import { LocationForm } from '@/components/admin/LocationForm';

export const metadata = { title: 'Add location' };

export default async function NewLocation() {
  const staff = await requireStaff();
  return (
    <>
      <Link href="/admin/locations" className="link mb-4 inline-block text-sm">← All locations</Link>
      <PageTitle title="Add a location" />
      <LocationForm isAdmin={staff.role === 'admin'} />
    </>
  );
}
