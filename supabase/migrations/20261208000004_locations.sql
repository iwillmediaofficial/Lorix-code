-- Office locations shown on the Pan-India map (Contact, About, Home).
-- Visitors can read active locations; staff manage them from /admin/locations.
create type public.location_kind as enum ('head_office', 'factory', 'branch');

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  city text not null check (char_length(city) between 2 and 60),
  state text check (char_length(state) <= 60),
  kind public.location_kind not null default 'branch',
  -- Contact details are optional: the public card hides any that are empty.
  address text check (char_length(address) <= 300),
  phone text check (phone ~ '^\+?[0-9 ()-]{6,20}$'),
  email text check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  map_url text check (char_length(map_url) <= 500 and map_url ~ '^https://'),
  -- Pin position on the map (decimal degrees, inside India's bounding box).
  lat numeric(8, 5) not null check (lat between 6 and 37.5),
  lng numeric(8, 5) not null check (lng between 68 and 98),
  sort_order int not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index locations_order_idx on public.locations (active, sort_order, city);
alter table public.locations enable row level security;

create policy "public reads active locations" on public.locations for select to anon, authenticated using (active);
create policy "staff read all locations" on public.locations for select to authenticated using (public.is_staff());
create policy "staff insert locations" on public.locations for insert to authenticated with check (public.is_staff());
create policy "staff update locations" on public.locations for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admins delete locations" on public.locations for delete to authenticated using (public.is_staff('admin'));

create trigger locations_touch before update on public.locations for each row execute function public.touch_updated_at();

-- Seed: real Kochi and Coimbatore details; the 10 branches carry SAMPLE contact details to replace in /admin/locations.
insert into public.locations (city, state, kind, address, phone, email, lat, lng, sort_order) values
  ('Kochi', 'Kerala', 'head_office', '21/152, Corrazone, Panadans, P.O. Kalamassery, Kochi University, Ernakulam 682022', '+91 96333 40051', 'lorixenergy@gmail.com', 10.05530, 76.32170, 10),
  ('Coimbatore', 'Tamil Nadu', 'factory', 'Periyanaickenpalayam, Coimbatore, Tamil Nadu', '+91 96333 40051', 'lorixenergy@gmail.com', 11.15400, 76.94950, 20),
  ('Mangalore', 'Karnataka', 'branch', 'Sample address, Mangalore, Karnataka', '+91 00000 00000', 'mangalore@example.com', 12.91410, 74.85600, 30),
  ('Hyderabad', 'Telangana', 'branch', 'Sample address, Hyderabad, Telangana', '+91 00000 00000', 'hyderabad@example.com', 17.38500, 78.48670, 40),
  ('Visakhapatnam', 'Andhra Pradesh', 'branch', 'Sample address, Visakhapatnam, Andhra Pradesh', '+91 00000 00000', 'vizag@example.com', 17.68680, 83.21850, 50),
  ('Surat', 'Gujarat', 'branch', 'Sample address, Surat, Gujarat', '+91 00000 00000', 'surat@example.com', 21.17020, 72.83110, 60),
  ('Nagpur', 'Maharashtra', 'branch', 'Sample address, Nagpur, Maharashtra', '+91 00000 00000', 'nagpur@example.com', 21.14580, 79.08820, 70),
  ('Ludhiana', 'Punjab', 'branch', 'Sample address, Ludhiana, Punjab', '+91 00000 00000', 'ludhiana@example.com', 30.90100, 75.85730, 80),
  ('Lucknow', 'Uttar Pradesh', 'branch', 'Sample address, Lucknow, Uttar Pradesh', '+91 00000 00000', 'lucknow@example.com', 26.84670, 80.94620, 90),
  ('Jammu', 'Jammu and Kashmir', 'branch', 'Sample address, Jammu, Jammu and Kashmir', '+91 00000 00000', 'jammu@example.com', 32.72660, 74.85700, 100),
  ('Jaipur', 'Rajasthan', 'branch', 'Sample address, Jaipur, Rajasthan', '+91 00000 00000', 'jaipur@example.com', 26.91240, 75.78730, 110),
  ('Guwahati', 'Assam', 'branch', 'Sample address, Guwahati, Assam', '+91 00000 00000', 'guwahati@example.com', 26.14450, 91.73620, 120);
