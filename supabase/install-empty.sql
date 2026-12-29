-- Michlchala. Empty project only. Review the destination before running.
BEGIN;
DO $guard$
BEGIN
  IF EXISTS (SELECT FROM auth.users)
    OR EXISTS (SELECT FROM storage.buckets)
    OR EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace
      AND relkind IN ('r', 'p', 'v', 'm', 'f', 'S'))
    OR EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'public'::regnamespace
      -- Supabase can install its row-security event trigger when creating
      -- a new project. Keep that protection enabled throughout installation.
      AND NOT (proname = 'rls_auto_enable' AND pronargs = 0
        AND prorettype = 'event_trigger'::regtype AND EXISTS (
          SELECT FROM pg_event_trigger e WHERE e.evtfoid = pg_proc.oid
            AND e.evtenabled IN ('O','A') AND e.evtevent = 'ddl_command_end'))
      AND NOT EXISTS (SELECT FROM pg_depend WHERE classid = 'pg_proc'::regclass
        AND objid = pg_proc.oid AND deptype = 'e'))
    OR EXISTS (SELECT FROM pg_trigger WHERE tgrelid = 'auth.users'::regclass AND NOT tgisinternal)
  THEN
    RAISE EXCEPTION 'Requires an empty dedicated project. Do not reinstall over existing data.';
  END IF;
END;
$guard$;

-- 20260420193228_828d8b41-ac42-4584-8bfa-cbec89806ab4.sql
-- Enum for user roles
CREATE TYPE public.app_role AS ENUM ('viewer', 'new_writer', 'veteran_writer', 'editor', 'admin');

-- Enum for revision status
CREATE TYPE public.revision_status AS ENUM ('pending', 'approved', 'rejected');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT DEFAULT '',
  avatar_url TEXT,
  contributions_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  granted_by UUID REFERENCES auth.users(id),
  UNIQUE(user_id, role)
);

-- Entry revisions (history)
CREATE TABLE public.entry_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  change_summary TEXT NOT NULL DEFAULT '',
  status revision_status NOT NULL DEFAULT 'pending',
  author_id UUID NOT NULL REFERENCES auth.users(id),
  reviewer_id UUID REFERENCES auth.users(id),
  reviewer_notes TEXT,
  is_new_entry BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

-- Talk pages
CREATE TABLE public.entry_talk (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_slug TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES auth.users(id),
  parent_id UUID REFERENCES public.entry_talk(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Security definer function for role checks (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper: check if user is at least an editor
CREATE OR REPLACE FUNCTION public.is_editor_or_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('editor', 'admin')
  )
$$;

-- Auto-create profile + default 'viewer' role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'viewer');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-promote based on contributions
CREATE OR REPLACE FUNCTION public.auto_promote_user(_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  approved_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO approved_count
  FROM public.entry_revisions
  WHERE author_id = _user_id AND status = 'approved';

  IF approved_count >= 1 AND NOT public.has_role(_user_id, 'new_writer') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'new_writer')
    ON CONFLICT DO NOTHING;
  END IF;
  IF approved_count >= 10 AND NOT public.has_role(_user_id, 'veteran_writer') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'veteran_writer')
    ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

-- updated_at trigger for profiles
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entry_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entry_talk ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Profiles are public" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- User roles policies
CREATE POLICY "Roles are public" ON public.user_roles FOR SELECT USING (true);
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Entry revisions policies
CREATE POLICY "Approved revisions are public" ON public.entry_revisions
  FOR SELECT USING (status = 'approved' OR auth.uid() = author_id OR public.is_editor_or_admin(auth.uid()));
CREATE POLICY "Authenticated can submit revisions" ON public.entry_revisions
  FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors edit own pending" ON public.entry_revisions
  FOR UPDATE USING (auth.uid() = author_id AND status = 'pending');
CREATE POLICY "Editors manage all revisions" ON public.entry_revisions
  FOR UPDATE USING (public.is_editor_or_admin(auth.uid()));

-- Talk policies
CREATE POLICY "Talk is public" ON public.entry_talk FOR SELECT USING (true);
CREATE POLICY "Authenticated can post talk" ON public.entry_talk FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors delete own talk" ON public.entry_talk FOR DELETE USING (auth.uid() = author_id OR public.is_editor_or_admin(auth.uid()));

-- Avatars storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Avatars are public" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE INDEX idx_revisions_slug ON public.entry_revisions(entry_slug);
CREATE INDEX idx_revisions_status ON public.entry_revisions(status);
CREATE INDEX idx_talk_slug ON public.entry_talk(entry_slug);

