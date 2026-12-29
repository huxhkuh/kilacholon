import { useWeeklyRead } from "@/hooks/useWeeklyRead";
import { useEffect } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import ReadingArticle from "@/components/ReadingArticle";
import { getEntry } from "@/data/content";
import { Button } from "@/components/ui/button";
import { subjectArt } from "@/lib/subject-art";
import { appUrl } from "@/lib/urls";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { useReadEntries } from "@/hooks/useReadEntries";
import { isTopicRequest, resolveEntry } from "@/lib/entry-search";

export default function EntryPage() {
  const { slug = "" } = useParams();
  const { entries, isLoading, isCommunityLoading, catalogError, communityError, retry } = usePublishedEntries(slug);
  const { markRead } = useReadEntries();
  const entry = getEntry(slug, entries);
  const { search, hash } = useLocation();
  const legacyTab = new URLSearchParams(search).get("tab");

  useWeeklyRead(entry && !entry.contentFile && !isTopicRequest(entry) && legacyTab !== "history" &&
    legacyTab !== "talk" && !isCommunityLoading && !communityError ? entry.slug : undefined);

  useEffect(() => {
    if (!entry) return;
    const description = isTopicRequest(entry) ? "נושא שממתין לכתיבה במיכלכלה" : entry.shortDescription.slice(0, 155);
    const canonical = appUrl(`/entry/${entry.slug}`);
    document.querySelector('meta[property="og:image"]')?.setAttribute("content", appUrl(`subjects/${subjectArt(entry)}.webp`));
    document.querySelector('meta[property="og:type"]')?.setAttribute("content", "article");
    document.title = `${entry.title} — מיכלכלה`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", document.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonical);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonical);
    if (!entry.contentFile && !isTopicRequest(entry) && legacyTab !== "history" && legacyTab !== "talk") markRead(entry.slug);
  }, [entry, markRead, legacyTab]);

  if (!entry) {
    const match = resolveEntry(entries, slug);
    if (match) return <Navigate replace to={{ pathname: `/entry/${match.slug}`, search, hash }} />;
  }
  if (entry?.contentFile || (!entry && (isLoading || isCommunityLoading || communityError))) {
    return <Layout><div className="container py-16 max-w-3xl">
      <h1 className="heading-display text-3xl text-primary mb-4">{entry?.title ?? 'טעינת ערך'}</h1>
      {entry && <p className="mb-5 text-muted-foreground">{entry.shortDescription}</p>}
      {catalogError || (!entry && communityError) ? <div role="alert"><p>תוכן הערך לא נטען כרגע. זו בעיית טעינה, ולא הודעה שהערך אינו קיים.</p>
        <div className="flex flex-wrap gap-3 mt-5"><Button onClick={retry}>ניסיון נוסף</Button>
          {entry?.contentFile && <Button variant="outline" asChild><a href={`${appUrl(`/entry/${entry.slug}`)}?view=static`}>פתיחת דף הקריאה</a></Button>}
          <Button variant="outline" asChild><Link to="/dictionary">לכל הערכים</Link></Button></div>
      </div> : <p role="status">טוען את תוכן הערך…</p>}
    </div></Layout>;
  }

  if (!entry) {
    return (
      <Layout>
        <div className="container py-24 text-center">
          <h1 className="heading-display text-3xl text-primary mb-4">הערך לא נמצא</h1>
          <Button asChild><Link to="/">חזרה לעמוד הבית</Link></Button>
        </div>
      </Layout>
    );
  }

  return <Layout><ReadingArticle key={entry.slug} entry={entry} entries={entries} /></Layout>;
}
