create or replace function public.get_public_translations(limit_count integer default 100)
returns table (
  translation_id bigint,
  sentence_id bigint,
  english_sentence text,
  kocha_rabha_translation text,
  contributor_id text,
  credit_name text,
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
    p.contributor_id,
    case
      when p.is_anonymous = false and p.credit_in_publications = true then p.full_name
      else null
    end as credit_name,
    t.created_at
  from public.translations t
  join public.english_sentences s on s.id = t.sentence_id
  join public.profiles p on p.id = t.profile_id
  order by t.created_at desc
  limit limit_count;
$$;

grant execute on function public.get_public_translations(integer) to anon, authenticated;