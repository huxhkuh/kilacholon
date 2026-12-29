import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
const writer='11111111-1111-1111-1111-111111111111', editor='22222222-2222-2222-2222-222222222222';
await db.exec(`
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
CREATE FUNCTION public.is_editor_or_admin(user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT user_id = '${editor}'::uuid$$;
CREATE TABLE public.entry_revisions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), entry_slug text NOT NULL, title text NOT NULL, author_id uuid NOT NULL, status text DEFAULT 'pending', created_at timestamptz DEFAULT now(), reviewer_id uuid, reviewed_at timestamptz, reviewer_notes text);
CREATE TABLE public.entry_talk(id uuid,entry_slug text,created_at timestamptz);
ALTER TABLE public.entry_revisions ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public,auth TO authenticated;
GRANT ALL ON public.entry_revisions TO authenticated;
CREATE POLICY "Approved revisions are public" ON public.entry_revisions FOR SELECT USING(status='approved' OR auth.uid()=author_id OR public.is_editor_or_admin(auth.uid()));
CREATE POLICY "Authenticated can submit pending revisions" ON public.entry_revisions FOR INSERT WITH CHECK(auth.uid()=author_id AND status='pending');
CREATE POLICY "Authors edit own pending" ON public.entry_revisions FOR UPDATE USING(auth.uid()=author_id AND status='pending');
CREATE POLICY "Editors manage all revisions" ON public.entry_revisions FOR UPDATE USING(public.is_editor_or_admin(auth.uid()));
`);
const migration=fs.readFileSync(new URL('../supabase/migrations/20260916090000_revision_review_guard.sql', import.meta.url),'utf8');
await db.exec(migration); await db.exec(migration);
await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub='${writer}';`);
await assert.rejects(db.exec(`INSERT INTO entry_revisions(entry_slug,title,author_id,status) VALUES('test','bad','${writer}','approved')`));
await assert.rejects(db.exec(`INSERT INTO entry_revisions(entry_slug,title,author_id,reviewer_notes) VALUES('test','bad','${writer}','pretend review')`));
const {rows:[pending]}=await db.query(`INSERT INTO entry_revisions(entry_slug,title,author_id) VALUES('test','draft','${writer}') RETURNING id`);
await assert.rejects(db.exec(`UPDATE entry_revisions SET status='approved' WHERE id='${pending.id}'`));
await db.exec(`UPDATE entry_revisions SET title='revised draft' WHERE id='${pending.id}'`);
await db.exec(`SET request.jwt.claim.sub='${editor}'; UPDATE entry_revisions SET status='approved',reviewer_id='${writer}',reviewed_at='2000-01-01' WHERE id='${pending.id}';`);
const {rows:[reviewed]}=await db.query(`SELECT * FROM entry_revisions WHERE id='${pending.id}'`);
assert.equal(reviewed.reviewer_id,editor); assert(new Date(reviewed.reviewed_at).getFullYear()>2000);
await assert.rejects(db.exec(`UPDATE entry_revisions SET author_id='${editor}' WHERE id='${pending.id}'`));
await db.exec(`SET request.jwt.claim.sub='${writer}'; UPDATE entry_revisions SET title='unauthorized change' WHERE id='${pending.id}'`);
const {rows:[stable]}=await db.query(`SELECT title FROM entry_revisions WHERE id='${pending.id}'`);assert.equal(stable.title,'revised draft');
console.log(JSON.stringify({passed:['Migration applies after existing policy and is repeatable','Writer cannot self-publish or forge reviewer notes','Writer can edit own pending revision','Editor review receives server attribution','Authorship is immutable','Writer cannot alter approved content'],scope:'Local PostgreSQL WASM fixture; not production Supabase'}));
// Exercise the weekly counters in the same ephemeral database, retaining the
// approved revision from the review tests above.
const weeklyMigration = fs.readFileSync(new URL('../supabase/migrations/20261229090000_weekly_reads.sql', import.meta.url), 'utf8');
const pendingAuthor = '33333333-3333-3333-3333-333333333333';
const rejectedAuthor = '44444444-4444-4444-4444-444444444444';
const group = Array.from({length: 20}, (_, i) => '55555555-5555-5555-5555-' + String(i + 1).padStart(12, '0'));
const ids = values => `ARRAY[${values.map(id => `'${id}'`).join(',')}]::uuid[]`;
const scalar = async expression => (await db.query(`SELECT ${expression} AS result`)).rows[0].result;
await db.exec(`
  RESET ROLE;
  SET request.jwt.claim.sub = '';
  SET TIME ZONE 'Pacific/Honolulu';
  CREATE ROLE anon;
  CREATE ROLE unrelated;
  GRANT USAGE ON SCHEMA public TO anon, unrelated;
  CREATE TABLE auth.users(id uuid PRIMARY KEY);
  INSERT INTO auth.users SELECT unnest(${ids([writer, editor, pendingAuthor, rejectedAuthor, ...group])});
  INSERT INTO public.entry_revisions(entry_slug, title, author_id, status) VALUES
    ('repeat', 'another approved revision', '${writer}', 'approved'),
    ('other', 'approved', '${editor}', 'approved'),
    ('pending', 'pending', '${pendingAuthor}', 'pending'),
    ('rejected', 'rejected', '${rejectedAuthor}', 'rejected');
  INSERT INTO public.entry_revisions(entry_slug, title, author_id, status)
    SELECT 'group', 'approved', unnest(${ids(group)}), 'approved';
