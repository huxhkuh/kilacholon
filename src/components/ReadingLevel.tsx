import type { Entry } from "@/data/content";
import { readingLevel } from "@/lib/reading-level";

export default function ReadingLevel({ entry }: { entry: Pick<Entry, "slug" | "level"> }) {
  const { label, rank } = readingLevel(entry);
  return (
    <b className="reading-level" role="img" aria-label={`רמת קריאה ${label}, ${rank} מתוך 4`}>
      <span aria-hidden="true">
        {[1, 2, 3, 4].map(n => <i key={n} className={n > rank ? "dim" : undefined} />)}
      </span>
      {label}
    </b>
  );
}
