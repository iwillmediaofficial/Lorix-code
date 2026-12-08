'use client';

import { useTransition } from 'react';
import { moveLocation, toggleLocation } from '@/app/admin/actions';

export function LocationRowActions({ id, active, first, last }: { id: string; active: boolean; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const btn = 'grid h-9 w-9 place-items-center rounded-lg border border-line text-navy-900 hover:bg-mist-50 disabled:opacity-30';
  return (
    <div className={`flex items-center gap-2 ${pending ? 'opacity-60' : ''}`}>
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={active} disabled={pending} onChange={(e) => start(() => toggleLocation(id, e.target.checked))} className="h-5 w-5 accent-blue-500" />
        <span className={active ? 'text-green-700' : 'text-slate-500'}>{active ? 'Shown' : 'Hidden'}</span>
      </label>
      <button type="button" aria-label="Move up" disabled={first || pending} onClick={() => start(() => moveLocation(id, 'up'))} className={btn}>↑</button>
      <button type="button" aria-label="Move down" disabled={last || pending} onClick={() => start(() => moveLocation(id, 'down'))} className={btn}>↓</button>
    </div>
  );
}
