import Link from 'next/link';
import { requireStaff, staffJson } from '@/lib/auth';
import { PageTitle, Empty } from '@/components/admin/ui';
import { LocationRowActions } from '@/components/admin/LocationRowActions';
import { kindLabel } from '@/lib/location-format';
import type { EditableLocation } from '@/components/admin/LocationForm';

export const metadata = { title: 'Locations' };

export default async function LocationsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireStaff();
  const rows = await staffJson<EditableLocation[]>('locations?select=id,city,state,kind,address,phone,email,map_url,lat,lng,sort_order,active,featured&order=sort_order.asc,city.asc').catch(() => []);
  const { saved } = await searchParams;
  const shown = rows.filter((r) => r.active).length;
  return (
    <>
      <PageTitle title="Office locations" sub={`${shown} shown on the website${rows.length > shown ? `, ${rows.length - shown} hidden` : ''}. They appear on the Contact, About and Home pages.`}>
        <a href="/contact#locations" target="_blank" className="btn btn-outline">View on site ↗</a>
        <Link href="/admin/locations/new" className="btn btn-primary">Add location</Link>
      </PageTitle>
      {saved === '1' && <p role="status" className="mb-4 rounded-xl bg-green-400/15 px-4 py-3 text-sm font-semibold text-green-700">Location added.</p>}
      {rows.length === 0 ? (
        <Empty>No locations yet. <Link href="/admin/locations/new" className="link">Add the first one</Link>.</Empty>
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((l, i) => {
            const sample = [l.address, l.phone, l.email].some((v) => v && /sample|example\.com|00000 00000/i.test(v));
            return (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/locations/${l.id}`} className="font-bold hover:text-blue-600">{l.city}</Link>
                  <span className="ml-2 rounded-full bg-mist-100 px-2 py-0.5 text-xs font-bold text-navy-800">{kindLabel[l.kind]}</span>
                  {l.featured && <span className="ml-2 rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-bold text-blue-600">★ Featured</span>}
                  {sample && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Sample details</span>}
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {[l.state, l.address, l.phone].filter(Boolean).join(' · ') || 'City name only'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <LocationRowActions id={l.id} active={l.active} first={i === 0} last={i === rows.length - 1} />
                  <Link href={`/admin/locations/${l.id}`} className="text-sm font-semibold text-blue-600 hover:underline">Edit</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
