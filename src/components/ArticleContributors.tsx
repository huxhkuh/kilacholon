import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, PencilLine } from "lucide-react";
import { Link } from "react-router-dom";
import { useApprovedRevisions } from "@/hooks/usePublishedEntries";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { publicName } from "@/components/avatar/avatar";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import "./article-contributors.css";

type PublicProfile = Pick<Tables<"profiles">, "id" | "display_name" | "avatar_url">;
const previewCount = 3;

function ContributorNames({ slug, ids }: { slug: string; ids: string[] }) {
  const profiles = useQuery({
    queryKey: ["article-contributors", slug, ids],
    queryFn: async ({ signal }) => {
      const byId = new Map<string, PublicProfile>();
      // Keep the UUID list in each PostgREST URL short, even on heavily edited pages.
      for (let start = 0; start < ids.length; start += 40) {
        const { data, error } = await supabase.from("profiles").select("id, display_name, avatar_url")
          .in("id", ids.slice(start, start + 40)).abortSignal(signal);
        if (error) throw error;
        for (const profile of data ?? []) byId.set(profile.id, profile);
      }
      return byId;
    },
    staleTime: 60_000,
    retry: 1,
  });

  if (profiles.isPending) return <li role="status">טוענים את שמות הכותבים…</li>;
  if (!profiles.data) return <li><button type="button" disabled={profiles.isFetching}
    onClick={() => void profiles.refetch()}>טעינה חוזרת של שמות הכותבים</button></li>;

  return ids.map(id => {
    const profile = profiles.data.get(id);
    const name = publicName(profile?.display_name);
    return <li key={id}>
      <UserAvatar userId={id} avatarUrl={profile?.avatar_url} name={name} size={36} />
      <bdi>{name}</bdi>
    </li>;
  });
}

type Props = { slug: string; editLink: string; waiting: boolean };

export default function ArticleContributors({ slug, editLink, waiting }: Props) {
  const { data: revisions } = useApprovedRevisions();
  const ids = useMemo(() => [...new Set((revisions ?? [])
    .filter(row => row.entry_slug === slug && row.author_id).map(row => row.author_id))], [revisions, slug]);
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  return <div className="ci-contributors">
    {ids.length > 0 && <>
      <span>{ids.length === 1 ? "תרומה מאת" : "תרמו לערך"}</span>
      <ul id={listId} aria-label="מי תרם לערך">
        <ContributorNames slug={slug} ids={ids.slice(0, previewCount)} />
        {expanded && ids.length > previewCount && <ContributorNames slug={slug} ids={ids.slice(previewCount)} />}
      </ul>
      {ids.length > previewCount && <button type="button" aria-expanded={expanded}
        aria-controls={listId} onClick={() => setExpanded(value => !value)}>
        {expanded ? "הצגת פחות" : `ועוד ${ids.length - previewCount}`}
        <ChevronDown aria-hidden="true" />
      </button>}
    </>}
    <Link to={editLink}><PencilLine aria-hidden="true" />{waiting ? "התחילו לכתוב" : "הציעו שיפור לערך"}</Link>
  </div>;
}
