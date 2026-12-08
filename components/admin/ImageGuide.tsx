'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

export type ImageGuideSpec = {
  /** Short heading, e.g. "Cover image". */
  title: string;
  /** Recommended size in pixels, e.g. "1600 × 900 px". */
  size: string;
  ratio: string;
  /** Smallest size that still looks sharp. */
  minimum: string;
  /** Where and how the image is shown on the website. */
  shown: string;
  tips?: string[];
};

/** Formats and size limit shared by every upload (see upload.ts and app/admin/(panel)/upload/route.ts). */
const FORMATS = 'JPG, PNG or WebP (AVIF also works)';
const MAX_SIZE = 'Under 5 MB';

export const IMAGE_GUIDES = {
  cover: {
    title: 'Cover image guidelines',
    size: '1600 × 900 px',
    ratio: '16:9 landscape',
    minimum: '1200 × 675 px',
    shown: 'At the top of the article, on blog cards and when the post is shared. It is cropped to 16:9, so keep the subject in the centre.',
    tips: ['Avoid text near the edges, it may be cropped on cards.'],
  },
  body: {
    title: 'Article image guidelines',
    size: '1600 px wide',
    ratio: 'Any (landscape 16:9 or 3:2 reads best)',
    minimum: '1200 px wide',
    shown: 'Full width of the article text column, about 700 px on desktop. The height follows the image, nothing is cropped.',
    tips: ['Use a screenshot or diagram as PNG, and a photo as JPG or WebP.'],
  },
} satisfies Record<string, ImageGuideSpec>;

/** Small "i" button that shows image size guidelines on hover, focus or tap. */
export function ImageGuide({ spec, align = 'left' }: { spec: ImageGuideSpec; align?: 'left' | 'center' | 'right' }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  const id = useId();
  const show = open || pinned;

  // Keep the box on screen: nudge it left or right if it would run past the edge of the window.
  useLayoutEffect(() => {
    if (!show) { setShift(0); return; }
    const el = tipRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const edge = 16;
    const vw = document.documentElement.clientWidth;
    setShift(r.right > vw - edge ? vw - edge - r.right : r.left < edge ? edge - r.left : 0);
  }, [show]);

  useEffect(() => {
    if (!show) return;
    const close = () => { setOpen(false); setPinned(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [show]);

  const rows: [string, string][] = [
    ['Recommended', spec.size],
    ['Aspect ratio', spec.ratio],
    ['Minimum', spec.minimum],
    ['Formats', FORMATS],
    ['File size', MAX_SIZE],
  ];

  return (
    <span ref={ref} className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={spec.title}
        aria-expanded={show}
        aria-controls={id}
        onClick={() => setPinned((p) => !p)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="grid h-5 w-5 place-items-center rounded-full border-[1.5px] border-slate-500 font-serif text-[0.7rem] font-bold italic leading-none text-slate-500 hover:border-navy-900 hover:text-navy-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
      >
        i
      </button>
      <span
        id={id}
        ref={tipRef}
        style={shift ? { marginLeft: shift } : undefined}
        role="tooltip"
        hidden={!show}
        className={`absolute top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-white p-4 text-left text-xs font-normal normal-case leading-relaxed text-navy-900 shadow-xl ${align === 'right' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'}`}
      >
        <span className="mb-2 block text-sm font-bold">{spec.title}</span>
        <span className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          {rows.map(([k, v]) => (
            <span key={k} className="contents">
              <span className="font-bold text-slate-500">{k}</span>
              <span>{v}</span>
            </span>
          ))}
        </span>
        <span className="mt-2 block">{spec.shown}</span>
        {spec.tips?.map((t) => <span key={t} className="mt-1 block text-slate-500">{t}</span>)}
        <span className="mt-2 block text-slate-500">Larger images are resized to 1600 px wide and converted to WebP automatically.</span>
      </span>
    </span>
  );
}
