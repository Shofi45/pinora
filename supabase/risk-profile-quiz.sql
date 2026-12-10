-- Run after supabase/admin.sql in Supabase SQL Editor.
-- Adds persistent, admin-managed questions for the investment risk profile.

begin;

create table if not exists public.risk_profile_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 1 and 500),
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  scores jsonb not null check (jsonb_typeof(scores) = 'array'),
  sort_order integer not null default 1,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint risk_profile_options_count check (
    case
      when jsonb_typeof(options) = 'array'
      then jsonb_array_length(options) between 2 and 4
      else false
    end
  ),
  constraint risk_profile_scores_count check (
    case
      when jsonb_typeof(scores) = 'array'
      then jsonb_array_length(scores) between 2 and 4
      else false
    end
  ),
  constraint risk_profile_option_score_count check (
    case
      when jsonb_typeof(options) = 'array'
        and jsonb_typeof(scores) = 'array'
      then jsonb_array_length(options) = jsonb_array_length(scores)
      else false
    end
  )
);

create index if not exists risk_profile_questions_order_idx
  on public.risk_profile_questions (sort_order, created_at);

alter table public.risk_profile_questions enable row level security;

drop policy if exists "risk_profile_questions_public_or_admin_select"
  on public.risk_profile_questions;
drop policy if exists "risk_profile_questions_admin_insert"
  on public.risk_profile_questions;
drop policy if exists "risk_profile_questions_admin_update"
  on public.risk_profile_questions;
drop policy if exists "risk_profile_questions_admin_delete"
  on public.risk_profile_questions;

create policy "risk_profile_questions_public_or_admin_select"
  on public.risk_profile_questions
  for select to anon, authenticated
  using (published or public.is_finora_admin());
create policy "risk_profile_questions_admin_insert"
  on public.risk_profile_questions
  for insert to authenticated
  with check (public.is_finora_admin());
create policy "risk_profile_questions_admin_update"
  on public.risk_profile_questions
  for update to authenticated
  using (public.is_finora_admin())
  with check (public.is_finora_admin());
create policy "risk_profile_questions_admin_delete"
  on public.risk_profile_questions
  for delete to authenticated
  using (public.is_finora_admin());

grant select on public.risk_profile_questions to anon, authenticated;
grant insert, update, delete on public.risk_profile_questions to authenticated;
grant all on public.risk_profile_questions to service_role;

insert into public.risk_profile_questions as existing
  (id, question, options, scores, sort_order, published)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Berapa jangka waktu investasi yang Anda inginkan?',
    '["<1 tahun","1-2 tahun","2-5 tahun",">5 tahun"]'::jsonb,
    '[2,5,10,15]'::jsonb,
    1,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Apakah tujuan Anda membeli produk investasi?',
    '["Keamanan dana investasi","Pendapatan dan keamanan dana investasi","Pendapatan dan pertumbuhan dalam jangka menengah","Pendapatan dan pertumbuhan dalam jangka panjang"]'::jsonb,
    '[2,5,10,15]'::jsonb,
    2,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'Jenis nasabah manakah di bawah ini yang sesuai dengan toleransi risiko Anda?',
    '["Risk Averse — tidak sanggup menanggung risiko penurunan nilai investasi.","Risk Neutral — sanggup mengambil risiko sedang/moderat dengan tetap hati-hati dalam memilih instrumen.","Risk Taker — sanggup menerima risiko lebih tinggi dengan harapan memperoleh hasil investasi lebih tinggi."]'::jsonb,
    '[2,5,10]'::jsonb,
    3,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'Bagaimana pandangan Anda mengenai kemungkinan Anda kehilangan sebagian dari pokok investasi Anda?',
    '["Saya tidak bersedia mengalami kerugian dari investasi saya.","Saya bersedia menerima sedikit fluktuasi investasi saya karena saya melakukan untuk jangka panjang","Saya bersedia mengambil lebih banyak risiko untuk mendapatkan keuntungan yang optimal"]'::jsonb,
    '[2,5,10]'::jsonb,
    4,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'Berapa besar pendapatan per bulan Anda yang ingin diinvestasikan pada produk investasi?',
    '["<10%","10-25%","26-75%",">75%"]'::jsonb,
    '[2,5,10,15]'::jsonb,
    5,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'Bagaimanakah pengetahuan Anda mengenai produk investasi?',
    '["Saya mengetahui namun hanya terbatas bahwa produk investasi berbeda dengan deposito berjangka dan di dalamnya mengandung risiko penurunan nilai investasi","Saya cukup memahami mekanisme kerja produk investasi yang saya pilih dengan baik dan mengetahui perbedaan dari masing-masing jenis investasi","Saya sangat memahami mekanisme kerja produk investasi, jenis-jenis produk investasi, serta telah memiliki pengalaman dalam berinvestasi"]'::jsonb,
    '[2,5,10]'::jsonb,
    6,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    'Seberapa besar pemahaman Anda mengenai produk investasi yang Anda miliki?',
    '["Sangat kurang","Kurang","Cukup","Baik"]'::jsonb,
    '[2,5,10,15]'::jsonb,
    7,
    true
  )
on conflict (id) do update
  set options = excluded.options,
      updated_at = now()
  where existing.options = '["Risk Averse","Risk Neutral","Risk Taker"]'::jsonb
    or existing.options = '["Saya tidak bersedia mengalami kerugian dari investasi","Saya bersedia menerima sedikit fluktuasi investasi saya karena saya melakukan untuk jangka panjang","Saya bersedia mengambil lebih banyak risiko untuk mendapatkan keuntungan yang optimal"]'::jsonb;

commit;
