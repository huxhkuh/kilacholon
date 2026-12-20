import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { Category } from "@/data/content";
import TopicArtwork from "@/components/TopicArtwork";

export default function CategoryCard({ category, count }: { category: Category; count?: number }) {
  return (
    <Link to={`/category/${category.slug}`} className="category-card group">
      <div className="flex items-center justify-between gap-3">
        <TopicArtwork category={category} className="category-art-compact" />
        {count !== undefined && <span className="text-sm text-muted-foreground">{count === 0 ? "בקרוב" : count === 1 ? "ערך אחד" : `${count} ערכים`}</span>}
      </div>
      <h2 className="font-display text-2xl font-bold mt-5 mb-1">{category.name}</h2>
      <p className="text-muted-foreground leading-relaxed">{category.description}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">{count === 0 ? "על התחום" : "לכל הערכים"} <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" /></span>
    </Link>
  );
}
