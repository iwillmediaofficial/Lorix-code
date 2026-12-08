-- Featured locations get a full card on the Contact page; the rest open only when picked.
alter table public.locations add column if not exists featured boolean not null default false;
update public.locations set featured = true where city in ('Kochi', 'Coimbatore', 'Hyderabad');
