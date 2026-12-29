-- Run in the Supabase SQL editor as the project owner. One read-only SELECT,
-- one row of booleans. No user data is returned. This does not test email delivery.
WITH required(rel, cols) AS (VALUES
  ('public.profiles', 'id display_name avatar_url bio contributions_count created_at'),
  ('public.user_roles', 'user_id role granted_by'),
  ('public.entry_revisions', 'id entry_slug author_id title summary category content tags change_summary is_new_entry status created_at reviewed_at reviewer_id reviewer_notes'),
  ('public.entry_talk', 'id entry_slug author_id parent_id body created_at')
), structure AS (
  SELECT rel, c.relrowsecurity IS TRUE AS secured,
    string_to_array(cols, ' ') <@ ARRAY(SELECT a.attname::text FROM pg_attribute a
      WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS complete
  FROM required LEFT JOIN pg_class c ON c.oid = to_regclass(rel)
), checks AS (
  SELECT bool_and(complete) AS core_schema, bool_and(secured) AS core_rls,
    bool_and(complete) FILTER (WHERE rel IN ('public.profiles','public.user_roles')) AS accounts
  FROM structure
), weekly AS (
  SELECT to_regclass('public.weekly_writer_reads') AS totals,
    to_regprocedure('public.record_weekly_reads(uuid[],date)') AS record_rpc,
    to_regprocedure('public.my_weekly_reads()') AS read_rpc
)
SELECT core_schema, core_rls,
  NOT EXISTS (
    SELECT 1 FROM (VALUES
      ('public.profiles','Profiles are public'), ('public.profiles','Users update own profile'),
      ('public.user_roles','Users read own roles'), ('public.user_roles','Admins manage roles'),
      ('public.entry_revisions','Approved revisions are public'),
      ('public.entry_revisions','Authenticated can submit pending revisions'),
      ('public.entry_revisions','Authors edit own pending'),
      ('public.entry_revisions','Editors manage all revisions'),
      ('public.entry_talk','Talk is public'), ('public.entry_talk','Authenticated can post talk'),
      ('public.entry_talk','Authors delete own talk')
    ) p(rel, policy)
    WHERE NOT EXISTS (SELECT FROM pg_policy WHERE polrelid = to_regclass(p.rel) AND polname = p.policy)
  ) AND NOT EXISTS (SELECT FROM pg_policy WHERE
    (polrelid = to_regclass('public.user_roles') AND polname = 'Roles are public') OR
    (polrelid = to_regclass('public.entry_revisions') AND polname = 'Authenticated can submit revisions')
  ) AS community_policies,
  NOT EXISTS (
    SELECT 1 FROM (VALUES
      ('auth.users','public.handle_new_user()'), ('public.profiles','public.set_updated_at()'),
      ('public.entry_revisions','public.guard_revision_review()'),
      ('public.entry_revisions','public.sync_writer_trust_after_review()')
    ) t(rel, fn)
    WHERE NOT EXISTS (SELECT FROM pg_trigger WHERE tgrelid = to_regclass(t.rel)
      AND tgfoid = to_regprocedure(t.fn) AND tgenabled IN ('O','A'))
  ) AS community_triggers,
  NOT EXISTS (
    SELECT 1 FROM (VALUES
      ('anon','profiles','SELECT'), ('anon','entry_revisions','SELECT'), ('anon','entry_talk','SELECT'),
      ('authenticated','profiles','SELECT'), ('authenticated','user_roles','SELECT INSERT DELETE'),
      ('authenticated','entry_revisions','SELECT INSERT UPDATE'), ('authenticated','entry_talk','SELECT INSERT DELETE')
    ) g(client, rel, rights), unnest(string_to_array(rights, ' ')) AS p(priv)
    WHERE has_table_privilege(client, to_regclass('public.' || rel), priv) IS NOT TRUE
  ) AS table_grants,
  has_schema_privilege('anon', 'public', 'USAGE')
    AND has_schema_privilege('authenticated', 'public', 'USAGE')
    AND has_function_privilege('anon', to_regprocedure('public.is_editor_or_admin(uuid)'), 'EXECUTE') IS TRUE
    AND has_function_privilege('authenticated', to_regprocedure('public.is_editor_or_admin(uuid)'), 'EXECUTE') IS TRUE
    AND EXISTS (SELECT FROM pg_proc p
      WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'has_role'
        AND p.pronargs = 2 AND p.proargtypes[0] = 'uuid'::regtype
        AND p.proargtypes[1] = to_regtype('public.app_role')
        AND has_function_privilege('authenticated', p.oid, 'EXECUTE')) AS policy_access,
  CASE WHEN accounts THEN
    has_column_privilege('authenticated','public.profiles','display_name','UPDATE')
    AND has_column_privilege('authenticated','public.profiles','bio','UPDATE')
    AND has_column_privilege('authenticated','public.profiles','avatar_url','UPDATE')
    AND NOT has_column_privilege('authenticated','public.profiles','contributions_count','UPDATE')
    AND has_function_privilege('authenticated', to_regprocedure('public.auto_promote_user(uuid)'), 'EXECUTE') IS FALSE
    AND has_function_privilege('anon', to_regprocedure('public.auto_promote_user(uuid)'), 'EXECUTE') IS FALSE
  ELSE false END AS profile_permissions,
  -- Delay parsing these fixed SELECTs until the account tables exist. Their
  -- only possible result is a literal true, even on an uninitialized project.
  CASE WHEN accounts THEN xmlexists('/table/row' PASSING query_to_xml(
    'SELECT true AS ok WHERE EXISTS (SELECT FROM public.user_roles WHERE role::text = ''admin'')',
    false, false, '')) ELSE false END AS admin_present,
  CASE WHEN accounts THEN xmlexists('/table/row' PASSING query_to_xml(
    'SELECT true AS ok WHERE NOT EXISTS (
      SELECT FROM auth.users u FULL JOIN public.profiles p ON p.id = u.id
      WHERE u.id IS NULL OR p.id IS NULL OR NOT EXISTS (
        SELECT FROM public.user_roles r WHERE r.user_id = u.id))',
    false, false, '')) ELSE false END AS accounts_linked,
  EXISTS (SELECT FROM storage.buckets WHERE id = 'avatars' AND public)
    AND (SELECT count(*) = 3 FROM pg_policy WHERE polrelid = to_regclass('storage.objects')
      AND polname IN ('Avatars readable','Users upload own avatar','Users update own avatar')) AS avatar_storage,
  EXISTS (SELECT FROM pg_class WHERE oid = totals AND relrowsecurity)
    AND NOT has_table_privilege('anon',totals,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
    AND NOT has_table_privilege('authenticated',totals,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') AS weekly_table_protected,
  (SELECT count(*) = 2 FROM pg_proc WHERE oid IN (record_rpc,read_rpc) AND prosecdef)
    AND has_function_privilege('anon', record_rpc, 'EXECUTE')
    AND has_function_privilege('authenticated', record_rpc, 'EXECUTE')
    AND has_function_privilege('authenticated', read_rpc, 'EXECUTE')
    AND NOT has_function_privilege('anon', read_rpc, 'EXECUTE') AS weekly_rpcs
FROM checks CROSS JOIN weekly;
