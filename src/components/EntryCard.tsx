import ReadingLevel from "@/components/ReadingLevel";
import { Link } from "react-router-dom";
import { ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2, Calculator } from "lucide-react";
import type { Entry } from "@/data/content";
import { getCategory } from "@/data/content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useReadEntries } from "@/hooks/useReadEntries";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { isTopicRequest, isStubEntry, readingTimeLabel } from "@/lib/entry-search";
import TopicArt from "./TopicArt";
import { isCalculatorEntry } from "@/lib/entry-tools";
import { cn } from "@/lib/utils";

export default function EntryCard({ entry, compact = false }: { entry: Entry; compact?: boolean }) {
  const category = getCategory(entry.category);
  const { isRead } = useReadEntries();
  const { isSaved, toggleSaved } = useSavedEntries();
  const saved = isSaved(entry.slug);
  return (
    <article className={cn("entry-card", compact && "entry-card-compact")}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-sm font-medium text-gold-deep">{category?.name ?? "כלכלה"}</span>
        <div className="flex items-center gap-1">
          {isStubEntry(entry) && <Badge variant="secondary">בקצרה</Badge>}
          <Button size="icon" variant="ghost" aria-label={`${saved ? "הסרת" : "שמירת"} ${entry.title} ${saved ? "מהרשימה" : "לקריאה"}`} aria-pressed={saved} onClick={() => toggleSaved(entry.slug)}>
            {saved ? <BookmarkCheck /> : <Bookmark />}
          </Button>
        </div>
      </div>
      <Link to={`/entry/${entry.slug}`} className="entry-card-link group flex flex-1 flex-col">
        <div className="entry-card-heading">
          <h3>{entry.title}</h3>
          {!compact && <TopicArt entry={entry} />}
        </div>
        {!compact && <p className="text-muted-foreground leading-relaxed line-clamp-3 mb-5">{entry.shortDescription}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-auto pt-3 text-sm text-muted-foreground">
          {!isTopicRequest(entry) && <ReadingLevel entry={entry} />}
          <span>{readingTimeLabel(entry)}</span>
          {isCalculatorEntry(entry.slug) && <span className="inline-flex items-center gap-1"><Calculator className="size-3.5" aria-hidden="true" />מחשבון</span>}
          {isRead(entry.slug) && <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-3.5" /> נקרא</span>}
          <ArrowLeft className="size-4 mr-auto text-primary transition-transform group-hover:-translate-x-1" aria-hidden="true" />
        </div>
      </Link>
    </article>
  );
}
