// Local cold029 only. No data is read with elevated privileges by the RPC.
import assert from "node:assert/strict";
import {standalone} from "./local-step.mjs";
assert.ok(process.env.AXIA_COLD_029==="1"&&process.env.AXIA_FULL_029==="1"&&!process.env.VERCEL);
const body=`
declare
  who uuid:=auth.uid();
  offices jsonb:=public.axia_workspace_access();
  org uuid;
  member_role public.app_role;
  m jsonb;
  draft jsonb;
  file_count integer:=0;
begin
  if who is null or jsonb_array_length(offices) is distinct from 1
     or offices->0->>'access' is distinct from 'ready'
     or offices->0->'mfa_protected' is distinct from 'true'::jsonb then return null; end if;
  select organization_id,role into strict org,member_role
    from public.organization_members where user_id=who;
  if org::text is distinct from offices->0->>'organization_id'
     or member_role is null or member_role not in ('owner','admin','lawyer') then return null; end if;
  select jsonb_build_object('id',t.id,'case_number',t.case_number,'client_id',t.client_id,
    'clients',jsonb_build_object('name',c.name,'address',c.address,'capacity',c.capacity,
      'reference',c.reference,'representation',c.representation)) into strict m
    from public.matters t join public.clients c on c.id=t.client_id and c.organization_id=t.organization_id
    where t.id=p_matter and t.organization_id=org;
  draft:=(select jsonb_build_object('id',d.id,'revision',d.revision,'payload',
    jsonb_build_object('pilot',jsonb_build_object('code',d.payload#>'{pilot,code}',
      'approved',d.payload#>'{pilot,approved}','fingerprint',d.payload#>'{pilot,fingerprint}',
      'values',d.payload#>'{pilot,values}','sections',d.payload#>'{pilot,sections}')))
    from public.legal_drafts d where d.organization_id=org and d.matter_id=p_matter
      and not d.archived and d.payload->'pilot'->>'code'='AX-DOC-029');
  if draft is not null then
    select count(*) into file_count from public.review_files f
      where f.draft_id=(draft->>'id')::uuid and f.revision=(draft->>'revision')::integer;
  end if;
  return jsonb_build_object('actor',who,'office',org,'role',member_role,
    'matter',m,'draft',draft,'fileCount',file_count);
exception when no_data_found or too_many_rows or cardinality_violation then return null;
end`;
export async function archiveRead(db,mode){
  if(mode==="apply"){
    await db.query(`create function public.archive_read_029(p_matter uuid) returns jsonb
      language plpgsql stable security invoker set search_path='' as $$${body}$$;
      revoke all on function public.archive_read_029(uuid) from public,anon,service_role;
      grant execute on function public.archive_read_029(uuid) to authenticated`);
  }
  const {rows:[r]}=await db.query(`select prosrc,prosecdef,provolatile,proconfig,
    not exists(select 1 from aclexplode(proacl) g where
      g.grantee not in (proowner,'authenticated'::regrole::oid) or
      (g.grantee<>proowner and g.is_grantable)) as restricted,
    has_function_privilege('anon',oid,'EXECUTE') as anonymous,
    has_function_privilege('authenticated',oid,'EXECUTE') as signed
    from pg_proc where oid='public.archive_read_029(uuid)'::regprocedure`);
  assert.deepEqual(r,{prosrc:body,prosecdef:false,provolatile:"s",proconfig:['search_path=""'],restricted:true,anonymous:false,signed:true});
  if(mode==="restore")await db.query("drop function public.archive_read_029(uuid)");
  if(mode!=="verify")await db.query("notify pgrst,'reload schema'");
  console.log("PASS",mode,"local single-snapshot archive read, invoker RLS, no anonymous grant");
}
await standalone(import.meta.url,archiveRead);
