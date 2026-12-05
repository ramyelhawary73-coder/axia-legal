-- INSERT ... RETURNING evaluates SELECT RLS before a STABLE helper can re-read the new row.
-- The existing role helper checks both membership and the office access gate.
alter policy matters_select_authorized on public.matters
using (
  private.has_organization_role(
    organization_id,
    array['owner', 'admin', 'lawyer']::public.app_role[]
  )
  or private.can_access_matter(id)
);
