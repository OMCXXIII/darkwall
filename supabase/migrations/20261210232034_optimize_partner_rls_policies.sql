-- DarkWall · otimização de políticas RLS do programa de parceiros
-- Mantém a mesma autorização e reduz chamadas repetidas de auth.uid() por linha.
-- Também remove políticas SELECT redundantes e preserva leitura pública apenas de faixas ativas.

drop policy if exists commissions_owner_read on public.commissions;
create policy commissions_owner_read on public.commissions
for select to authenticated
using (
  referrer_user_id = (select auth.uid())
  or exists (select 1 from public.admins a where a.uid = (select auth.uid()))
);

drop policy if exists payout_requests_owner_read on public.payout_requests;
create policy payout_requests_owner_read on public.payout_requests
for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (select 1 from public.admins a where a.uid = (select auth.uid()))
);

drop policy if exists referral_attributions_participant_read on public.referral_attributions;
create policy referral_attributions_participant_read on public.referral_attributions
for select to authenticated
using (
  buyer_user_id = (select auth.uid())
  or referrer_user_id = (select auth.uid())
  or exists (select 1 from public.admins a where a.uid = (select auth.uid()))
);

drop policy if exists referral_settings_admin_read on public.referral_settings;
drop policy if exists referral_settings_admin_manage on public.referral_settings;
create policy referral_settings_admin_manage on public.referral_settings
for all to authenticated
using (exists (select 1 from public.admins a where a.uid = (select auth.uid())))
with check (exists (select 1 from public.admins a where a.uid = (select auth.uid())));

drop policy if exists referral_tiers_admin_manage on public.referral_tiers;
drop policy if exists referral_tiers_public_read on public.referral_tiers;
create policy referral_tiers_public_read on public.referral_tiers
for select to anon, authenticated
using (
  active = true
  or exists (select 1 from public.admins a where a.uid = (select auth.uid()))
);
create policy referral_tiers_admin_insert on public.referral_tiers
for insert to authenticated
with check (exists (select 1 from public.admins a where a.uid = (select auth.uid())));
create policy referral_tiers_admin_update on public.referral_tiers
for update to authenticated
using (exists (select 1 from public.admins a where a.uid = (select auth.uid())))
with check (exists (select 1 from public.admins a where a.uid = (select auth.uid())));
create policy referral_tiers_admin_delete on public.referral_tiers
for delete to authenticated
using (exists (select 1 from public.admins a where a.uid = (select auth.uid())));
