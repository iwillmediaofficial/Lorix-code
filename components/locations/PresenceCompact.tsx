'use client';

import { useState } from 'react';
import { IndiaMap, type MapPin } from './IndiaMap';

/** About page: light map with city chips; hovering a chip lights its pin. */
export function PresenceCompact({ pins }: { pins: MapPin[] }) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div>
      <IndiaMap pins={pins} active={active} onActive={setActive} theme="light" className="mx-auto max-w-md" />
      <ul className="mt-6 flex flex-wrap justify-center gap-2" onMouseLeave={() => setActive(null)}>
        {pins.map((p) => (
          <li
            key={p.id}
            onMouseEnter={() => setActive(p.id)}
            className={`rounded-full border px-3 py-1 text-sm font-semibold transition-colors ${
              active === p.id ? 'border-blue-500 bg-blue-500 text-white' : 'border-line bg-white text-navy-900'
            }`}
          >
            {p.city}
          </li>
        ))}
      </ul>
    </div>
  );
}
