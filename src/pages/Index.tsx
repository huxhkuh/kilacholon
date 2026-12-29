import Wordmark from "@/components/Wordmark";
import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { ArrowLeft, LayoutGrid, Shuffle } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import EntryCard from "@/components/EntryCard";
import { categories, featuredEntries, recentEntries } from "@/data/content";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { isStubEntry, isTopicRequest } from "@/lib/entry-search";
import { entryCountLabel } from "@/lib/discovery";
import { brandDescription, tagline } from "@/lib/brand";
import HomeSearch from "@/components/HomeSearch";
import LearningPaths from "@/components/LearningPaths";
import DailyQuestion from "@/components/DailyQuestion";
import TopicArt from "@/components/TopicArt";

export default function Index() {
  const { entries: published } = usePublishedEntries();
  const entries = useMemo(() => published.filter(entry => !isTopicRequest(entry)), [published]);
  const topicCount = published.length - entries.length;
  const [showRecent, setShowRecent] = useState(false);
  const navigate = useNavigate();
  const complete = useMemo(() => entries.filter(entry => !isStubEntry(entry)), [entries]);
  const featured = featuredEntries(complete).slice(0, 3);
  const recent = recentEntries(complete.filter(entry => !featured.includes(entry))).slice(0, 3);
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
            <h1 className="hero-title"><Wordmark /></h1>
            <p className="hero-lead">{tagline}.</p>
            <p className="hero-description">{brandDescription}</p>
            <HomeSearch entries={entries} />
            <div className="hero-suggestions" aria-label="מושגים להתחלה">
              <Link to="/entry/inflatzia">אינפלציה</Link>
              <Link to="/entry/ribit-deribit">ריבית דריבית</Link>
              <Link to="/entry/keren-sal">קרן סל</Link>
              <Link to="/dictionary?view=gallery" className="hero-gallery"><LayoutGrid size={16} aria-hidden="true" />המילון המאויר</Link>
            </div>
          </div>
        </div>
      </section>

      <LearningPaths entries={entries} />
      <DailyQuestion />

      <section className="container section-space">
        <div className="section-heading"><div><h2>לפי תחום עניין<span className="brand-dot" aria-hidden="true">.</span></h2><p>{entryCountLabel(entries.length)} ב־{categoryCounts.size} תחומי ידע</p></div><Link to="/categories" className="text-link">כל תחומי הידע <ArrowLeft className="size-4" /></Link></div>
        <div className="category-index">
          {homepageCategories.map(category => <Link key={category.slug} to={`/category/${category.slug}`} className="category-index-item">
            <TopicArt category={category} />
            <div><h3>{category.name}</h3><span>{entryCountLabel(categoryCounts.get(category.slug) ?? 0)}</span></div>
          </Link>)}
        </div>
      </section>

      <section className="feature-band section-space">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>עוד משהו לגלות<span className="brand-dot" aria-hidden="true">.</span></h2>
              <div className="home-shelf" role="group" aria-label="בחירת ערכים לתצוגה">
                <button aria-pressed={!showRecent} onClick={() => setShowRecent(false)}>מומלצים</button>
                <button aria-pressed={showRecent} onClick={() => setShowRecent(true)}>עודכנו לאחרונה</button>
              </div>
            </div>
            <Button variant="outline" disabled={!complete.length} onClick={() => {
              const entry = complete[Math.floor(Math.random() * complete.length)];
              if (entry) navigate(`/entry/${entry.slug}`);
            }}><Shuffle aria-hidden="true" />ערך בהפתעה</Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">{(showRecent ? recent : featured).map(entry => <EntryCard key={entry.slug} entry={entry} />)}</div>
          <Link to="/dictionary" className="text-link mt-6">למילון המושגים <ArrowLeft className="size-4" aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="container section-space">
        <div className="contribute-panel">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold">כותבים יחד</h2>
            <p className="mt-3 max-w-2xl text-lg leading-relaxed">חסר הסבר טוב? יש לכם דוגמה מהחיים? כתבו ערך חדש או הציעו שיפור. כל הצעה עוברת בדיקה לפני הפרסום.</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/community" className="text-link">לקהילת הכותבים <ArrowLeft className="size-4" aria-hidden="true" /></Link>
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
