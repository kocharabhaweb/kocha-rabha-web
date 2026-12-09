grant usage on schema public to authenticated, service_role;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.english_sentences to authenticated;
grant select, insert on table public.translations to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant all on table public.profiles, public.english_sentences, public.translations to service_role;
grant usage, select on all sequences in schema public to service_role;
