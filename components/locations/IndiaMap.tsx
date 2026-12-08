'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { INDIA_PATH, MAP_H, MAP_W, project } from '@/lib/india-map';
import type { LocationKind } from '@/lib/locations';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type MapPin = { id: string; city: string; kind: LocationKind; lat: number; lng: number };

/** Label sits left of its pin when another pin sits where the label would run (Kochi next to Coimbatore). */
const labelLeft = (p: MapPin, all: MapPin[]) => {
  const [x, y] = project(p.lat, p.lng);
  const width = p.city.length * 8 + 16;
  return all.some((o) => {
    if (o.id === p.id) return false;
    const [ox, oy] = project(o.lat, o.lng);
    return ox > x && ox - x < width && Math.abs(oy - y) < 24;
  });
};

/**
 * Interactive India map. Pins glow, connection arcs from the head office draw in on scroll,
 * and the pin matching `active` lights up. Animation is skipped with prefers-reduced-motion.
 */
export function IndiaMap({
  pins, active, onActive, onPick, theme = 'dark', labels = true, className = '',
}: {
  pins: MapPin[]; active?: string | null; onActive?: (id: string | null) => void; onPick?: (id: string) => void; theme?: 'dark' | 'light'; labels?: boolean; className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const hub = pins.find((p) => p.kind === 'head_office') ?? pins[0];
  const [hx, hy] = hub ? project(hub.lat, hub.lng) : [0, 0];
  const dark = theme === 'dark';

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const arcs = gsap.utils.toArray<SVGPathElement>('[data-arc]', ref.current);
        arcs.forEach((a) => {
          const len = a.getTotalLength();
          gsap.set(a, { strokeDasharray: len, strokeDashoffset: len });
        });
        const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top 75%', once: true } });
        tl.from('[data-land]', { opacity: 0, scale: 0.96, transformOrigin: '50% 50%', duration: 0.9, ease: 'power2.out' })
          .from('[data-pin]', { opacity: 0, scale: 0, transformOrigin: 'center', transformBox: 'fill-box', duration: 0.5, ease: 'back.out(2.2)', stagger: 0.06 }, '-=0.4')
          .to(arcs, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.05 }, '-=0.6')
          .from('[data-label]', { opacity: 0, duration: 0.5, stagger: 0.03 }, '-=0.9');
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [pins.length] },
  );

  return (
    <svg
      ref={ref}
      viewBox={`-10 -10 ${MAP_W + 20} ${MAP_H + 20}`}
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label={`Map of India showing LORIX Energy in ${pins.length} cities: ${pins.map((p) => p.city).join(', ')}`}
      onMouseLeave={() => onActive?.(null)}
    >
      <defs>
        <linearGradient id="lx-map-stroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8dd818" />
          <stop offset=".5" stopColor="#01bec4" />
          <stop offset="1" stopColor="#0076fe" />
        </linearGradient>
        <linearGradient id="lx-map-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dark ? '#1a2d6b' : '#e9eef8'} />
          <stop offset="1" stopColor={dark ? '#0f2057' : '#dde6f7'} />
        </linearGradient>
        <filter id="lx-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <g data-land>
        {dark && <path d={INDIA_PATH} fill="#01bec4" opacity=".18" filter="url(#lx-glow)" />}
        <path d={INDIA_PATH} fill="url(#lx-map-fill)" stroke="url(#lx-map-stroke)" strokeWidth={dark ? 1.6 : 1.4} strokeLinejoin="round" />
      </g>

      <g fill="none" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true">
        {pins.filter((p) => p.id !== hub?.id).map((p) => {
          const [x, y] = project(p.lat, p.lng);
          const mx = (hx + x) / 2;
          const my = (hy + y) / 2;
          // Bow each arc sideways, proportional to its length.
          const dx = x - hx;
          const dy = y - hy;
          const cx = mx - dy * 0.18;
          const cy = my + dx * 0.18;
          const on = active === p.id;
          return (
            <path
              key={p.id}
              data-arc
              d={`M${hx} ${hy}Q${cx} ${cy} ${x} ${y}`}
              stroke={on ? '#8dd818' : dark ? '#01bec4' : '#0076fe'}
              strokeOpacity={on ? 1 : dark ? 0.45 : 0.35}
              strokeWidth={on ? 2 : 1.2}
              style={{ transition: 'stroke .3s, stroke-opacity .3s' }}
            />
          );
        })}
      </g>

      {pins.map((p) => {
        const [x, y] = project(p.lat, p.lng);
        const on = active === p.id;
        const major = p.kind !== 'branch';
        const color = p.kind === 'head_office' ? '#0076fe' : p.kind === 'regional_office' || p.kind === 'factory' ? '#01bec4' : '#8dd818';
        const left = labelLeft(p, pins);
        return (
          <g
            key={p.id}
            transform={`translate(${x} ${y})`}
            className="cursor-pointer"
            onMouseEnter={() => onActive?.(p.id)}
            onClick={() => (onPick ? onPick(p.id) : onActive?.(p.id))}
          >
            <g data-pin>
              <circle r="14" fill="transparent" />
              <circle r={major ? 13 : 10} fill={color} opacity={on ? 0.45 : 0.22} className="lx-pulse" style={{ animationDelay: `${(p.lng % 3) * 0.4}s` }} />
              <circle r={on ? 7.5 : major ? 6.5 : 5} fill={color} stroke={dark ? '#08153f' : '#fff'} strokeWidth="2" style={{ transition: 'r .25s' }} />
              {major && <circle r="2.2" fill="#fff" />}
            </g>
            {labels && (
              <text
                data-label
                x={left ? -12 : 12}
                y="4.5"
                textAnchor={left ? 'end' : 'start'}
                fontSize={major ? 15 : 13.5}
                fontWeight={on || major ? 800 : 700}
                fill={on ? (dark ? '#8dd818' : '#0062d6') : dark ? '#fff' : '#08153f'}
                paintOrder="stroke"
                stroke={dark ? '#08153f' : '#fff'}
                strokeWidth="3.5"
                strokeLinejoin="round"
                className="pointer-events-none select-none"
                style={{ transition: 'fill .25s' }}
              >
                {p.city}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
