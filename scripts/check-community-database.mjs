// Local integration test only. No URL, connection string, or external account.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../supabase/migrations/', import.meta.url);
const files = readdirSync(dir).filter(file => /^\d+_.+\.sql$/.test(file)).sort();
const preflight = readFileSync(new URL('../supabase/check-community.sql', import.meta.url), 'utf8');
const db = new PGlite();
const checks = [
  'core_schema', 'core_rls', 'community_policies', 'community_triggers', 'table_grants',
  'profile_permissions', 'admin_present', 'accounts_linked', 'avatar_storage',
  'weekly_table_protected', 'weekly_rpcs',
];

async function expectReport(failed = []) {
  await db.exec('BEGIN READ ONLY');
  try {
    const { rows, fields } = await db.query(preflight);
    // Only the fixed list of status flags can leave the query. No IDs or strings.
    assert.deepEqual(fields.map(field => field.name), checks);
    assert.equal(rows.length, 1);
    for (const key of checks) {
      assert.equal(typeof rows[0][key], 'boolean', key);
      assert.equal(rows[0][key], !failed.includes(key), key);
    }
  } finally {
    await db.exec('ROLLBACK');
  }
}

try {
  // Only stub the Supabase-owned services. App tables, RLS policies, triggers
  // and functions below are installed solely by the real migration chain.
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE SCHEMA storage;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean);
    CREATE TABLE storage.objects(bucket_id text, name text);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS
      $$SELECT string_to_array($1, '/')$$;
    GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO authenticated;
  `);
  await expectReport(checks);
  for (const file of files) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  await expectReport(['admin_present']);

  // Synthetic signups. The production signup trigger must keep the consent
  // version in Auth metadata and copy only the display name into public data.
  const writer = '11111111-1111-4111-8111-111111111111';
  const admin = '22222222-2222-4222-8222-222222222222';
  await db.exec(`
    INSERT INTO auth.users VALUES
      ('${writer}','writer@example.invalid','{"display_name":"כותב","community_rules_version":"community-v1"}'),
      ('${admin}','admin@example.invalid','{"display_name":"מנהלת","community_rules_version":"community-v1"}');
    INSERT INTO public.user_roles(user_id,role) VALUES ('${admin}','admin');
  `);
  const { rows: [signup] } = await db.query(`
    SELECT u.raw_user_meta_data->>'community_rules_version' = 'community-v1' AS retained,
      p.display_name = 'כותב' AS displayed,
      NOT (to_jsonb(p) ? 'community_rules_version') AND to_jsonb(p)::text NOT LIKE '%community-v1%' AS private
    FROM auth.users u JOIN public.profiles p ON p.id = u.id WHERE u.id = '${writer}'
  `);
  assert.deepEqual(signup, { retained: true, displayed: true, private: true });
  await db.exec(`
    SET ROLE anon;
    SELECT display_name,avatar_url FROM public.profiles;
  `);
  await assert.rejects(db.query('SELECT raw_user_meta_data FROM auth.users'), { code: '42501' });
  await db.exec(`
    SET ROLE authenticated;
    SET request.jwt.claim.sub = '${writer}';
    INSERT INTO public.entry_revisions(entry_slug,title,summary,content,category,author_id)
      VALUES ('demo','title','summary','body','test','${writer}');
    SET request.jwt.claim.sub = '${admin}';
    UPDATE public.entry_revisions SET status='approved' WHERE entry_slug='demo';
    RESET ROLE;
  `);
  const { rows: [approval] } = await db.query(`
    SELECT p.contributions_count=1 AND r.reviewer_id='${admin}' AS approved
    FROM public.profiles p JOIN public.entry_revisions r ON p.id=r.author_id WHERE r.entry_slug='demo'
  `);
  assert.equal(approval.approved, true);
  await expectReport();

  // Break each group of checks in the disposable database only.
  await db.exec(`
    REVOKE INSERT ON public.entry_revisions FROM authenticated;
    GRANT UPDATE(contributions_count) ON public.profiles TO authenticated;
    ALTER TABLE public.entry_revisions DISABLE TRIGGER guard_revision_review;
    DROP POLICY "Users read own roles" ON public.user_roles;
    ALTER TABLE public.entry_talk DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.entry_talk RENAME COLUMN body TO missing_body;
    DELETE FROM public.profiles WHERE id='${writer}';
    UPDATE storage.buckets SET public=false WHERE id='avatars';
    GRANT SELECT ON public.weekly_writer_reads TO anon;
    DROP FUNCTION public.my_weekly_reads();
  `);
  await expectReport(checks.filter(key => key !== 'admin_present'));
  console.log('Community preflight passed for an empty project, all ' + files.length +
    ' migrations, synthetic signups, approval, and incomplete setup.');
} finally {
  await db.close();
}
