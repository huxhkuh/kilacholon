import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { ArrowLeft, Search, Shuffle } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import EntryCard from "@/components/EntryCard";
import { categories, featuredEntries, recentEntries } from "@/data/content";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { isStubEntry, isTopicRequest } from "@/lib/entry-search";
import { entryCountLabel } from "@/lib/discovery";
import { brandDescription, tagline } from "@/lib/brand";
import TopicArt from "@/components/TopicArt";

export default function Index() {
  const { entries: published } = usePublishedEntries();
  const entries = useMemo(() => published.filter(entry => !isTopicRequest(entry)), [published]);
  const topicCount = published.length - entries.length;
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const complete = useMemo(() => entries.filter(entry => !isStubEntry(entry)), [entries]);
  const spotlight = complete.find(entry => entry.slug === "ribit-deribit") ?? complete.find(entry => entry.title.includes("דריבית")) ?? complete[0];
  const featured = featuredEntries(complete).slice(0, 6);
  const recent = recentEntries(complete.filter(entry => !featured.some(item => item.slug === entry.slug))).slice(0, 3);
  const stubCount = entries.length - complete.length;
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    entries.forEach(entry => counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1));
    return counts;
  }, [entries]);

  const homepageCategoryOrder = ["beginners", "household", "microeconomics", "economy", "stocks", "banking", "business", "research", "labor-environment", "pension", "insurance", "people"];
  const homepageCategories = homepageCategoryOrder
    .map(slug => categories.find(category => category.slug === slug))
    .filter((category): category is typeof categories[number] => !!category && !!categoryCounts.get(category.slug));

  return (
    <Layout>
      <section className="home-hero">
        <div className="container">
          <div className="hero-copy">
            <h1 className="hero-title">מיכלכלה<span className="brand-dot">.</span></h1>
            <p className="hero-lead">{tagline}.</p>
            <p className="hero-description">{brandDescription}</p>
            <form role="search" className="hero-search" onSubmit={event => { event.preventDefault(); navigate(`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`); }}>
              <Search className="size-5 shrink-0" aria-hidden="true" />
              <label htmlFor="home-search" className="sr-only">חיפוש במיכלכלה</label>
              <input id="home-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="מה תרצו להבין היום?" />
              <Button type="submit">חיפוש</Button>
            </form>
            <div className="hero-suggestions" aria-label="מושגים להתחלה">
              {["אינפלציה", "ריבית דריבית", "קרן סל"].map(term => <Link key={term} to={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)}
            </div>
          </div>
        </div>
      </section>

      <section className="container section-space">
        <div className="section-heading"><div><h2>מאיפה מתחילים?</h2><p>{entryCountLabel(entries.length)} ב־{categoryCounts.size} תחומי ידע</p></div><Link to="/categories" className="text-link">כל תחומי הידע <ArrowLeft className="size-4" /></Link></div>
        <div className="category-index">
          {homepageCategories.map(category => <Link key={category.slug} to={`/category/${category.slug}`} className="category-index-item">
            <TopicArt category={category} />
            <div><h3>{category.name}</h3><span>{entryCountLabel(categoryCounts.get(category.slug) ?? 0)}</span></div>
          </Link>)}
        </div>
      </section>

      {spotlight && <aside className="container pb-10">
        <div className="spotlight">
          <div>
            <p className="spotlight-label">ערך להתחיל איתו</p>
            <h2 className="text-2xl font-bold">{spotlight.title}</h2>
            <p className="text-lg mt-2">{spotlight.shortDescription}</p>
          </div>
          <Link to={`/entry/${spotlight.slug}`} className="text-link shrink-0">לקריאת הערך <ArrowLeft className="size-4" /></Link>
        </div>
      </aside>}

      <section className="feature-band section-space">
        <div className="container">
          <div className="section-heading"><div><h2>מושגים שכדאי להכיר</h2><p>נקודות פתיחה טובות להבנת התמונה הרחבה.</p></div><Link to="/dictionary" className="text-link">למילון המושגים <ArrowLeft className="size-4" /></Link></div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{featured.map(entry => <EntryCard key={entry.slug} entry={entry} />)}</div>
        </div>
      </section>

      <section className="container section-space">
        <div className="section-heading"><div><h2>עוד משהו לגלות</h2><p>ערכים נוספים שפותחים כיווני מחשבה חדשים.</p></div>
          <Button variant="outline" disabled={!complete.length} onClick={() => { const entry = complete[Math.floor(Math.random() * complete.length)]; if (entry) navigate(`/entry/${entry.slug}`); }}><Shuffle />ערך בהפתעה</Button>
        </div>
        <div className="grid gap-4 md:grid-cols-3">{recent.map(entry => <EntryCard key={entry.slug} entry={entry} />)}</div>
      </section>

      <section className="container pb-16">
        <div className="contribute-panel">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold">כותבים יחד</h2>
            <p className="mt-3 max-w-2xl text-lg leading-relaxed">חסר הסבר טוב? יש לכם דוגמה מהחיים? כתבו ערך חדש או הציעו שיפור. כל הצעה עוברת בדיקה לפני הפרסום.</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/writing-guide" className="text-link">מדריך לכותבים <ArrowLeft className="size-4" aria-hidden="true" /></Link>
              <Link to="/edit?draft=1&topic=1" className="text-link">הצעת נושא לכתיבה <ArrowLeft className="size-4" aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="flex flex-col gap-3 shrink-0">
            <Button asChild size="lg"><Link to="/edit?draft=1">כתיבת ערך חדש <ArrowLeft aria-hidden="true" /></Link></Button>
            {stubCount > 0 && <Link to="/search?type=stub" className="text-link justify-center">{entryCountLabel(stubCount)} {stubCount === 1 ? "שמחכה" : "שמחכים"} להרחבה</Link>}
            {topicCount > 0 && <Link to="/search?type=topics" className="text-link justify-center">{topicCount === 1 ? "נושא אחד שממתין" : `${topicCount} נושאים שממתינים`} לכתיבה</Link>}
          </div>
        </div>
      </section>
    </Layout>
  );
}
