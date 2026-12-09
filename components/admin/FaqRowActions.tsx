'use client';

import { useTransition } from 'react';
import { moveFaq, moveFaqTopic, toggleFaq } from '@/app/admin/actions';

const btn = 'grid h-9 w-9 place-items-center rounded-lg border border-line text-navy-900 hover:bg-mist-50 disabled:opacity-30';

export function FaqRowActions({ id, active, first, last }: { id: string; active: boolean; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center gap-2 ${pending ? 'opacity-60' : ''}`}>
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={active} disabled={pending} onChange={(e) => start(() => toggleFaq(id, e.target.checked))} className="h-5 w-5 accent-blue-500" />
        <span className={active ? 'text-green-700' : 'text-slate-500'}>{active ? 'Shown' : 'Hidden'}</span>
      </label>
      <button type="button" aria-label="Move question up" title="Move question up" disabled={first || pending} onClick={() => start(() => moveFaq(id, 'up'))} className={btn}>↑</button>
      <button type="button" aria-label="Move question down" title="Move question down" disabled={last || pending} onClick={() => start(() => moveFaq(id, 'down'))} className={btn}>↓</button>
    </div>
  );
}

export function FaqTopicActions({ topic, first, last }: { topic: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center gap-2 ${pending ? 'opacity-60' : ''}`}>
      <button type="button" aria-label={`Move topic ${topic} up`} title="Move this topic up the page" disabled={first || pending} onClick={() => start(() => moveFaqTopic(topic, 'up'))} className={btn}>↑</button>
      <button type="button" aria-label={`Move topic ${topic} down`} title="Move this topic down the page" disabled={last || pending} onClick={() => start(() => moveFaqTopic(topic, 'down'))} className={btn}>↓</button>
    </div>
  );
}
