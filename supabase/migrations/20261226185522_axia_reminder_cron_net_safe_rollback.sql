begin;
do $$ begin
 if exists(select 1 from net.http_request_queue) or exists(select 1 from net._http_response) or exists(select 1 from private.axia_reminder_http_runs) or exists(select 1 from cron.job where command ilike '%net.http_%' or command ilike '%axia_queue_reminder_dispatch%') then
 raise exception 'AXIA rollback blocked: network queue or job in use'; end if;
end $$;
drop function private.axia_queue_reminder_dispatch(text);
drop table private.axia_reminder_http_runs;
drop extension pg_net;
commit;
