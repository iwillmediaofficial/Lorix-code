'use client';

import { useRef, useState } from 'react';
import { IndiaMap } from './IndiaMap';
import { IconMail, IconPhone, IconPin } from '@/components/icons';
import { directionsUrl, kindLabel, telHref } from '@/lib/location-format';
import type { Location } from '@/lib/locations';

/**
 * Contact page: map on the left (sticky on desktop). On the right, full cards for up to 3 featured
 * locations, then the other cities as compact buttons that open their details only when picked.
 */
export function LocationsExplorer({ locations }: { locations: Location[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const detail = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLUListElement>(null);

  let featured = locations.filter((l) => l.featured).slice(0, 3);
  if (!featured.length) featured = locations.slice(0, 3);
  const others = locations.filter((l) => !featured.includes(l));
  const opened = others.find((l) => l.id === open) ?? null;
  const lit = hover ?? open;

  const pick = (id: string | null) => {
    if (!id) return;
    const phone = window.matchMedia('(max-width: 1023px)').matches;
    if (featured.some((f) => f.id === id)) {
      setOpen(null);
      setHover(id);
      if (phone) cards.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    setOpen((cur) => (cur === id ? null : id));
    if (phone) requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <IndiaMap pins={locations} active={lit} onActive={setHover} onPick={pick} className="mx-auto max-w-xl" />
        <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/70" aria-label="Map legend">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-500 ring-2 ring-white/30" />Head office</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-cyan-400 ring-2 ring-white/30" />Regional office</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-green-400 ring-2 ring-white/30" />Branch</li>
        </ul>
      </div>

      <div>
        <ul ref={cards} className="space-y-4" onMouseLeave={() => setHover(null)}>
          {featured.map((l) => (
            <LocationCard key={l.id} l={l} on={lit === l.id} onActive={setHover} />
          ))}
        </ul>

        {others.length > 0 && (
          <div className="mt-10" data-reveal>
            <p className="eyebrow text-green-400">Also in {others.length} more {others.length === 1 ? 'city' : 'cities'}</p>
            <p className="mt-2 text-sm text-white/60">Pick a city, here or on the map, to see its contact details.</p>
            <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3" onMouseLeave={() => setHover(null)}>
              {others.map((l) => {
                const isOpen = open === l.id;
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls="lx-location-detail"
                      onClick={() => pick(l.id)}
                      onMouseEnter={() => setHover(l.id)}
                      onFocus={() => setHover(l.id)}
                      onBlur={() => setHover(null)}
                      className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                        isOpen
                          ? 'border-green-400 bg-green-400 text-navy-900'
                          : lit === l.id
                            ? 'border-green-400/60 bg-white/[0.08] text-white'
                            : 'border-white/10 bg-white/[0.04] text-white/85 hover:text-white'
                      }`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${isOpen ? 'bg-navy-900' : 'bg-green-400'}`} />
                      <span className="min-w-0 truncate">{l.city}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div ref={detail} id="lx-location-detail" aria-live="polite" className="scroll-mt-24">
              {opened && (
                <div key={opened.id} className="lx-pop relative mt-4">
                  <ul>
                    <LocationCard l={opened} on onActive={() => {}} />
                  </ul>
                  <button
                    type="button"
                    onClick={() => setOpen(null)}
                    className="absolute right-3 bottom-3 rounded-full px-3 py-1.5 text-xs font-bold text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    Close ✕
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function LocationCard({ l, on, onActive }: { l: Location; on: boolean; onActive: (id: string) => void }) {
  const dot = l.kind === 'head_office' ? 'bg-blue-500' : l.kind === 'regional_office' || l.kind === 'factory' ? 'bg-cyan-400' : 'bg-green-400';
  return (
    <li
      data-id={l.id}
      className={`relative rounded-2xl border p-5 transition-[border-color,background-color] duration-300 ${
        on ? 'border-green-400/70 bg-white/[0.09]' : 'border-white/10 bg-white/[0.04]'
      }`}
      onMouseEnter={() => onActive(l.id)}
      onFocusCapture={() => onActive(l.id)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold text-white sm:text-lg">{l.city}</h3>
          {l.state && <p className="text-sm text-white/60">{l.state}</p>}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/90">
          <span className={`h-2 w-2 rounded-full ${dot}`} />{kindLabel[l.kind]}
        </span>
      </div>
      {(l.address || l.phone || l.email) && (
        <dl className="mt-4 space-y-2 text-sm text-white/75">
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
