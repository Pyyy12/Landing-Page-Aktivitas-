begin;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (
    category in ('Pekerjaan', 'Belajar', 'Komunitas', 'Pribadi')
  ),
  activity_date date not null,
  description text not null default '' check (char_length(description) <= 10000),
  is_published boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

alter table public.activities
  add column if not exists deletion_pending boolean not null default false;

create table if not exists public.activity_photos (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  drive_file_id text not null check (drive_file_id ~ '^[A-Za-z0-9_-]{1,200}$'),
  filename text not null check (char_length(filename) between 1 and 255),
  caption text not null default '' check (char_length(caption) <= 300),
  is_public boolean not null default false,
  sort_order integer not null check (sort_order between 0 and 23),
  unique (activity_id, drive_file_id)
);

create table if not exists public.activity_drive_deletions (
  drive_file_id text primary key,
  activity_id uuid references public.activities(id) on delete set null
);

create index if not exists activities_public_date_idx
  on public.activities (activity_date desc)
  where is_published;

alter table public.activities enable row level security;
alter table public.activity_photos enable row level security;
alter table public.activity_drive_deletions enable row level security;

drop policy if exists "Read public activities" on public.activities;
create policy "Read public activities"
  on public.activities for select to anon, authenticated
  using (is_published and not deletion_pending);

drop policy if exists "Admin activities" on public.activities;
create policy "Admin activities"
  on public.activities for all to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'admin');

drop policy if exists "Read public photos" on public.activity_photos;
create policy "Read public photos"
  on public.activity_photos for select to anon, authenticated
  using (
    is_public and exists (
      select 1
      from public.activities a
      where a.id = activity_id and a.is_published and not a.deletion_pending
    )
  );

drop policy if exists "Admin photos" on public.activity_photos;
create policy "Admin photos"
  on public.activity_photos for all to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'admin');

drop policy if exists "Admin Drive deletions" on public.activity_drive_deletions;
create policy "Admin Drive deletions"
  on public.activity_drive_deletions for all to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'admin');

revoke all on public.activities, public.activity_photos,
  public.activity_drive_deletions from anon, authenticated;

grant select on public.activities, public.activity_photos to anon, authenticated;
grant insert, update, delete on public.activities, public.activity_photos to authenticated;
grant select, insert on public.activity_drive_deletions to authenticated;

create or replace function public.begin_activity_deletion(
  p_id uuid,
  p_updated_at timestamptz
)
returns text[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  activity public.activities%rowtype;
begin
  if (select auth.jwt()->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Admin required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(18429, 1);

  select *
    into activity
    from public.activities
    where id = p_id
    for update;

  if not found then
    return array[]::text[];
  end if;

  if not activity.deletion_pending then
    if activity.updated_at is distinct from p_updated_at then
      raise exception 'Activity version conflict' using errcode = '40001';
    end if;

    update public.activities
      set deletion_pending = true,
          is_published = false
      where id = p_id;

    insert into public.activity_drive_deletions (drive_file_id, activity_id)
      select photo.drive_file_id, p_id
      from public.activity_photos photo
      where photo.activity_id = p_id
        and not exists (
          select 1
          from public.activity_photos other_photo
          join public.activities other_activity
            on other_activity.id = other_photo.activity_id
          where other_photo.drive_file_id = photo.drive_file_id
            and other_photo.activity_id <> p_id
            and not other_activity.deletion_pending
        )
      on conflict (drive_file_id) do nothing;
  end if;

  return array(
    select drive_file_id
    from public.activity_drive_deletions
    where activity_id = p_id
  );
end;
$$;

revoke all on function public.begin_activity_deletion(uuid, timestamptz)
  from public, anon;
grant execute on function public.begin_activity_deletion(uuid, timestamptz)
  to authenticated;

create or replace function public.save_activity(
  p_id uuid,
  p_updated_at timestamptz,
  p_title text,
  p_category text,
  p_date date,
  p_description text,
  p_publish boolean,
  p_photos jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target uuid;
begin
  if (select auth.jwt()->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Admin required' using errcode = '42501';
  end if;

  if jsonb_typeof(p_photos) is distinct from 'array' then
    raise exception 'Invalid photos';
  end if;

  if jsonb_array_length(p_photos) > 24 then
    raise exception 'Invalid photos';
  end if;

  perform pg_advisory_xact_lock(18429, 1);

  if exists (
    select 1
    from jsonb_array_elements(p_photos) as requested(photo)
    join public.activity_drive_deletions cleanup
      on cleanup.drive_file_id = requested.photo->>'drive_file_id'
  ) then
    raise exception 'Photo scheduled for deletion' using errcode = '55000';
  end if;

  if p_id is null then
    insert into public.activities (
      title, category, activity_date, description, is_published
    )
    values (p_title, p_category, p_date, p_description, p_publish)
    returning id into target;
  else
    update public.activities
      set title = p_title,
          category = p_category,
          activity_date = p_date,
          description = p_description,
          is_published = p_publish,
          updated_at = clock_timestamp()
      where id = p_id
        and updated_at = p_updated_at
        and not deletion_pending
      returning id into target;

    if target is null then
      raise exception 'Activity version conflict' using errcode = '40001';
    end if;
  end if;

  delete from public.activity_photos current_photo
    where current_photo.activity_id = target
      and not exists (
        select 1
        from jsonb_array_elements(p_photos) as requested(photo)
        where requested.photo->>'drive_file_id' = current_photo.drive_file_id
      );

  insert into public.activity_photos (
    activity_id, drive_file_id, filename, caption, is_public, sort_order
  )
    select target,
           photo->>'drive_file_id',
           photo->>'filename',
           photo->>'caption',
           (photo->>'is_public')::boolean,
           (position - 1)::integer
    from jsonb_array_elements(p_photos) with ordinality as requested(photo, position)
    on conflict (activity_id, drive_file_id) do update
      set filename = excluded.filename,
          caption = excluded.caption,
          is_public = excluded.is_public,
          sort_order = excluded.sort_order;

  return target;
end;
$$;

revoke all on function public.save_activity(
  uuid, timestamptz, text, text, date, text, boolean, jsonb
) from public, anon;

grant execute on function public.save_activity(
  uuid, timestamptz, text, text, date, text, boolean, jsonb
) to authenticated;

commit;