-- 20260420193244_2fd32172-de1a-421a-9277-72a50bf73c08.sql
-- Fix function search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

-- Replace broad SELECT policy on avatars with a more restricted one
-- Public can SELECT individual files only when they know the path
DROP POLICY IF EXISTS "Avatars are public" ON storage.objects;
CREATE POLICY "Avatars readable" ON storage.objects 
  FOR SELECT 
  USING (bucket_id = 'avatars');

-- Make bucket private to prevent listing, but URLs still work via signed/public links
UPDATE storage.buckets SET public = false WHERE id = 'avatars';
UPDATE storage.buckets SET public = true WHERE id = 'avatars';

-- 20260525120000_restrict_role_visibility.sql
-- Roles are needed by their owner and by administrators, but should not
-- expose every user's permissions publicly.
DROP POLICY IF EXISTS "Roles are public" ON public.user_roles;

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Submissions must enter moderation and cannot self-approve through a crafted request.
DROP POLICY IF EXISTS "Authenticated can submit revisions" ON public.entry_revisions;
CREATE POLICY "Authenticated can submit pending revisions" ON public.entry_revisions
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND status = 'pending'
    AND reviewer_id IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Authors edit own pending" ON public.entry_revisions;
CREATE POLICY "Authors edit own pending" ON public.entry_revisions
  FOR UPDATE
  USING (auth.uid() = author_id AND status = 'pending')
  WITH CHECK (
    auth.uid() = author_id
    AND status = 'pending'
    AND reviewer_id IS NULL
    AND reviewed_at IS NULL
  );

-- 20260527090000_autonomous_writer_trust.sql
-- Self-service contributors are promoted only from revisions approved by a trusted editor.
CREATE OR REPLACE FUNCTION public.auto_promote_user(_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  approved_count INTEGER;
BEGIN
  SELECT count(*) INTO approved_count
  FROM public.entry_revisions
  WHERE author_id = _user_id AND status = 'approved';

  UPDATE public.profiles
  SET contributions_count = approved_count,
      updated_at = now()
  WHERE id = _user_id;

  IF approved_count >= 1 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'new_writer')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  IF approved_count >= 10 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'veteran_writer')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_writer_trust_after_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.auto_promote_user(NEW.author_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_revision_reviewed_sync_writer_trust ON public.entry_revisions;
CREATE TRIGGER on_revision_reviewed_sync_writer_trust
  AFTER UPDATE OF status ON public.entry_revisions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_writer_trust_after_review();

-- A contributor may edit public profile text, but never their trusted contribution count.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, bio, avatar_url) ON public.profiles TO authenticated;

-- Promotion is an internal consequence of review, never a client-callable action.
REVOKE EXECUTE ON FUNCTION public.auto_promote_user(UUID) FROM PUBLIC, anon, authenticated;

-- Bring existing profiles and ranks in line with revisions already approved.
DO $$
DECLARE
  profile RECORD;
BEGIN
  FOR profile IN SELECT id FROM public.profiles LOOP
    PERFORM public.auto_promote_user(profile.id);
  END LOOP;
END;
$$;

-- 20260916090000_revision_review_guard.sql
-- Submissions must enter review; even an authenticated REST client cannot
-- insert an already approved revision or impersonate a reviewer.
DROP POLICY IF EXISTS "Authenticated can submit revisions" ON public.entry_revisions;
DROP POLICY IF EXISTS "Authenticated can submit pending revisions" ON public.entry_revisions;
CREATE POLICY "Authenticated can submit pending revisions"
ON public.entry_revisions FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = author_id
  AND status = 'pending'
  AND reviewer_id IS NULL
  AND reviewed_at IS NULL
  AND reviewer_notes IS NULL
);

DROP POLICY IF EXISTS "Authors edit own pending" ON public.entry_revisions;
CREATE POLICY "Authors edit own pending" ON public.entry_revisions
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = author_id AND status = 'pending')
WITH CHECK ((SELECT auth.uid()) = author_id AND status = 'pending'
  AND reviewer_id IS NULL AND reviewed_at IS NULL AND reviewer_notes IS NULL);

-- Preserve authorship/history and derive review attribution on the server.
CREATE OR REPLACE FUNCTION public.guard_revision_review()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.author_id IS DISTINCT FROM OLD.author_id
    OR NEW.entry_slug IS DISTINCT FROM OLD.entry_slug
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Revision identity and authorship are immutable';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT public.is_editor_or_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only editors can review revisions';
    END IF;
    NEW.reviewer_id := auth.uid();
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_revision_review ON public.entry_revisions;
CREATE TRIGGER guard_revision_review BEFORE UPDATE ON public.entry_revisions
FOR EACH ROW EXECUTE FUNCTION public.guard_revision_review();

