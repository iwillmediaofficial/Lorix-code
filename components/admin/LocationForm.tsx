'use client';

import { useActionState } from 'react';
import { saveLocation, deleteLocation, type LocationState } from '@/app/admin/actions';
import { DeleteButton } from './DeleteButton';

export type EditableLocation = {
  id: string; city: string; state: string | null; kind: 'head_office' | 'regional_office' | 'factory' | 'branch';
  address: string | null; phone: string | null; email: string | null; map_url: string | null;
  lat: number; lng: number; sort_order: number; active: boolean; featured: boolean;
};

function Field({ name, label, hint, error, children }: { name: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs font-semibold text-red-700">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function LocationForm({ loc, isAdmin }: { loc?: EditableLocation; isAdmin: boolean }) {
  const [state, action, pending] = useActionState<LocationState, FormData>(saveLocation, {});
  const fe = state.fieldErrors ?? {};
  const inv = (k: string) => (fe[k] ? { 'aria-invalid': true as const } : {});
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <form action={action} className="card space-y-5 p-5 sm:p-7">
        <input type="hidden" name="id" value={loc?.id ?? ''} />
        <input type="hidden" name="sort_order" value={loc?.sort_order ?? 1000} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="city" label="City" error={fe.city}>
            <input id="city" name="city" required maxLength={60} defaultValue={loc?.city} className="field" {...inv('city')} />
          </Field>
          <Field name="state" label="State" error={fe.state}>
            <input id="state" name="state" maxLength={60} defaultValue={loc?.state ?? ''} className="field" />
          </Field>
        </div>
        <Field name="kind" label="Type" error={fe.kind}>
          <select id="kind" name="kind" defaultValue={loc?.kind ?? 'branch'} className="field">
            <option value="head_office">Head office</option>
            <option value="regional_office">Regional office</option>
            <option value="factory">Factory</option>
            <option value="branch">Branch</option>
          </select>
        </Field>

        <fieldset className="space-y-5 rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-bold">Contact details <span className="font-normal text-slate-500">(optional: empty ones are hidden on the site)</span></legend>
          <Field name="address" label="Address" error={fe.address}>
            <textarea id="address" name="address" rows={2} maxLength={300} defaultValue={loc?.address ?? ''} className="field !min-h-0" {...inv('address')} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="phone" label="Phone" error={fe.phone}>
              <input id="phone" name="phone" type="tel" maxLength={20} defaultValue={loc?.phone ?? ''} placeholder="+91 96333 40051" className="field" {...inv('phone')} />
            </Field>
            <Field name="email" label="Email" error={fe.email}>
              <input id="email" name="email" type="email" maxLength={200} defaultValue={loc?.email ?? ''} className="field" {...inv('email')} />
            </Field>
          </div>
          <Field name="map_url" label="Google Maps link" hint="In Google Maps, open the place, tap Share and copy the link. If empty, “Get directions” searches the address." error={fe.map_url}>
            <input id="map_url" name="map_url" type="url" maxLength={500} defaultValue={loc?.map_url ?? ''} placeholder="https://maps.app.goo.gl/…" className="field" {...inv('map_url')} />
          </Field>
        </fieldset>

        <fieldset className="space-y-3 rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-bold">Pin position on the map</legend>
          <p className="text-xs text-slate-500">In Google Maps, right-click the place and click the numbers at the top of the menu to copy them, e.g. <code>17.385, 78.4867</code>. The first number is latitude, the second is longitude.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="lat" label="Latitude" error={fe.lat}>
              <input id="lat" name="lat" required inputMode="decimal" defaultValue={loc?.lat ?? ''} placeholder="17.385" className="field" {...inv('lat')}
                onPaste={(e) => {
                  // Accept a pasted "lat, lng" pair and split it into both fields.
                  const m = e.clipboardData.getData('text').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
                  if (!m) return;
                  e.preventDefault();
                  e.currentTarget.value = m[1];
                  const lng = e.currentTarget.form?.elements.namedItem('lng') as HTMLInputElement | null;
                  if (lng) lng.value = m[2];
                }}
              />
            </Field>
            <Field name="lng" label="Longitude" error={fe.lng}>
              <input id="lng" name="lng" required inputMode="decimal" defaultValue={loc?.lng ?? ''} placeholder="78.4867" className="field" {...inv('lng')} />
            </Field>
          </div>
        </fieldset>

        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" name="active" defaultChecked={loc?.active ?? true} className="h-5 w-5 accent-blue-500" />
          Show on the website
        </label>
        <label className="flex items-start gap-3 text-sm font-semibold">
          <input type="checkbox" name="featured" defaultChecked={loc?.featured ?? false} className="mt-0.5 h-5 w-5 accent-blue-500" />
          <span>Feature on the Contact page<span className="block font-normal text-slate-500">Up to 3 featured locations get a full card. Others show as a city name that opens its details when clicked.</span></span>
        </label>
        {fe.featured && <p role="alert" className="-mt-2 pl-8 text-xs font-semibold text-red-700">{fe.featured}</p>}

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <button disabled={pending} className="btn btn-primary disabled:opacity-60">{pending ? 'Saving…' : loc ? 'Save changes' : 'Add location'}</button>
          <p role="status" className={`text-sm font-semibold ${state.error ? 'text-red-700' : 'text-green-700'}`}>
            {state.error ?? (state.ok ? 'Saved. The website updates within a minute.' : '')}
          </p>
        </div>
      </form>
      {loc && isAdmin && (
        <aside className="space-y-3">
          <DeleteButton action={deleteLocation} id={loc.id} label="Delete location" confirmText={`Delete ${loc.city}? This cannot be undone. To hide it instead, untick “Show on the website”.`} />
        </aside>
      )}
    </div>
  );
}
