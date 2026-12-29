// Local integration test only. No URL, connection string, or external account.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const dir = new URL('../supabase/migrations/', import.meta.url);
const files = readdirSync(dir).filter(file => /^\d+_.+\.sql$/.test(file)).sort();
const preflight = readFileSync(new URL('../supabase/check-community.sql', import.meta.url), 'utf8');
const generator = fileURLToPath(new URL('./prepare-community.mjs', import.meta.url));
const checks = [
  'core_schema', 'core_rls', 'community_policies', 'community_triggers', 'table_grants',
  'policy_access', 'profile_permissions', 'admin_present', 'accounts_linked', 'avatar_storage',
  'weekly_table_protected', 'weekly_rpcs',
];

function checkFlags({ rows, fields }, failed) {
  // Only these flags may leave the query. No identifiers or strings.
  assert.deepEqual(fields.map(field => field.name), checks);
  assert.equal(rows.length, 1);
  for (const key of checks) {
    assert.equal(typeof rows[0][key], 'boolean', key);
    assert.equal(rows[0][key], !failed.includes(key), key);
  }
}

async function expectReport(db, failed = []) {
  await db.exec('BEGIN READ ONLY');
  try { checkFlags(await db.query(preflight), failed); }
  finally { await db.exec('ROLLBACK'); }
}

async function install(db, generated) {
  // Stub only the Supabase-owned services. The restricted fixture gives no
  // implicit access to application objects, even for newly created functions.
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE SCHEMA storage;
    GRANT USAGE ON SCHEMA auth,storage TO anon,authenticated;
    ${generated ? `
      REVOKE ALL ON SCHEMA public FROM PUBLIC, anon, authenticated;
      ALTER DEFAULT PRIVILEGES REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
      ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
    ` : `
      GRANT USAGE ON SCHEMA public TO anon,authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO authenticated;
    `}
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
    CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean);
    CREATE TABLE storage.objects(bucket_id text, name text);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS
      $$SELECT string_to_array($1, '/')$$;
    GRANT EXECUTE ON FUNCTION storage.foldername(text) TO authenticated;
  `);
  await expectReport(db, checks);
  if (!generated) {
    for (const file of files) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  } else {
    const sql = execFileSync(process.execPath, [generator], { encoding: 'utf8' });
    // An unrelated project must be left intact even when it has no wiki tables.
    await db.exec("CREATE TABLE public.unrelated(id int); INSERT INTO public.unrelated VALUES (42)");
    await assert.rejects(db.exec(sql), { code: 'P0001', message: /empty dedicated project/i });
    await db.exec('ROLLBACK');
    assert.deepEqual((await db.query('SELECT id FROM public.unrelated')).rows, [{id: 42}]);
    await db.exec('DROP TABLE public.unrelated');
    // A function name alone does not establish a fresh Supabase environment.
    await db.exec(`
      CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger
        LANGUAGE plpgsql AS $$ BEGIN RETURN; END $$;
    `);
    await assert.rejects(db.exec(sql), { code: 'P0001', message: /empty dedicated project/i });
    await db.exec('ROLLBACK');
    await db.exec(`CREATE EVENT TRIGGER rls_auto_enable ON ddl_command_end
      WHEN TAG IN ('CREATE TABLE') EXECUTE FUNCTION public.rls_auto_enable()`);
    // A late failure must roll back DDL as well as the storage bucket.
    await assert.rejects(db.exec(sql.replace(/COMMIT;\s*$/, 'SELECT 1/0; COMMIT;')), {code: '22012'});
    await db.exec('ROLLBACK');
    await expectReport(db, checks);
    const result = await db.exec(sql);
    checkFlags(result.at(-2), ['admin_present']); // Embedded report before COMMIT.
    assert.equal((await db.query(`SELECT evtenabled='O' AS enabled
      FROM pg_event_trigger WHERE evtname='rls_auto_enable'`)).rows[0].enabled, true);
    await assert.rejects(db.exec(sql), { code: 'P0001', message: /empty dedicated project/i });
    await db.exec('ROLLBACK');
  }
  await expectReport(db, ['admin_present']);
}

async function exercise(db, generated) {
  const writer = '11111111-1111-4111-8111-111111111111';
  const admin = '22222222-2222-4222-8222-222222222222';
  const one = async sql => (await db.query(sql)).rows[0];
  const denied = sql => assert.rejects(db.query(sql), { code: '42501' });
  await db.exec(`
    INSERT INTO auth.users VALUES
      ('${writer}','writer@example.invalid','{"display_name":"כותב","community_rules_version":"community-v1"}'),
      ('${admin}','admin@example.invalid','{"display_name":"מנהלת","community_rules_version":"community-v1"}');
    INSERT INTO public.user_roles(user_id,role) VALUES ('${admin}','admin');
  `);
  assert.deepEqual(await one(`
    SELECT u.raw_user_meta_data->>'community_rules_version' = 'community-v1' AS retained,
      p.display_name = 'כותב' AS displayed,
      NOT (to_jsonb(p) ? 'community_rules_version') AND to_jsonb(p)::text NOT LIKE '%community-v1%' AS private
    FROM auth.users u JOIN public.profiles p ON p.id = u.id WHERE u.id = '${writer}'
  `), { retained: true, displayed: true, private: true });
  await db.exec('SET ROLE anon; SELECT display_name,avatar_url FROM public.profiles');
  await denied('SELECT raw_user_meta_data FROM auth.users');
  if (generated) {
    await denied('SELECT role FROM public.user_roles');
    await denied(`SELECT public.has_role('${admin}','admin')`);
    assert.equal((await one(`SELECT public.is_editor_or_admin('${admin}') AS visible`)).visible, false);
  }
  await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub = '${writer}'`);
  assert.equal((await one('SELECT bool_and(user_id=auth.uid()) AS own FROM public.user_roles')).own, true);
  if (generated) {
    assert.deepEqual(await one(`
      SELECT public.has_role(auth.uid(),'viewer') AS own, public.has_role('${admin}','admin') AS other,
        public.is_editor_or_admin('${admin}') AS privileged
    `), { own: true, other: false, privileged: false });
  }
  await denied('UPDATE public.profiles SET contributions_count = 99');
  await denied(`INSERT INTO public.user_roles(user_id,role) VALUES ('${writer}','admin')`);
  await db.exec(`
    UPDATE public.profiles SET avatar_url='test' WHERE id=auth.uid();
    INSERT INTO public.entry_revisions(entry_slug,title,summary,content,category,author_id)
      VALUES ('demo','title','summary','body','test','${writer}');
    INSERT INTO public.entry_talk(entry_slug,author_id,body) VALUES ('demo',auth.uid(),'comment');
    DELETE FROM public.entry_talk WHERE author_id=auth.uid();
    SET ROLE anon;
    SET request.jwt.claim.sub = '';
  `);
  assert.equal((await one('SELECT EXISTS(SELECT FROM public.entry_revisions) AS visible')).visible, false);
  await db.exec(`
    SET ROLE authenticated;
    SET request.jwt.claim.sub = '${admin}';
    UPDATE public.entry_revisions SET status='approved' WHERE entry_slug='demo';
    SET ROLE anon;
    SET request.jwt.claim.sub = '';
  `);
  assert.deepEqual(await one(`
    SELECT p.contributions_count=1 AND r.reviewer_id='${admin}' AS approved, p.avatar_url='test' AS saved
    FROM public.profiles p JOIN public.entry_revisions r ON p.id=r.author_id WHERE r.entry_slug='demo'
  `), { approved: true, saved: true });
  await db.exec('RESET ROLE');
  await expectReport(db);
}

