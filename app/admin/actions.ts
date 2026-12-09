'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  AT_COOKIE, clearSession, decodeJwt, passwordLogin, requireStaff, revoke, setSession, staffJson,
} from '@/lib/auth';
import { renderMarkdown } from '@/lib/blog';
import { mediaBucket, mediaKeysIn } from '@/lib/media';
import { checkSocialUrl, isPlatform, platforms, type SocialPlatform } from '@/lib/social-platforms';

/* ---------- Sign in / out ---------- */

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  const tokens = await passwordLogin(email, password);
  if (tokens === 'invalid') return { error: 'That email and password did not match.' };
  if (tokens === 'unreachable') return { error: 'Could not reach the sign-in service. Check your internet connection and try again.' };
  // A valid Supabase account is not enough: it needs a staff profile (admin or editor).
  const { sub } = decodeJwt(tokens.access_token);
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=id&id=eq.${sub}`, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, authorization: `Bearer ${tokens.access_token}` },
    cache: 'no-store',
  }).catch(() => null);
  const rows = res?.ok ? ((await res.json()) as unknown[]) : [];
  if (!rows.length) {
    await revoke(tokens.access_token);
    return { error: 'This account does not have admin access yet. Ask an admin to add you.' };
  }
  await setSession(tokens);
  const next = String(form.get('next') ?? '');
  redirect(next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin');
}

export async function logout() {
  const at = (await cookies()).get(AT_COOKIE)?.value;
  if (at) await revoke(at);
  await clearSession();
  redirect('/admin/login');
}

/* ---------- Leads ---------- */

const leadUpdate = z.object({
  id: z.string().uuid(),
  status: z.enum(['new', 'contacted', 'won', 'closed']),
  notes: z.string().max(4000).transform((v) => v.trim() || null),
});

export type SaveState = { ok?: boolean; error?: string; at?: number };

export async function updateLead(_prev: SaveState, form: FormData): Promise<SaveState> {
  await requireStaff('admin');
  const parsed = leadUpdate.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: 'Please check the fields.' };
  const { id, ...data } = parsed.data;
  try {
    await staffJson(`leads?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(data) });
  } catch {
    return { error: 'Could not save. Please try again.' };
  }
  revalidatePath('/admin', 'layout');
  return { ok: true, at: Date.now() };
}

export async function setLeadStatus(id: string, status: string) {
  await requireStaff('admin');
  const p = leadUpdate.pick({ id: true, status: true }).safeParse({ id, status });
  if (!p.success) return;
  await staffJson(`leads?id=eq.${p.data.id}`, { method: 'PATCH', body: JSON.stringify({ status: p.data.status }) });
  revalidatePath('/admin', 'layout');
}

export async function deleteLead(form: FormData) {
  await requireStaff('admin');
  const id = z.string().uuid().parse(form.get('id'));
  await staffJson(`leads?id=eq.${id}`, { method: 'DELETE' });
  revalidatePath('/admin', 'layout');
  redirect('/admin/leads');
}

/* ---------- Blog posts ---------- */

const slugRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const optText = (max: number) => z.string().max(max).transform((v) => v.trim() || null);

const postSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  title: z.string().trim().min(5, 'Title needs at least 5 characters').max(140),
  slug: z.string().trim().toLowerCase().regex(slugRe, 'Use lowercase letters, numbers and hyphens'),
  excerpt: z.string().trim().min(20, 'Write a short summary (20+ characters)').max(320),
  body_md: z.string().min(20, 'The article is empty'),
  cover_url: optText(500),
  cover_alt: optText(200),
  tags: z.string().max(300).transform((v) => [...new Set(v.split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 8)),
  status: z.enum(['draft', 'published']),
  published_at: z.string().transform((v) => (v ? new Date(v).toISOString() : null)),
  seo_title: optText(70),
  seo_description: optText(170),
  old_slug: z.string().optional(),
});

export type PostState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; id?: string; at?: number };

function refreshBlog(...slugs: (string | undefined)[]) {
  revalidateTag('posts');
  for (const s of new Set(slugs)) if (s) revalidateTag(`post:${s}`);
  revalidatePath('/blog');
  revalidatePath('/sitemap.xml');
}

