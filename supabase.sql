-- Jalankan di Supabase > SQL Editor.
-- 1) Jadual laporan
create extension if not exists pgcrypto;

create table if not exists public.character_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null,
  report_time time not null,
  class_name text not null check (class_name in (
    '1 Al Farabi','1 Al Battani','1 Al Razzi','1 Ibnu Sina',
    '1 Ibnu Batutta','1 Ibnu Khaldun','1 Ibnu Wafid'
  )),
  core_elements text[] not null check (cardinality(core_elements) > 0),
  activity_notes text not null,
  image_paths text[] not null default '{}',
  prepared_by text not null,
  teacher_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists character_reports_date_idx
  on public.character_reports(report_date);

alter table public.character_reports enable row level security;

-- Guru boleh menghantar laporan tanpa akaun.
drop policy if exists "Anyone can submit character reports" on public.character_reports;
create policy "Anyone can submit character reports"
on public.character_reports for insert to anon, authenticated
with check (true);

-- Akaun Supabase yang authenticated boleh membaca laporan.
-- Matikan pendaftaran pengguna awam dalam Supabase Authentication.
drop policy if exists "Coordinator can read character reports" on public.character_reports;
create policy "Coordinator can read character reports"
on public.character_reports for select to authenticated
using (true);

-- 2) Bucket gambar private
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('character-photos','character-photos',false,5242880,array['image/jpeg','image/png'])
on conflict (id) do update set public=false, file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png'];

-- Guru boleh muat naik gambar; nama fail disusun dalam folder UUID laporan.
drop policy if exists "Allow report photo uploads" on storage.objects;
create policy "Allow report photo uploads"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'character-photos');

-- Penyelaras yang log masuk boleh melihat/mencetak gambar.
drop policy if exists "Coordinator can view report photos" on storage.objects;
create policy "Coordinator can view report photos"
on storage.objects for select to authenticated
using (bucket_id = 'character-photos');

-- Nota keselamatan:
-- Dalam Supabase Authentication > Providers/Settings, matikan sign-up awam.
-- Cipta satu akaun e-mel/kata laluan untuk penyelaras sahaja.
-- Jangan sekali-kali letak service_role key dalam config.js atau GitHub.
