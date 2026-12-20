import type { Category } from "@/data/content";
import CategoryIcon from "@/components/CategoryIcon";
import { cn } from "@/lib/utils";

// Positions in the existing 4x3 branded illustration sheet, independent of category order.
// Keep an honest line-icon fallback for categories without a matching illustration.
const topicPositions: Record<string, string> = {
  beginners: "96% 2%", household: "65% 2%", microeconomics: "34% 2%", economy: "3% 2%",
  stocks: "96% 49%", banking: "65% 49%", business: "34% 49%", research: "3% 49%",
  "labor-environment": "96% 96%", pension: "65% 96%", insurance: "34% 96%", people: "3% 96%",
};

export default function TopicArtwork({ category, className }: { category: Category; className?: string }) {
  const position = topicPositions[category.slug];
  return position
    ? <span aria-hidden="true" className={cn("topic-art", className)} style={{ backgroundPosition: position }} />
    : <span aria-hidden="true" className={cn("topic-art-fallback", className)}><CategoryIcon name={category.icon} className="size-7" /></span>;
}