async function detectMisconfiguration(db) {
  await db.exec('REVOKE EXECUTE ON FUNCTION public.is_editor_or_admin(uuid) FROM PUBLIC, anon');
  await expectReport(db, ['policy_access']);
  await db.exec(`
    REVOKE INSERT ON public.entry_revisions FROM authenticated;
    GRANT UPDATE(contributions_count) ON public.profiles TO authenticated;
    ALTER TABLE public.entry_revisions DISABLE TRIGGER guard_revision_review;
    DROP POLICY "Users read own roles" ON public.user_roles;
    ALTER TABLE public.entry_talk DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.entry_talk RENAME COLUMN body TO missing_body;
    DELETE FROM public.profiles WHERE display_name='כותב';
    UPDATE storage.buckets SET public=false WHERE id='avatars';
    GRANT SELECT ON public.weekly_writer_reads TO anon;
    DROP FUNCTION public.my_weekly_reads();
  `);
  await expectReport(db, checks.filter(key => key !== 'admin_present'));
}

for (const generated of [false, true]) {
  const db = new PGlite();
  try {
    await install(db, generated);
    await exercise(db, generated);
    await detectMisconfiguration(db);
    console.log(generated ? 'Empty-project generator passed with restricted defaults and reinstall guard.'
      : 'Community preflight passed for ' + files.length + ' original migrations with default grants.');
  } finally { await db.close(); }
}
