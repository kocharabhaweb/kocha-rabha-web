create or replace function public.get_contributors_directory()
returns table (
  contributor_id text,
  credit_name text,
  is_kocha_rabha_mother_tongue boolean,
  related_languages text[],
  translation_count bigint,
  sample_sentence_id bigint,
  sample_english_sentence text,
  sample_translation text
)
language sql
security definer
set search_path = public
as $$
  select
    p.contributor_id,
    case
      when p.is_anonymous = false and p.credit_in_publications = true then p.full_name
      else null
    end as credit_name,
    p.is_kocha_rabha_mother_tongue,
    coalesce(p.related_languages, '{}') as related_languages,
    stats.total_count as translation_count,
    sample.sentence_id as sample_sentence_id,
    sample.sentence_text as sample_english_sentence,
    sample.translated_text as sample_translation
  from public.profiles p
  join lateral (
    select count(*)::bigint as total_count
    from public.translations t
    where t.profile_id = p.id
  ) stats on stats.total_count > 0
  join lateral (
    select
      t.sentence_id,
      s.sentence_text,
      t.translated_text
    from public.translations t
    join public.english_sentences s on s.id = t.sentence_id
    where t.profile_id = p.id
    order by t.created_at desc
    limit 1
  ) sample on true
  order by stats.total_count desc, p.created_at desc;
$$;

grant execute on function public.get_contributors_directory() to anon, authenticated;

create or replace function public.get_contributor_translations(target_contributor_id text)
returns table (
  translation_id bigint,
  sentence_id bigint,
  english_sentence text,
  kocha_rabha_translation text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    t.id as translation_id,
    t.sentence_id,
    s.sentence_text as english_sentence,
    t.translated_text as kocha_rabha_translation,
    t.created_at
  from public.translations t
  join public.profiles p on p.id = t.profile_id
  join public.english_sentences s on s.id = t.sentence_id
  where p.contributor_id = target_contributor_id
  order by t.sentence_id asc;
$$;

grant execute on function public.get_contributor_translations(text) to anon, authenticated;