export async function savePost(_prev: PostState, form: FormData): Promise<PostState> {
  const staff = await requireStaff();
  const parsed = postSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }
  const { id, old_slug, ...d } = parsed.data;
  if (d.cover_url && !/^(https:\/\/|\/media\/)/.test(d.cover_url)) return { error: 'Cover image must be an uploaded image or an https link.', fieldErrors: { cover_url: 'Invalid image link' } };
  const words = d.body_md.trim().split(/\s+/).length;
  const row = {
    ...d,
    published_at: d.status === 'published' ? d.published_at ?? new Date().toISOString() : d.published_at,
    reading_minutes: Math.max(1, Math.round(words / 200)),
  };

  let savedId = id;
  try {
    if (id) {
      await staffJson(`posts?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(row) });
    } else {
      const rows = await staffJson<{ id: string }[]>('posts?select=id', {
        method: 'POST',
        prefer: 'return=representation',
        body: JSON.stringify({ ...row, author_id: staff.id, author_name: staff.display_name }),
      });
      savedId = rows[0]?.id;
    }
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === '23505') return { error: 'Another post already uses this URL slug.', fieldErrors: { slug: 'Already in use' } };
    if (code === '23514') return { error: 'One of the fields is too long or in the wrong format.' };
    console.error('savePost failed', e);
    return { error: 'Could not save the post. Please try again.' };
  }
  refreshBlog(d.slug, old_slug);
  revalidatePath('/admin/posts');
  if (!id && savedId) redirect(`/admin/posts/${savedId}?saved=1`);
  return { ok: true, id: savedId, at: Date.now() };
}

export async function deletePost(form: FormData) {
  await requireStaff('admin');
  const id = z.string().uuid().parse(form.get('id'));
  const slug = String(form.get('slug') ?? '');
  type ImageRefs = { cover_url: string | null; body_md: string };
  const [post] = await staffJson<ImageRefs[]>(`posts?select=cover_url,body_md&id=eq.${id}`).catch(() => []);
  await staffJson(`posts?id=eq.${id}`, { method: 'DELETE' });
  refreshBlog(slug);
  await deleteUnusedImages(post);
  redirect('/admin/posts');
}

/** Removes a deleted post's uploaded images from R2, keeping any that another post still uses. */
async function deleteUnusedImages(post?: { cover_url: string | null; body_md: string }) {
  const keys = post ? [...new Set([...mediaKeysIn(post.cover_url), ...mediaKeysIn(post.body_md)])] : [];
  if (!keys.length) return;
  try {
    const others = await staffJson<{ cover_url: string | null; body_md: string }[]>('posts?select=cover_url,body_md');
    const inUse = new Set(others.flatMap((p) => [...mediaKeysIn(p.cover_url), ...mediaKeysIn(p.body_md)]));
    const unused = keys.filter((k) => !inUse.has(k));
    if (unused.length) await (await mediaBucket())?.delete(unused);
  } catch (e) {
    console.error('deleteUnusedImages failed', e); // the post is already gone; leftover images are harmless
  }
}

export async function previewMarkdown(md: string) {
  await requireStaff();
  return renderMarkdown(String(md).slice(0, 100_000));
}

/* ---------- Office locations ---------- */

const optField = (max: number) => z.string().trim().max(max).transform((v) => v || null);

const locationSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  state: optField(60),
  kind: z.enum(['head_office', 'regional_office', 'factory', 'branch']),
  address: optField(300),
  phone: optField(20).refine((v) => !v || /^\+?[0-9 ()-]{6,20}$/.test(v), 'Use digits, spaces and an optional +'),
  email: optField(200).refine((v) => !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Enter a valid email'),
  map_url: optField(500).refine((v) => !v || v.startsWith('https://'), 'Paste a full https:// link'),
  lat: z.coerce.number({ message: 'Enter a number' }).min(6, 'Must be inside India (6 to 37.5)').max(37.5, 'Must be inside India (6 to 37.5)'),
  lng: z.coerce.number({ message: 'Enter a number' }).min(68, 'Must be inside India (68 to 98)').max(98, 'Must be inside India (68 to 98)'),
  sort_order: z.coerce.number().int().min(0).max(10000).default(100),
  active: z.string().optional().transform((v) => v === 'on'),
  featured: z.string().optional().transform((v) => v === 'on'),
});

const MAX_FEATURED = 3;

export type LocationState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; at?: number };

function refreshLocations() {
  revalidateTag('locations');
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/contact');
  revalidatePath('/admin/locations');
}

export async function saveLocation(_prev: LocationState, form: FormData): Promise<LocationState> {
  await requireStaff();
  const parsed = locationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }
  const { id, ...row } = parsed.data;
  if (row.featured) {
    const featured = await staffJson<{ id: string; city: string }[]>('locations?select=id,city&featured=is.true').catch(() => []);
    const others = featured.filter((f) => f.id !== id);
    if (others.length >= MAX_FEATURED) {
      const names = others.map((f) => f.city).join(', ');
      return { error: `Only ${MAX_FEATURED} locations can be featured. Untick one of these first: ${names}.`, fieldErrors: { featured: `Already featured: ${names}` } };
    }
  }
  try {
    if (id) await staffJson(`locations?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(row) });
    else await staffJson('locations', { method: 'POST', body: JSON.stringify(row) });
  } catch (e) {
    console.error('saveLocation failed', e);
    return { error: 'Could not save the location. Please try again.' };
  }
  refreshLocations();
  if (!id) redirect('/admin/locations?saved=1');
  return { ok: true, at: Date.now() };
}