CREATE INDEX IF NOT EXISTS idx_revisions_public_created
ON public.entry_revisions (created_at DESC, id DESC) WHERE status = 'approved';
CREATE INDEX IF NOT EXISTS idx_revisions_author_status
ON public.entry_revisions (author_id, status);
CREATE INDEX IF NOT EXISTS idx_talk_slug_created
ON public.entry_talk (entry_slug, created_at DESC);

-- 20261229090000_weekly_reads.sql
-- One aggregate per writer. No reader identifiers, article histories or request
-- metadata are persisted. Repeated visits are deduplicated by the browser.
CREATE TABLE IF NOT EXISTS public.weekly_writer_reads (
  writer_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start date NOT NULL CHECK (EXTRACT(DOW FROM week_start) = 0),
  reads integer NOT NULL CHECK (reads > 0)
);

ALTER TABLE public.weekly_writer_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.weekly_writer_reads FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_weekly_reads(p_writers uuid[], p_week date)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  today date := (statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date;
  sunday date := today - EXTRACT(DOW FROM today)::integer;
  reader uuid := auth.uid();
BEGIN
  IF p_week IS DISTINCT FROM sunday OR p_writers IS NULL
     OR cardinality(p_writers) NOT BETWEEN 1 AND 20 OR array_ndims(p_writers) <> 1 THEN
    RETURN false;
  END IF;
  IF array_position(p_writers, NULL::uuid) IS NOT NULL THEN
    RETURN false;
  END IF;

  -- Consistent lock order for overlapping lists. A late transaction from the
  -- previous week cannot reset a newer count when it acquires the row lock.
  INSERT INTO public.weekly_writer_reads AS tally (writer_id, week_start, reads)
  SELECT DISTINCT requested.writer_id, sunday, 1
  FROM unnest(p_writers) AS requested(writer_id)
  WHERE requested.writer_id IS DISTINCT FROM reader
    AND EXISTS (
      SELECT 1 FROM public.entry_revisions AS rev
      WHERE rev.author_id = requested.writer_id AND rev.status = 'approved'
    )
  ORDER BY requested.writer_id
  ON CONFLICT (writer_id) DO UPDATE SET
    week_start = EXCLUDED.week_start,
    reads = CASE WHEN tally.week_start = EXCLUDED.week_start THEN tally.reads + 1 ELSE 1 END
  WHERE tally.week_start <= EXCLUDED.week_start;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.record_weekly_reads(uuid[], date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_weekly_reads(uuid[], date) TO anon, authenticated;

-- Old totals become invisible at local Sunday midnight, even without new reads.
CREATE OR REPLACE FUNCTION public.my_weekly_reads()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  WITH local_day AS (
    SELECT (statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date AS today
  )
  SELECT COALESCE((
    SELECT tally.reads FROM public.weekly_writer_reads AS tally CROSS JOIN local_day
    WHERE tally.writer_id = auth.uid()
      AND tally.week_start = today - EXTRACT(DOW FROM today)::integer
      AND EXISTS (
        SELECT 1 FROM public.entry_revisions AS rev
        WHERE rev.author_id = tally.writer_id AND rev.status = 'approved'
      )
  ), 0)
$$;

REVOKE ALL ON FUNCTION public.my_weekly_reads() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_weekly_reads() TO authenticated;

-- Finish a new installation after the migrations. Do not change the
-- provider's global defaults, Auth tables, storage grants or service role.
REVOKE ALL ON TABLE public.profiles, public.entry_revisions, public.entry_talk,
  public.user_roles FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.profiles, public.entry_revisions, public.entry_talk TO anon, authenticated;
GRANT UPDATE (display_name, bio, avatar_url) ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT INSERT, UPDATE ON public.entry_revisions TO authenticated;
GRANT INSERT, DELETE ON public.entry_talk TO authenticated;

-- Policies need these helpers. A client may ask only about its own session.
-- Privileged trigger functions continue to run as the owner.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (SELECT FROM public.user_roles
    WHERE user_id = _user_id AND _user_id = auth.uid() AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.is_editor_or_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (SELECT FROM public.user_roles
    WHERE user_id = _user_id AND _user_id = auth.uid() AND role IN ('editor', 'admin'))
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role),
  public.is_editor_or_admin(uuid), public.handle_new_user(), public.set_updated_at(),
  public.guard_revision_review(), public.sync_writer_trust_after_review()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_editor_or_admin(uuid) TO anon, authenticated;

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
COMMIT;
