export const kindLabel = { head_office: 'Head office', regional_office: 'Regional office', factory: 'Factory', branch: 'Branch' } as const;

export function directionsUrl(l: { map_url: string | null; address: string | null; city: string; state: string | null; lat: number; lng: number }) {
  if (l.map_url) return l.map_url;
  const q = l.address ? `${l.address}, ${l.city}` : `${l.lat},${l.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^+0-9]/g, '')}`;
