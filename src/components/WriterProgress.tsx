import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpenCheck, Eye, Feather, Telescope, Landmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useApprovedRevisions } from "@/hooks/usePublishedEntries";
import { weekOf } from "@/hooks/useWeeklyRead";
import { writerPath } from "@/hooks/usePublicWriters";
import { achievements, communityStats, type Writer } from "@/lib/community";

const icons = [Feather, Eye, Telescope, Landmark];

export function Badges({ writer, showProgress = false, foundersFull = false }:
  { writer?: Writer; showProgress?: boolean; foundersFull?: boolean }) {
  return <ul className="grid gap-3 sm:grid-cols-2" aria-label="הישגים">
    {achievements(writer).map(({title, description, count, total}, index) => {
      const earned = count >= total;
      if (!earned && (!showProgress || (index === 3 && foundersFull))) return null;
      const Icon = icons[index];
      return <li key={title} className={"rounded-xl px-3 py-3 flex items-center gap-3 " +
        (earned ? "bg-[#faf1e4] text-[#743e1c]" : "bg-muted/60 text-muted-foreground")}>
        <span className={"shrink-0 grid place-items-center rounded-full size-10 " +
          (earned ? "bg-white text-[#a05a2e] ring-1 ring-[#e2c197]" : "border border-border")}>
          <Icon aria-hidden="true" className="size-5"/>
        </span>
        <div>
          <strong className="font-display font-medium">{title}</strong>
          {earned ? <span className="sr-only"> הושג</span> :
            index !== 3 && <bdi dir="ltr" className="mx-2 text-sm">{Math.min(count,total)} / {total}</bdi>}
          <p className="text-sm leading-snug">{description}</p>
        </div>
      </li>;
    })}
  </ul>;
}

function Impact({writer}: {writer: Writer}) {
  const week = weekOf();
  const {data, isPending} = useQuery({
    queryKey: ["my-weekly-reads", writer.id, week],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_weekly_reads");
      if (error || !Number.isSafeInteger(data) || data < 0) throw new Error("Reads unavailable");
      return data;
    },
    staleTime: 60_000, retry: false,
  });
  const newCount = writer.changes.filter(change => weekOf(new Date(change.at)) === week).length;
  return <section className="my-4 rounded-xl bg-primary text-white p-5">
    <h3 className="font-display text-base flex items-center gap-2"><BookOpenCheck className="size-5" aria-hidden="true" />השבוע שלך במיכלכלה</h3>
    <p className="mt-2 text-lg font-semibold">{newCount === 1 ? "השבוע אושרה תרומה אחת שלך." :
      newCount ? "השבוע אושרו " + newCount + " תרומות שלך." : writer.changes.length === 1 ? "עד היום אושרה תרומה אחת שלך." : "עד היום אושרו " + writer.changes.length + " תרומות שלך."}</p>
    {isPending ? <p role="status">טוענים את נתוני הקריאה…</p> : data === undefined ?
      <p className="text-sm mt-1">נתוני הקריאה השבועיים עדיין אינם זמינים.</p> : <>
      <p className="mt-1">{data === 0 ? "השבוע טרם נספרו קריאות בערכים שתרמת להם." :
        data === 1 ? "השבוע קראו את הערכים שתרמת להם מדפדפן אחד." :
        "השבוע קראו את הערכים שתרמת להם מ־" + data.toLocaleString("he-IL") + " דפדפנים."}</p>
      <p className="text-sm text-white/80 mt-1">אומדן מיום ראשון. כל דפדפן נספר פעם בשבוע אחרי שמונה שניות קריאה.</p>
    </>}
  </section>;
}

export function MyContributions({id}: {id: string}) {
  const revisions = useApprovedRevisions();
  const stats = useMemo(() => communityStats(revisions.data ?? []), [revisions.data]);
  const writer = stats.writers.get(id);
  if (revisions.isPending) return <p role="status">טוענים הישגים…</p>;
  if (revisions.isError) return <button className="mb-6 underline" type="button" onClick={() => void revisions.refetch()}>טעינת ההישגים מחדש</button>;
  return <section className="mb-8">
    <div className="flex flex-wrap justify-between gap-3 mb-3">
      <h2 className="font-display text-xl text-primary font-semibold">ההישגים שלי</h2>
      <Link className="text-link" to={writer ? writerPath(id) : "/community"}>
        {writer ? "לכרטיס הציבורי שלי" : "למשימות כתיבה"}<ArrowLeft className="size-4" aria-hidden="true" /></Link>
    </div>
    <Badges showProgress writer={writer} foundersFull={stats.writers.size >= 100}/>
    {writer && writer.articles.size > 0 && <Impact writer={writer}/>}
    <p className="mt-3 text-sm text-muted-foreground">הישגים שהושגו מוצגים בכרטיס הציבורי. התקדמות ונתוני קריאה מוצגים רק כאן.</p>
  </section>;
}
