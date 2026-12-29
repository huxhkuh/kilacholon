import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type PublicProfile = Pick<Tables<"profiles">, "id" | "display_name" | "avatar_url" | "contributions_count">;
export const writerPath = (id: string) => "/community?writer=" + encodeURIComponent(id);

// Callers supply only authors of published revisions, never an arbitrary search parameter.
export function usePublicWriters(ids: string[], scope: "article-contributors" | "community-profiles" | "writer-profile", slug = "") {
  return useQuery({
    queryKey: [scope, slug, ids],
    enabled: ids.length > 0,
    queryFn: async ({ signal }) => {
      const byId = new Map<string, PublicProfile>();
      for (let start = 0; start < ids.length; start += 40) {
        const { data, error } = await supabase.from("profiles").select("id, display_name, avatar_url, contributions_count")
          .in("id", ids.slice(start, start + 40)).abortSignal(signal);
        if (error) throw error;
        for (const profile of data ?? []) byId.set(profile.id, profile);
      }
      return byId;
    },
    staleTime: 60_000,
    retry: 1,
  });
}
