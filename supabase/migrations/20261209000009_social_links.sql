-- Social media profiles shown in the site footer and on /contact, and listed in the Organization
-- structured data ("sameAs"). Visitors read rows that are shown and have a link; staff manage them from /admin/social.
create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null unique check (platform in ('youtube', 'linkedin', 'instagram', 'facebook', 'whatsapp', 'x', 'threads', 'telegram', 'pinterest')),
  -- Empty means "no link yet": the platform stays hidden on the site until a link is added.
  url text check (url is null or (url ~ '^https://[^\s]+$' and char_length(url) <= 300)),
  sort_order int not null default 10000,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index social_links_order_idx on public.social_links (active, sort_order);
alter table public.social_links enable row level security;

create policy "public reads shown social links" on public.social_links for select to anon, authenticated using (active and url is not null);
create policy "staff read all social links" on public.social_links for select to authenticated using (public.is_staff());
create policy "staff insert social links" on public.social_links for insert to authenticated with check (public.is_staff());
create policy "staff update social links" on public.social_links for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admins delete social links" on public.social_links for delete to authenticated using (public.is_staff('admin'));

create trigger social_links_touch before update on public.social_links for each row execute function public.touch_updated_at();

insert into public.social_links (platform, url, sort_order) values
  ('youtube', 'https://www.youtube.com/@lorixenergy', 10),
  ('linkedin', 'https://www.linkedin.com/company/lorixenergy/', 20),
  ('instagram', 'https://www.instagram.com/lorixenergy/', 30),
  ('facebook', 'https://www.facebook.com/people/LORIX-Energy/61595679987654/', 40),
  ('whatsapp', 'https://wa.me/message/JT2CQ57A3G5RB1', 50),
  ('x', null, 60);
