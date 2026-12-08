import 'server-only';
import { select, dbConfigured } from './db';
import { site } from './site';

export type LocationKind = 'head_office' | 'regional_office' | 'factory' | 'branch';
export type Location = {
  id: string; city: string; state: string | null; kind: LocationKind;
  address: string | null; phone: string | null; email: string | null; map_url: string | null;
  lat: number; lng: number; featured: boolean;
};

const COLS = 'id,city,state,kind,address,phone,email,map_url,lat,lng,featured';

/** Used when the database is unreachable, so the map never renders empty. */
const fallback: Location[] = [
  { id: 'kochi', city: 'Kochi', state: 'Kerala', kind: 'head_office', address: site.office.lines.join(', '), phone: site.phone, email: site.email, map_url: null, lat: 10.0553, lng: 76.3217, featured: true },
  { id: 'coimbatore', city: 'Coimbatore', state: 'Tamil Nadu', kind: 'regional_office', address: site.regional.lines.join(', '), phone: site.phone, email: site.email, map_url: null, lat: 11.154, lng: 76.9495, featured: true },
  ...([
    ['Mangalore', 'Karnataka', 12.9141, 74.856], ['Hyderabad', 'Telangana', 17.385, 78.4867], ['Visakhapatnam', 'Andhra Pradesh', 17.6868, 83.2185],
    ['Surat', 'Gujarat', 21.1702, 72.8311], ['Nagpur', 'Maharashtra', 21.1458, 79.0882], ['Ludhiana', 'Punjab', 30.901, 75.8573],
    ['Lucknow', 'Uttar Pradesh', 26.8467, 80.9462], ['Jammu', 'Jammu and Kashmir', 32.7266, 74.857], ['Jaipur', 'Rajasthan', 26.9124, 75.7873],
    ['Guwahati', 'Assam', 26.1445, 91.7362],
  ] as const).map(([city, state, lat, lng]) => ({
    id: city.toLowerCase(), city, state, kind: 'branch' as const, address: null, phone: null, email: null, map_url: null, lat, lng, featured: city === 'Hyderabad',
  })),
];

export async function getLocations(): Promise<Location[]> {
  if (!dbConfigured) return fallback;
  try {
    // Re-read every 5 minutes, so edits made straight in the database (not via /admin) still show up soon.
    const rows = await select<Location[]>(`locations?select=${COLS}&active=eq.true&order=sort_order.asc,city.asc`, ['locations'], 300);
    return rows.length ? rows.map((r) => ({ ...r, lat: Number(r.lat), lng: Number(r.lng) })) : fallback;
  } catch (e) {
    console.error('getLocations failed', e);
    return fallback;
  }
}
