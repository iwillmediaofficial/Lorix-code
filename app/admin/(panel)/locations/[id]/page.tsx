import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle } from '@/components/admin/ui';
import { LocationForm, type EditableLocation } from '@/components/admin/LocationForm';

export const metadata = { title: 'Edit location' };

export default async function EditLocation({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const rows = await staffJson<EditableLocation[]>(
    `locations?select=id,city,state,kind,address,phone,email,map_url,lat,lng,sort_order,active,featured&id=eq.${id}`,
  ).catch(() => []);
  const loc = rows[0];
  if (!loc) notFound();
  return (
    <>
      <Link href="/admin/locations" className="link mb-4 inline-block text-sm">← All locations</Link>
      <PageTitle title={`Edit ${loc.city}`} />
      <LocationForm loc={{ ...loc, lat: Number(loc.lat), lng: Number(loc.lng) }} isAdmin={staff.role === 'admin'} />
    </>
  );
}
