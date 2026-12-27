import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import Layout from "@/components/Layout";
import CategoryCard from "@/components/CategoryCard";
import { categories } from "@/data/content";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { isTopicRequest } from "@/lib/entry-search";
import { entryCountLabel } from "@/lib/discovery";
import { useBrowseReturn } from "./useBrowseParams";
import "./browse.css";

export default function Categories() {
  const rememberLink = useBrowseReturn();
  const { entries } = usePublishedEntries();
  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const entry of entries) {
      if (!isTopicRequest(entry)) result.set(entry.category, (result.get(entry.category) ?? 0) + 1);
    }
    return result;
  }, [entries]);
  const topics = categories.filter(category => counts.has(category.slug));
  const total = topics.reduce((sum, topic) => sum + counts.get(topic.slug)!, 0);
  return (
    <Layout><div onClickCapture={rememberLink} className="container browse">
      <nav className="browse-crumbs" aria-label="מיקום באתר">
        <Link to="/">ראשי</Link><ChevronLeft aria-hidden="true" /><span aria-current="page">תחומי ידע</span>
      </nav>
      <header className="browse-title">
        <div>
          <h1>תחומי ידע<span className="brand-dot" aria-hidden="true">.</span></h1>
          <p>{entryCountLabel(total)} ב־{topics.length} תחומים. בחרו מאיפה להתחיל.</p>
        </div>
        <Link to="/dictionary" className="text-link">למילון לפי א׳–ב׳ <ArrowLeft aria-hidden="true" /></Link>
      </header>
      <div className="browse-topics">
        {topics.map(category => <CategoryCard key={category.slug} category={category} count={counts.get(category.slug)} />)}
      </div>
    </div></Layout>
  );
}
