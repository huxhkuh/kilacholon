import type { Category } from "@/data/content";
import CategoryIcon from "@/components/CategoryIcon";

// Centers of the illustrations in topics.webp, independent of their display order.
const positions: Record<string, string> = {
  beginners: "96% 2%", household: "65% 2%", microeconomics: "34% 2%", economy: "3% 2%",
  stocks: "96% 49%", banking: "65% 49%", business: "34% 49%", research: "3% 49%",
  "labor-environment": "96% 96%", pension: "65% 96%", insurance: "34% 96%", people: "3% 96%",
};

export default function TopicArt({ category }: { category: Category }) {
  const position = positions[category.slug];
  if (position) {
    return <span aria-hidden="true" className="topic-art" style={{ backgroundPosition: position }} />;
  }
  return (
    <span aria-hidden="true" className="topic-symbol">
      <CategoryIcon name={category.icon} className="size-1/2" />
    </span>
  );
}
