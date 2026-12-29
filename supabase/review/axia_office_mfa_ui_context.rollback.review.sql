-- REVIEW ONLY. Roll back UI context before R2A/foundation and only when no office requires MFA.
begin;
do $$ begin
  if exists(select 1 from private.office_mfa_requirements where enabled) then
    raise exception 'Disable and review enabled offices before rollback';
  end if;
end $$;
drop function public.axia_office_mfa_ui_context(text);
drop function private.axia_office_mfa_ui_context(text);
commit;
