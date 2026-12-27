import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { Category } from "@/data/content";
import TopicArt from "@/components/TopicArt";
import { entryCountLabel } from "@/lib/discovery";

export default function CategoryCard({ category, count }: { category: Category; count?: number }) {
  return (
    <Link to={`/category/${category.slug}`} className="category-card browse-card">
      <TopicArt category={category} />
      <div>
        <h2>{category.name}</h2>
        <p>{category.description}</p>
        <span>{count === undefined ? "לכל הערכים" : entryCountLabel(count)} <ArrowLeft aria-hidden="true" /></span>
      </div>
    </Link>
  );
}