export async function toggleLocation(id: string, active: boolean) {
  await requireStaff();
  const p = z.string().uuid().safeParse(id);
  if (!p.success) return;
  await staffJson(`locations?id=eq.${p.data}`, { method: 'PATCH', body: JSON.stringify({ active: Boolean(active) }) });
  refreshLocations();
}

/** Swap a location with its neighbour in the list (by sort_order). */
export async function moveLocation(id: string, dir: 'up' | 'down') {
  await requireStaff();
  if (!z.string().uuid().safeParse(id).success) return;
  const rows = await staffJson<{ id: string; sort_order: number }[]>('locations?select=id,sort_order&order=sort_order.asc,city.asc');
  const i = rows.findIndex((r) => r.id === id);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  // Renumber in steps of 10 so the order stays clean after many moves.
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await Promise.all(
    rows.map((r, k) => ((k + 1) * 10 === r.sort_order ? null : staffJson(`locations?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ sort_order: (k + 1) * 10 }) }))),
  );
  refreshLocations();
}

export async function deleteLocation(form: FormData) {
  await requireStaff('admin');
  const id = z.string().uuid().parse(form.get('id'));
  await staffJson(`locations?id=eq.${id}`, { method: 'DELETE' });
  refreshLocations();
  redirect('/admin/locations');
}

/* ---------- FAQs ---------- */

const faqSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  topic: z.string().trim().min(2, 'Enter a topic').max(60, 'Keep the topic under 60 characters'),
  question: z.string().trim().min(5, 'Enter the question').max(200, 'Keep the question under 200 characters'),
  // Plain text only: the answer also goes into Google's FAQ structured data.
  answer: z.string().trim().min(10, 'Enter the answer').max(1500, 'Keep the answer under 1,500 characters').transform((v) => v.replace(/\r\n/g, '\n')),
  active: z.string().optional().transform((v) => v === 'on'),
});

export type FaqState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; at?: number };

function refreshFaqs() {
  revalidateTag('faqs');
  revalidatePath('/faq');
  revalidatePath('/admin/faqs');
}

type FaqOrderRow = { id: string; topic: string; sort_order: number };
const FAQ_ORDER = 'faqs?select=id,topic,sort_order&order=sort_order.asc,created_at.asc';

/** Renumber rows in steps of 10 so the order stays clean after many moves. */
async function renumberFaqs(rows: FaqOrderRow[]) {
  await Promise.all(
    rows.map((r, k) => ((k + 1) * 10 === r.sort_order ? null : staffJson(`faqs?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ sort_order: (k + 1) * 10 }) }))),
  );
}

export async function saveFaq(_prev: FaqState, form: FormData): Promise<FaqState> {
  await requireStaff();
  const parsed = faqSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }
  const { id, ...row } = parsed.data;
  try {
    const rows = await staffJson<FaqOrderRow[]>(FAQ_ORDER);
    const dup = await staffJson<{ id: string }[]>(`faqs?select=id&question=eq.${encodeURIComponent(row.question)}`);
    if (dup.some((d) => d.id !== id)) return { error: 'That question already exists.', fieldErrors: { question: 'This question is already in the list' } };
    const current = rows.find((r) => r.id === id);
    if (!id || (current && current.topic !== row.topic)) {
      // New question, or one moved to another topic: put it last in its topic, or last overall for a new topic.
      const inTopic = rows.filter((r) => r.topic === row.topic && r.id !== id);
      const after = inTopic.length ? inTopic[inTopic.length - 1].sort_order : rows.reduce((m, r) => Math.max(m, r.sort_order), 0);
      const payload = { ...row, sort_order: after + 5 };
      if (id) await staffJson(`faqs?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      else await staffJson('faqs', { method: 'POST', body: JSON.stringify(payload) });
      await renumberFaqs(await staffJson<FaqOrderRow[]>(FAQ_ORDER));
    } else {
      await staffJson(`faqs?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(row) });
    }
  } catch (e) {
    console.error('saveFaq failed', e);
    return { error: 'Could not save the question. Please try again.' };
  }
  refreshFaqs();
  if (!id) redirect('/admin/faqs?saved=1');
  return { ok: true, at: Date.now() };
}

