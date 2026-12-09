grant select on table public.english_sentences to anon;

create policy "Anyone can read sample sentences"
  on public.english_sentences for select
  to anon
  using (true);