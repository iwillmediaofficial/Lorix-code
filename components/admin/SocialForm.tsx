'use client';

import { useActionState, useEffect, useRef, useTransition } from 'react';
import { deleteSocialLink, moveSocialLink, saveSocialLink, toggleSocialLink, type SocialState } from '@/app/admin/actions';
import { platforms, type SocialPlatform } from '@/lib/social-platforms';
import { SocialIcon } from '@/components/SocialLinks';

export type EditableSocial = { id: string; platform: SocialPlatform; url: string | null; active: boolean; sort_order: number };

const btn = 'grid h-9 w-9 place-items-center rounded-lg border border-line text-navy-900 hover:bg-mist-50 disabled:opacity-30';

function Badge({ platform }: { platform: SocialPlatform }) {
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white" style={{ background: platforms[platform].color }}>
      <SocialIcon platform={platform} />
    </span>
  );
}

function Status({ state, pending }: { state: SocialState; pending: boolean }) {
  return (
    <p role="status" className={`text-sm font-semibold ${state.error ? 'text-red-700' : 'text-green-700'}`}>
      {pending ? '' : state.error ?? (state.ok ? 'Saved. The website updates within a minute.' : '')}
    </p>
  );
}

export function SocialRow({ link, first, last, isAdmin }: { link: EditableSocial; first: boolean; last: boolean; isAdmin: boolean }) {
  const [state, action, pending] = useActionState<SocialState, FormData>(saveSocialLink, {});
  const [moving, start] = useTransition();
  const info = platforms[link.platform];
  const live = link.active && link.url;
  return (
    <li className="px-4 py-5 sm:px-5">
      <form action={action} className="flex flex-wrap items-start gap-4">
        <input type="hidden" name="id" value={link.id} />
        <input type="hidden" name="platform" value={link.platform} />
        <Badge platform={link.platform} />
        <div className="min-w-0 flex-1 basis-64">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <label htmlFor={`url-${link.id}`} className="text-sm font-bold">{info.label}</label>
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${live ? 'bg-green-400/20 text-green-700' : 'bg-mist-50 text-slate-500'}`}>
              {live ? 'Shown' : link.url ? 'Hidden' : 'No link yet, hidden'}
            </span>
          </div>
          <input
            id={`url-${link.id}`}
            name="url"
            type="url"
            inputMode="url"
            defaultValue={link.url ?? ''}
            placeholder={`https://${info.hosts[0]}/…`}
            className="field"
            aria-invalid={state.fieldErrors?.url ? true : undefined}
          />
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="active" defaultChecked={link.active} className="h-5 w-5 accent-blue-500" />
              Show on the website
            </label>
            <button disabled={pending} className="btn btn-primary min-h-10 px-5 py-2 text-sm disabled:opacity-60">{pending ? 'Saving…' : 'Save'}</button>
            {link.url && <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-600 hover:underline">Open link ↗</a>}
            <Status state={state} pending={pending} />
            {isAdmin && (
              <button
                type="submit"
                formAction={deleteSocialLink}
                formNoValidate
                onClick={(e) => { if (!confirm(`Remove ${info.label} from the list? To hide it for now instead, untick “Show on the website” and save.`)) e.preventDefault(); }}
                className="ml-auto text-sm font-semibold text-red-700 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <div className={`flex items-center gap-2 ${moving ? 'opacity-60' : ''}`}>
          <button type="button" aria-label={`Move ${info.label} up`} title="Move up" disabled={first || moving} onClick={() => start(() => moveSocialLink(link.id, 'up'))} className={btn}>↑</button>
          <button type="button" aria-label={`Move ${info.label} down`} title="Move down" disabled={last || moving} onClick={() => start(() => moveSocialLink(link.id, 'down'))} className={btn}>↓</button>
        </div>
      </form>
    </li>
  );
}

export function AddSocialForm({ platforms: options }: { platforms: SocialPlatform[] }) {
  const [state, action, pending] = useActionState<SocialState, FormData>(saveSocialLink, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">Add a platform</h2>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <div>
          <label htmlFor="new-platform" className="mb-1.5 block text-sm font-bold">Platform</label>
          <select id="new-platform" name="platform" required className="field">
            {options.map((p) => <option key={p} value={p}>{platforms[p].label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="new-url" className="mb-1.5 block text-sm font-bold">Link</label>
          <input id="new-url" name="url" type="url" inputMode="url" placeholder="https://…" className="field" aria-invalid={state.fieldErrors?.url ? true : undefined} />
          <p className="mt-1 text-xs text-slate-500">Leave empty to add it now and fill in the link later. It stays hidden until it has a link.</p>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="active" defaultChecked className="h-5 w-5 accent-blue-500" />
        Show on the website
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn btn-primary disabled:opacity-60">{pending ? 'Adding…' : 'Add platform'}</button>
        <Status state={state} pending={pending} />
      </div>
    </form>
  );
}
