begin;

create table public.customer_shopping (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision int not null default 1 check (revision > 0),
  shopping jsonb not null check (
    jsonb_typeof(shopping) = 'object'
    and shopping ?& array['bag','saved','orders']
    and jsonb_typeof(shopping->'bag') = 'object'
    and jsonb_typeof(shopping->'saved') = 'object'
    and jsonb_typeof(shopping->'orders') = 'array'
    and jsonb_array_length(shopping->'orders') <= 20
    and octet_length(shopping::text) <= 65536
  )
);

alter table public.customer_shopping enable row level security;
revoke all on public.customer_shopping from public, anon, authenticated;
grant select, insert (shopping), update (shopping, revision)
  on public.customer_shopping to authenticated;

create policy "Read own shopping" on public.customer_shopping for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "Create own shopping" on public.customer_shopping for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own shopping" on public.customer_shopping for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