`);
await db.exec(weeklyMigration);

// Independent week calculation via ISO Monday, shifted to the preceding Sunday.
const sunday = "(date_trunc('week', (statement_timestamp() AT TIME ZONE 'Asia/Jerusalem') + interval '1 day')::date - 1)";
const record = (list, week = sunday) => scalar(`public.record_weekly_reads(${list}, ${week})`);
const ownCount = () => scalar('public.my_weekly_reads()');
const login = async id => db.exec(`RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub = '${id}';`);
const asGuest = async () => db.exec("RESET ROLE; SET ROLE anon; SET request.jwt.claim.sub = '';");

assert.equal(await scalar("(SELECT relrowsecurity FROM pg_class WHERE oid = 'public.weekly_writer_reads'::regclass)"), true);
for (const role of ['anon', 'authenticated', 'unrelated']) {
  assert.equal(await scalar(`has_table_privilege('${role}', 'public.weekly_writer_reads', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')`), false);
  assert.equal(await scalar(`has_function_privilege('${role}', 'public.record_weekly_reads(uuid[],date)', 'EXECUTE')`), role !== 'unrelated');
  assert.equal(await scalar(`has_function_privilege('${role}', 'public.my_weekly_reads()', 'EXECUTE')`), role === 'authenticated');
}
await asGuest();
await assert.rejects(ownCount(), {code: '42501'});
await assert.rejects(db.exec('SELECT * FROM public.weekly_writer_reads'), {code: '42501'});
for (const invalid of ['NULL::uuid[]', ids([]), 'ARRAY[NULL]::uuid[]', `ARRAY[${ids([writer])}]`, ids([...group, writer])]) {
  assert.equal(await record(invalid), false);
}
for (const week of ['NULL::date', sunday + ' - 7', sunday + ' + 7', sunday + ' + 1']) {
  assert.equal(await record(ids([writer]), week), false);
}
assert.equal(await record(ids([pendingAuthor, rejectedAuthor])), false);
assert.equal(await record(ids([writer, writer, editor, pendingAuthor, rejectedAuthor])), true);
assert.equal(await record(ids(group)), true);
await db.exec('RESET ROLE');
assert.equal(await scalar('(SELECT count(*)::integer FROM public.weekly_writer_reads WHERE reads = 1)'), 22);
assert.equal(await scalar('(SELECT count(*)::integer FROM public.weekly_writer_reads)'), 22);
await db.exec(weeklyMigration); // Re-applying a migration must preserve current totals.

await login(writer);
await assert.rejects(db.exec('UPDATE public.weekly_writer_reads SET reads = 99'), {code: '42501'});
await assert.rejects(db.exec('SELECT * FROM public.weekly_writer_reads'), {code: '42501'});
assert.equal(await ownCount(), 1);
assert.equal(await record(ids([writer])), false);
assert.equal(await record(ids([writer, editor, editor])), true);
assert.equal(await ownCount(), 1);
await login(editor);
assert.equal(await ownCount(), 2);
await login(pendingAuthor);
assert.equal(await ownCount(), 0);

// Simulate rollover with a single old aggregate, without changing the server clock.
await db.exec(`RESET ROLE; UPDATE public.weekly_writer_reads SET week_start = ${sunday} - 7, reads = 73 WHERE writer_id = '${writer}';`);
await login(writer);
assert.equal(await ownCount(), 0);
await asGuest();
assert.equal(await record(ids([writer])), true);
await login(writer);
assert.equal(await ownCount(), 1);
await db.exec('RESET ROLE');
assert.equal(await scalar(`(SELECT count(*)::integer FROM public.weekly_writer_reads WHERE writer_id = '${writer}')`), 1);
console.log(JSON.stringify({passed: [
  'Weekly reads migration is repeatable with live counters',
  'No direct client table grants and no public RPC grants',
  'Only approved writers counted once per request, with 1–20 input IDs',
  'Readers cannot credit themselves or read another account’s counter',
  'Sunday in Jerusalem governs expiry and rollover regardless of session time zone',
], scope: 'Local PostgreSQL WASM fixture'}));
await db.close();
