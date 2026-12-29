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