export async function toggleFaq(id: string, active: boolean) {
  await requireStaff();
  if (!z.string().uuid().safeParse(id).success) return;
  await staffJson(`faqs?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ active: Boolean(active) }) });
  refreshFaqs();
}

/** Move a question up or down within its topic. */
export async function moveFaq(id: string, dir: 'up' | 'down') {
  await requireStaff();
  if (!z.string().uuid().safeParse(id).success) return;
  const rows = await staffJson<FaqOrderRow[]>(FAQ_ORDER);
  const i = rows.findIndex((r) => r.id === id);
  if (i < 0) return;
  const step = dir === 'up' ? -1 : 1;
  let j = i + step;
  while (j >= 0 && j < rows.length && rows[j].topic !== rows[i].topic) j += step;
  if (j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await renumberFaqs(rows);
  refreshFaqs();
}

/** Move a whole topic up or down on the page. */
export async function moveFaqTopic(topic: string, dir: 'up' | 'down') {
  await requireStaff();
  const rows = await staffJson<FaqOrderRow[]>(FAQ_ORDER);
  const topics = [...new Set(rows.map((r) => r.topic))];
  const i = topics.indexOf(topic);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= topics.length) return;
  [topics[i], topics[j]] = [topics[j], topics[i]];
  await renumberFaqs(topics.flatMap((t) => rows.filter((r) => r.topic === t)));
  refreshFaqs();
}

export async function deleteFaq(form: FormData) {
  await requireStaff('admin');
  const id = z.string().uuid().parse(form.get('id'));
  await staffJson(`faqs?id=eq.${id}`, { method: 'DELETE' });
  refreshFaqs();
  redirect('/admin/faqs');
}

/* ---------- Social links ---------- */

const socialSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  platform: z.string().refine(isPlatform, 'Pick a platform'),
  url: z.string().trim().max(400, 'That link is too long'),
  active: z.string().optional().transform((v) => v === 'on'),
});

export type SocialState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; at?: number };

function refreshSocial() {
  // The footer is on every page, so refresh the whole site.
  revalidateTag('social');
  revalidatePath('/', 'layout');
}

type SocialOrderRow = { id: string; sort_order: number };
const SOCIAL_ORDER = 'social_links?select=id,sort_order&order=sort_order.asc,created_at.asc';

async function renumberSocial(rows: SocialOrderRow[]) {
  await Promise.all(
    rows.map((r, k) => ((k + 1) * 10 === r.sort_order ? null : staffJson(`social_links?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ sort_order: (k + 1) * 10 }) }))),
  );
}

export async function saveSocialLink(_prev: SocialState, form: FormData): Promise<SocialState> {
  await requireStaff();
  const parsed = socialSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }
  const { id, platform, active } = parsed.data;
  let url: string | null = null;
  if (parsed.data.url) {
    const checked = checkSocialUrl(platform as SocialPlatform, parsed.data.url);
    if ('error' in checked) return { error: checked.error, fieldErrors: { url: checked.error } };
    url = checked.url;
  }
  try {
    if (id) {
      await staffJson(`social_links?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ url, active }) });
    } else {
      const existing = await staffJson<{ id: string }[]>(`social_links?select=id&platform=eq.${platform}`);
      if (existing.length) return { error: `${platforms[platform as SocialPlatform].label} is already in the list. Edit it there.` };
      const rows = await staffJson<SocialOrderRow[]>(SOCIAL_ORDER);
      const last = rows.reduce((m, r) => Math.max(m, r.sort_order), 0);
      await staffJson('social_links', { method: 'POST', body: JSON.stringify({ platform, url, active, sort_order: last + 10 }) });
    }
  } catch (e) {
    console.error('saveSocialLink failed', e);
    return { error: 'Could not save. Please try again.' };
  }
  refreshSocial();
  return { ok: true, at: Date.now() };
}

export async function toggleSocialLink(id: string, active: boolean) {
  await requireStaff();
  if (!z.string().uuid().safeParse(id).success) return;
  await staffJson(`social_links?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ active: Boolean(active) }) });
  refreshSocial();
}

export async function moveSocialLink(id: string, dir: 'up' | 'down') {
  await requireStaff();
  if (!z.string().uuid().safeParse(id).success) return;
  const rows = await staffJson<SocialOrderRow[]>(SOCIAL_ORDER);
  const i = rows.findIndex((r) => r.id === id);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await renumberSocial(rows);
  refreshSocial();
}

export async function deleteSocialLink(form: FormData) {
  await requireStaff('admin');
  const id = z.string().uuid().parse(form.get('id'));
  await staffJson(`social_links?id=eq.${id}`, { method: 'DELETE' });
  refreshSocial();
  redirect('/admin/social');
}
