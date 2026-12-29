// Offline SQL generator. No connection, credentials or project URL required.
// Run on a new, dedicated Supabase project only, never to upgrade an existing one.
import { readdirSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../supabase/' + path, import.meta.url), 'utf8').trim();
const files = readdirSync(new URL('../supabase/migrations/', import.meta.url))
  .filter(name => /^\d+_[\w-]+\.sql$/.test(name)).sort();
if (!files.length) throw Error('Missing SQL migrations');
const setup = files.map(name => '-- ' + name + '\n' + read('migrations/' + name)).join('\n\n');

process.stdout.write(`-- Michlchala. Empty project only. Review the destination before running.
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

${setup}

${read('community-access.sql')}

${read('check-community.sql')}
COMMIT;
`);
