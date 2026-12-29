import { writerPath } from "@/hooks/usePublicWriters";
import { Link } from "react-router-dom";
import { useEffect, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { publicName } from '@/components/avatar/avatar';
import { UserAvatar } from '@/components/avatar/UserAvatar';
import { toast } from 'sonner';
import WikiText from './WikiText';
import { isRequestText, readerSummary, TOPIC_SUMMARY } from '@/lib/entry-search';
import { usePublishedEntries } from '@/hooks/usePublishedEntries';

type Revision = Tables<'entry_revisions'> & { profiles?: { display_name: string; contributions_count: number; avatar_url: string | null } };
const statuses = { approved: 'מאושר', pending: 'ממתין', rejected: 'נדחה' };
export default function HistorySection({ slug }: { slug: string }) {
  const { user, isEditor } = useAuth();
  const { entries } = usePublishedEntries();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [restoring, setRestoring] = useState<string | null>(null);
  const userId = user?.id;
  const scope = `${slug}:${userId ?? 'anonymous'}:${isEditor ? 'editor' : 'reader'}`;
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(false);
    setRevisions([]);
    Promise.resolve(supabase.from('entry_revisions').select('*').eq('entry_slug', slug)
      .order('created_at', { ascending: false }).limit(100))
      .then(async ({ data, error: failure }) => {
        const ids = [...new Set((data ?? []).map(row => row.author_id))];
        const profiles = ids.length ? await supabase.from('profiles').select('id, display_name, avatar_url, contributions_count').in('id', ids) : { data: [] };
        const byId = new Map((profiles.data ?? []).map(profile => [profile.id, profile]));
        if (!active) return;
        setError(!!failure);
        setRevisions((data ?? []).map(row => ({ ...row, profiles: byId.get(row.author_id) })));
        setLoadedScope(scope);
        setLoading(false);
      }).catch(() => {
        if (!active) return;
        setError(true); setLoadedScope(scope); setLoading(false);
      });
    return () => { active = false; };
  }, [slug, reload, scope]);
  async function restore(revision: Revision) {
    if (!user || !isEditor) return;
    setRestoring(revision.id);
    const { error: failure } = await supabase.from('entry_revisions').insert({
      entry_slug: slug, title: revision.title, summary: revision.summary, content: revision.content,
      category: revision.category, tags: revision.tags, author_id: user.id, status: 'pending',
      change_summary: `בקשת שחזור לגרסה מ־${new Date(revision.created_at).toLocaleString('he-IL')}`,
    });
    setRestoring(null);
    if (failure) { toast.error('בקשת השחזור לא נשמרה'); return; }
    toast.success('גרסת השחזור נשלחה לתור האישור. הערך שפורסם נשאר כפי שהיה.');
    setReload(value => value + 1);
  }
  if (loading || loadedScope !== scope) return <p role="status" className="py-8 text-muted-foreground">טוען עדכונים…</p>;
  if (error) return <div className="py-8"><p>לא הצלחנו לטעון את העדכונים.</p><Button variant="outline" className="mt-3" onClick={() => setReload(value => value + 1)}>ניסיון נוסף</Button></div>;
  if (!revisions.length) return <div className="text-center text-sm text-muted-foreground py-10"><History className="h-8 w-8 mx-auto mb-2" />עדיין לא פורסמו שינויים של הקהילה.</div>;
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">כאן אפשר לפתוח כל עדכון ולקרוא את הנוסח שנשמר. מוצגות עד 100 גרסאות לפי ההרשאות שלך.</p>
    {revisions.map(revision => <details key={revision.id} className="rounded-md border border-border bg-card p-4">
      <summary className="cursor-pointer leading-relaxed">
        <span className="font-semibold">{(revision.change_summary || revision.title).replace(/קצרמרים/g, "ערכים קצרים").replace(/קצרמר/g, "ערך קצר")}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground mt-2">
          <span className="flex items-center gap-2 min-w-0">
            {revision.status === "approved" && revision.profiles ? <Link to={writerPath(revision.author_id)} aria-label={"לכרטיס של " + publicName(revision.profiles?.display_name)}>
                  <UserAvatar userId={revision.author_id} avatarUrl={revision.profiles?.avatar_url} contributions={revision.profiles?.contributions_count} name={publicName(revision.profiles?.display_name)} size={30} />
                </Link> : <UserAvatar userId={revision.author_id} avatarUrl={revision.profiles?.avatar_url} contributions={revision.profiles?.contributions_count} name={publicName(revision.profiles?.display_name)} size={30} />}
            <bdi className="[overflow-wrap:anywhere]">{publicName(revision.profiles?.display_name)}</bdi>
          </span>
          <span>{new Date(revision.created_at).toLocaleString('he-IL')} · {statuses[revision.status]}</span>
        </span>
      </summary>
      <div className="mt-4 pt-4 border-t border-border">
        {isRequestText(revision.summary, revision.content) ? <p>{TOPIC_SUMMARY}</p> : <>
          <p className="text-sm text-muted-foreground mb-4">{readerSummary(revision.summary)}</p>
          <WikiText text={revision.content} knownEntries={entries} />
        </>}
        {revision.reviewer_notes && <p className="mt-4 rounded bg-secondary p-3 text-sm"><strong>הערת העורך: </strong>{revision.reviewer_notes}</p>}
        {isEditor && <Button className="mt-4" size="sm" variant="outline" disabled={restoring !== null} onClick={() => restore(revision)}><RotateCcw className="h-4 w-4" />הגשת גרסה זו לשחזור</Button>}
      </div>
    </details>)}
  </div>;
}
