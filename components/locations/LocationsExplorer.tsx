'use client';

import { useRef, useState } from 'react';
import { IndiaMap } from './IndiaMap';
import { IconMail, IconPhone, IconPin } from '@/components/icons';
import { directionsUrl, kindLabel, telHref } from '@/lib/location-format';
import type { Location } from '@/lib/locations';

/** Contact page: map on the left (sticky on desktop), one card per city on the right. Map and cards highlight each other. */
export function LocationsExplorer({ locations }: { locations: Location[] }) {
  const [active, setActive] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const major = locations.filter((l) => l.kind !== 'branch');
  const branches = locations.filter((l) => l.kind === 'branch');

  const pick = (id: string | null) => {
    setActive(id);
    // On phones the list sits below the map: bring the tapped city's card into view.
    if (id && window.matchMedia('(max-width: 1023px)').matches) {
      list.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <IndiaMap pins={locations} active={active} onActive={pick} className="mx-auto max-w-xl" />
        <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/70" aria-label="Map legend">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-500 ring-2 ring-white/30" />Head office</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-cyan-400 ring-2 ring-white/30" />Factory</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-green-400 ring-2 ring-white/30" />Branch</li>
        </ul>
      </div>

      <ul ref={list} className="grid grid-cols-2 gap-3 sm:gap-4" onMouseLeave={() => setActive(null)}>
        {[...major, ...branches].map((l) => (
          <LocationCard key={l.id} l={l} on={active === l.id} wide={l.kind !== 'branch'} onActive={setActive} />
        ))}
      </ul>
    </div>
  );
}

function LocationCard({ l, on, wide, onActive }: { l: Location; on: boolean; wide: boolean; onActive: (id: string) => void }) {
  const dot = l.kind === 'head_office' ? 'bg-blue-500' : l.kind === 'factory' ? 'bg-cyan-400' : 'bg-green-400';
  return (
    <li
      data-id={l.id}
      className={`relative rounded-2xl border p-4 transition-[border-color,background-color] duration-300 sm:p-5 ${wide ? 'col-span-2' : on ? 'max-sm:col-span-2' : ''} ${
        on ? 'border-green-400/70 bg-white/[0.09]' : 'border-white/10 bg-white/[0.04]'
      }`}
      onMouseEnter={() => onActive(l.id)}
      onClick={() => onActive(l.id)}
      onFocusCapture={() => onActive(l.id)}
      data-reveal
    >
      <div className="flex flex-col-reverse items-start justify-between gap-2 sm:flex-row sm:gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold text-white sm:text-lg">{l.city}</h3>
          {l.state && <p className="text-sm text-white/60">{l.state}</p>}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/90">
          <span className={`h-2 w-2 rounded-full ${dot}`} />{kindLabel[l.kind]}
        </span>
      </div>
      {(l.address || l.phone || l.email) && (
        <dl className={`mt-4 space-y-2 ${wide || on ? '' : 'max-sm:hidden'} text-sm text-white/75`}>
          {l.address && (
            <div className="flex gap-2.5"><dt className="sr-only">Address</dt><IconPin className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /><dd>{l.address}</dd></div>
          )}
          {l.phone && (
            <div className="flex gap-2.5"><dt className="sr-only">Phone</dt><IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /><dd><a href={telHref(l.phone)} className="hover:text-white">{l.phone}</a></dd></div>
          )}
          {l.email && (
            <div className="flex gap-2.5"><dt className="sr-only">Email</dt><IconMail className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /><dd className="min-w-0 break-words"><a href={`mailto:${l.email}`} className="hover:text-white">{l.email}</a></dd></div>
          )}
        </dl>
      )}
      <a
        href={directionsUrl(l)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold sm:mt-4 text-green-400 hover:underline"
      >
        Get directions <span aria-hidden="true">↗</span>
        <span className="sr-only">to {l.city} (opens Google Maps)</span>
      </a>
    </li>
  );
}
