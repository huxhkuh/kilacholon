-- Run as an authorized owner on BOTH projects at the same write cutoff, in UTC.
-- Compare every group. NULL means unavailable or unchecked, never zero.
-- This SELECT is an inventory, not a backup. Also compare downloaded file bytes,
-- test login and confirm that every uploaded profile URL uses the new origin.
-- The four core community tables must exist. Weekly reads may be absent.
WITH photos AS (
  SELECT id, substring(avatar_url FROM '^https://[^/]+/storage/v1/object/public/avatars/([^?#]+)') AS path
  FROM public.profiles
), files AS (
  SELECT name, CASE WHEN size_text ~ '^[0-9]+$' THEN size_text::numeric END AS bytes
  FROM (SELECT name, to_jsonb(o)->'metadata'->>'size' AS size_text
        FROM storage.objects o WHERE bucket_id = 'avatars') AS sizes
), optional AS (
  -- Delay parsing until a table exists. These are fixed aggregate queries.
  SELECT 'weekly_reads' AS item, CASE WHEN to_regclass('public.weekly_writer_reads') IS NOT NULL THEN
    query_to_xml($q$
      SELECT count(*) AS n, coalesce(sum(reads),0) AS reads,
        encode(sha256(string_agg(sha256(convert_to(to_jsonb(w)::text, 'UTF8')),
          ''::bytea ORDER BY writer_id)), 'hex') AS checksum
      FROM public.weekly_writer_reads w
    $q$, false, false, '') END AS counts
  UNION ALL
  SELECT 'identities', CASE WHEN to_regclass('auth.identities') IS NOT NULL THEN
    query_to_xml($q$
      SELECT count(*) AS n,
        encode(sha256(string_agg(sha256(convert_to(jsonb_build_array(user_id, provider)::text, 'UTF8')),
          ''::bytea ORDER BY user_id, provider)), 'hex') AS checksum
      FROM auth.identities
    $q$, false, false, '') END
), records AS (
  -- Compare whole sets, including IDs and authorship, without returning individual
  -- identifiers or hashes. Never read passwords, tokens or identity payloads.
  SELECT 'accounts' AS kind, jsonb_build_array(id, raw_user_meta_data->>'community_rules_version') AS payload
    FROM auth.users
  UNION ALL SELECT 'profiles', (to_jsonb(p) - 'updated_at' - 'avatar_url') ||
    jsonb_build_object('avatar', coalesce(f.path, p.avatar_url))
    FROM public.profiles p JOIN photos f USING (id)
  UNION ALL SELECT 'roles', to_jsonb(r) FROM public.user_roles r
  UNION ALL SELECT 'revisions', to_jsonb(r) FROM public.entry_revisions r
  UNION ALL SELECT 'discussion', to_jsonb(t) FROM public.entry_talk t
  UNION ALL SELECT 'avatar_files', jsonb_build_array(name, bytes) FROM files
), digests AS (
  SELECT kind, sha256(convert_to(payload::text, 'UTF8')) AS digest FROM records
), totals AS (
  SELECT kind, count(*) AS rows,
    encode(sha256(string_agg(digest, ''::bytea ORDER BY digest)), 'hex') AS checksum
  FROM digests GROUP BY kind
)
SELECT item, coalesce(rows, 0) AS row_count, checksum AS set_sha256,
  CASE item
    WHEN 'accounts' THEN (SELECT jsonb_build_object(
      'with_rules_version', count(*) FILTER (WHERE raw_user_meta_data->>'community_rules_version' IS NOT NULL),
      'missing_profile', count(*) FILTER (WHERE NOT EXISTS (SELECT FROM public.profiles p WHERE p.id = u.id)),
      'missing_role', count(*) FILTER (WHERE NOT EXISTS (SELECT FROM public.user_roles r WHERE r.user_id = u.id))
    ) FROM auth.users u)
    WHEN 'profiles' THEN (SELECT jsonb_build_object(
      'custom_avatars', count(*) FILTER (WHERE avatar_url LIKE 'michlchala:v%'),
      'uploaded_photos', count(path),
      'unmatched_photos', count(*) FILTER (WHERE path IS NOT NULL AND
        (split_part(path, '/', 1) <> p.id::text OR NOT EXISTS (SELECT FROM files WHERE name = path))),
      'contributions', coalesce(sum(contributions_count),0)
    ) FROM public.profiles p JOIN photos USING (id))
    WHEN 'roles' THEN (SELECT jsonb_build_object(
      'admins', count(*) FILTER (WHERE role = 'admin'), 'editors', count(*) FILTER (WHERE role = 'editor')
    ) FROM public.user_roles)
    WHEN 'revisions' THEN (SELECT jsonb_build_object(
      'approved', count(*) FILTER (WHERE status = 'approved'), 'pending', count(*) FILTER (WHERE status = 'pending'),
      'rejected', count(*) FILTER (WHERE status = 'rejected'), 'articles', count(DISTINCT entry_slug)
    ) FROM public.entry_revisions)
    WHEN 'discussion' THEN (SELECT jsonb_build_object('replies', count(parent_id)) FROM public.entry_talk)
    WHEN 'avatar_files' THEN (SELECT jsonb_build_object(
      'known_bytes', coalesce(sum(bytes),0), 'unknown_sizes', count(*) - count(bytes),
      'bucket_present', EXISTS (SELECT FROM storage.buckets WHERE id = 'avatars'),
      'other_storage_objects', (SELECT count(*) FROM storage.objects WHERE bucket_id <> 'avatars')
    ) FROM files)
  END AS checks
FROM (VALUES ('accounts'), ('profiles'), ('roles'), ('revisions'), ('discussion'), ('avatar_files')) v(item)
LEFT JOIN totals ON kind = item
UNION ALL
SELECT item, (xpath('/table/row/n/text()', counts))[1]::text::bigint,
  (xpath('/table/row/checksum/text()', counts))[1]::text,
  jsonb_build_object('present', counts IS NOT NULL) ||
  CASE WHEN item = 'weekly_reads' THEN
    jsonb_build_object('reads', (xpath('/table/row/reads/text()', counts))[1]::text::bigint)
  ELSE '{}'::jsonb END
FROM optional
ORDER BY item;
