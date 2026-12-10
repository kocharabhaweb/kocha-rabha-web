grant update on table public.translations to authenticated;

create policy "Users can update own translations"
  on public.translations for update
  to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create or replace view public.corpus_export_view as
select
  t.id as translation_id,
  t.profile_id,
  p.contributor_id,
  case when p.is_anonymous then null else p.full_name end as contributor_name,
  t.sentence_id,
  s.sentence_text as english_sentence,
  t.translated_text as kocha_rabha_translation,
  t.created_at
from public.translations t
join public.profiles p on p.id = t.profile_id
join public.english_sentences s on s.id = t.sentence_id;