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
