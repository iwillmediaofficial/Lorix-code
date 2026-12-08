-- Coimbatore is a regional office, not a factory (2026-12-08). The factory address is no longer shown.
alter type public.location_kind add value if not exists 'regional_office';
