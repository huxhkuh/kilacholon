import { useQuery, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAccountAvatar(userId: string) {
  return useQuery({
    queryKey: ["account-avatar", userId],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from("profiles").select("avatar_url, display_name, contributions_count")
        .eq("id", userId).abortSignal(signal).single();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export async function updateAvatar(client: QueryClient, id: string, avatar: string) {
  const { data, error } = await supabase.from("profiles").update({ avatar_url: avatar })
    .eq("id", id).select("avatar_url, display_name, contributions_count").single();
  if (error || data?.avatar_url !== avatar) throw new Error("Avatar was not saved");
  const key = ["account-avatar", id];
  await client.cancelQueries({ queryKey: key });
  client.setQueryData(key, data);
  for (const key of ["article-contributors", "community-profiles", "writer-profile"]) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}
