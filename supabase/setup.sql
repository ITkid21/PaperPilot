create extension if not exists pgcrypto;

create or replace function public.is_paperpilot_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'jainatharv2006@gmail.com'
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  regular_per_sheet integer not null check (regular_per_sheet between 0 and 1000000),
  peak_per_sheet integer not null check (peak_per_sheet between 0 and 1000000),
  regular_urgency_fee integer not null check (regular_urgency_fee between 0 and 1000000),
  peak_urgency_fee integer not null check (peak_urgency_fee between 0 and 1000000),
  regular_priority_fee_min integer,
  regular_priority_fee_max integer,
  peak_priority_fee_min integer,
  peak_priority_fee_max integer,
  peak_season_months smallint[] not null default array[4, 5, 11, 12]::smallint[],
  is_site_offline boolean not null default false,
  offline_message text not null default 'We are temporarily unavailable. Please check back soon.',
  updated_at timestamptz not null default now(),
  check (
    (regular_priority_fee_min is null and regular_priority_fee_max is null)
    or (regular_priority_fee_min is not null and regular_priority_fee_max is not null
      and regular_priority_fee_min between 0 and 1000000
      and regular_priority_fee_max between regular_priority_fee_min and 1000000)
  ),
  check (
    (peak_priority_fee_min is null and peak_priority_fee_max is null)
    or (peak_priority_fee_min is not null and peak_priority_fee_max is not null
      and peak_priority_fee_min between 0 and 1000000
      and peak_priority_fee_max between peak_priority_fee_min and 1000000)
  ),
  check (cardinality(peak_season_months) <= 12),
  check (peak_season_months <@ array[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]::smallint[]),
  check (offline_message <> '')
);

insert into public.site_settings (
  id, regular_per_sheet, peak_per_sheet, regular_urgency_fee, peak_urgency_fee,
  peak_priority_fee_min, peak_priority_fee_max, peak_season_months
)
values (1, 20, 25, 400, 500, 500, 1000, array[4, 5, 11, 12]::smallint[])
on conflict (id) do nothing;

create table if not exists public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  review_text text not null check (char_length(review_text) between 1 and 1000),
  rating smallint not null check (rating between 1 and 5),
  image_path text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.page_visits (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  page_path text not null check (char_length(page_path) between 1 and 200),
  visited_at timestamptz not null default now()
);

create index if not exists page_visits_visited_at_idx on public.page_visits (visited_at);

create or replace function public.admin_visit_summary()
returns table (visit_date date, total_visits bigint)
language sql
stable
set search_path = ''
as $$
  select (page_visits.visited_at at time zone 'UTC')::date, count(*)
  from public.page_visits
  where public.is_paperpilot_admin()
    and page_visits.visited_at >= now() - interval '30 days'
  group by 1;
$$;

alter table public.site_settings enable row level security;
alter table public.customer_reviews enable row level security;
alter table public.page_visits enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "MFA admin can manage site settings" on public.site_settings;
drop policy if exists "MFA admin can update site settings" on public.site_settings;
create policy "MFA admin can update site settings"
  on public.site_settings for update to authenticated
  using (public.is_paperpilot_admin()) with check (public.is_paperpilot_admin());

drop policy if exists "Public can read published reviews" on public.customer_reviews;
create policy "Public can read published reviews"
  on public.customer_reviews for select to anon, authenticated using (is_published);
drop policy if exists "MFA admin can manage reviews" on public.customer_reviews;
create policy "MFA admin can manage reviews"
  on public.customer_reviews for all to authenticated
  using (public.is_paperpilot_admin()) with check (public.is_paperpilot_admin());

drop policy if exists "Visitors can record page visits" on public.page_visits;
create policy "Visitors can record page visits"
  on public.page_visits for insert to anon, authenticated
  with check (char_length(page_path) between 1 and 200);
drop policy if exists "MFA admin can read page visits" on public.page_visits;
create policy "MFA admin can read page visits"
  on public.page_visits for select to authenticated using (public.is_paperpilot_admin());

revoke all on function public.is_paperpilot_admin() from public, anon;
grant execute on function public.is_paperpilot_admin() to authenticated;
revoke all on function public.admin_visit_summary() from public, anon;
grant execute on function public.admin_visit_summary() to authenticated;
grant select on public.site_settings, public.customer_reviews to anon, authenticated;
grant insert on public.page_visits to anon, authenticated;
revoke insert, delete on public.site_settings from authenticated;
grant update on public.site_settings to authenticated;
grant insert, update, delete on public.customer_reviews to authenticated;
grant select on public.page_visits to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('customer-reviews', 'customer-reviews', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view review images" on storage.objects;
create policy "Public can view review images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'customer-reviews');
drop policy if exists "MFA admin can upload review images" on storage.objects;
create policy "MFA admin can upload review images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'customer-reviews' and public.is_paperpilot_admin());
drop policy if exists "MFA admin can update review images" on storage.objects;
create policy "MFA admin can update review images"
  on storage.objects for update to authenticated
  using (bucket_id = 'customer-reviews' and public.is_paperpilot_admin())
  with check (bucket_id = 'customer-reviews' and public.is_paperpilot_admin());
drop policy if exists "MFA admin can delete review images" on storage.objects;
create policy "MFA admin can delete review images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'customer-reviews' and public.is_paperpilot_admin());
