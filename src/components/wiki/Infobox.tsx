import { Link } from "react-router-dom";
import type { Entry } from "@/data/content";
import { topicTags } from "@/lib/entry-search";

/** Only topic links belong here. The article header owns the reading metadata. */
export default function Infobox({ entry }: { entry: Entry }) {
  const tags = topicTags(entry.tags).filter(tag => tag !== entry.title);
  if (!tags.length) return null;
  return (
    <nav aria-label="נושאים נוספים" className="entry-topics">
      {tags.map(tag => (
        <Link key={tag} to={`/search?q=${encodeURIComponent(tag)}`}>{tag}</Link>
      ))}
    </nav>
  );
}
