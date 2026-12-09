-- 1. PROFILES TABLE (Linked 1:1 with Supabase Auth Users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  contributor_id text unique not null,
  -- Informed Consent fields
  consent_voluntary boolean not null default false,
  consent_textual_data boolean not null default false,
  consent_academic_reuse boolean not null default false,
  age_confirmation text not null,
  is_anonymous boolean not null default true,
  credit_in_publications boolean not null default false,
  -- Personal Info fields
  full_name text,
  age integer check (age > 0 and age < 120),
  occupation text not null,
  qualification text,
  domicile_district text not null,
  domicile_state text not null,
  is_kocha_rabha_mother_tongue boolean not null,
  other_fluent_languages text,
  related_languages text[] default '{}',
  created_at timestamptz not null default now()
);

-- 2. ENGLISH SENTENCES TABLE (Dataset)
create table if not exists public.english_sentences (
  id bigint generated always as identity primary key,
  sentence_text text not null,
  created_at timestamptz not null default now()
);

-- 3. TRANSLATIONS TABLE (Linked to Profile ID & Sentence ID)
create table if not exists public.translations (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  sentence_id bigint not null references public.english_sentences(id) on delete cascade,
  translated_text text not null,
  created_at timestamptz not null default now(),
  unique (profile_id, sentence_id)
);

-- ENABLE ROW LEVEL SECURITY (Blocks all unauthenticated reads/writes)
alter table public.profiles enable row level security;
alter table public.english_sentences enable row level security;
alter table public.translations enable row level security;

-- POLICIES: PROFILES
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- POLICIES: ENGLISH SENTENCES
create policy "Authenticated users can read sentences"
  on public.english_sentences for select
  to authenticated
  using (true);

-- POLICIES: TRANSLATIONS
create policy "Users can view own translations"
  on public.translations for select
  to authenticated
  using (auth.uid() = profile_id);

create policy "Users can insert own translations"
  on public.translations for insert
  to authenticated
  with check (auth.uid() = profile_id);

-- SEED SAMPLE SENTENCES
insert into public.english_sentences (sentence_text) values
  ('The sun rises early over the river in the morning.'),
  ('Where are you going with that basket of rice?'),
  ('My grandmother told us stories by the fire last night.'),
  ('Please bring some clean water from the well.'),
  ('The children are playing near the bamboo grove.');
