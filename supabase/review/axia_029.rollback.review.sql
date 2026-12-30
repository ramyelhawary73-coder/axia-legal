-- Review only. Never run on hosted Supabase. Isolated test on empty database.
begin;
set local lock_timeout='2s';
do $undo$
declare n text; occupied boolean;
begin
 foreach n in array array['axk_outputs','axk_reviews','axk_evidence','axk_versions',
 'axk_templates','axk_types','axk_import_rows','axk_rights'] loop
   execute format('lock table private.%I in access exclusive mode',n);
   execute format('select exists(select 1 from private.%I)',n) into occupied;
   if occupied then raise exception 'retain used objects'; end if;
   execute format('drop table private.%I restrict',n);
 end loop;
end $undo$;
commit;
