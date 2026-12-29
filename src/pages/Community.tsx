import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Feather, Lightbulb, Link2, PenLine, Shuffle } from "lucide-react";
import Layout from "@/components/Layout";
import { AvatarArt } from "@/components/avatar/AvatarArt";
import { presets, publicName } from "@/components/avatar/avatar";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { Badges } from "@/components/WriterProgress";
import { getCategory, type Entry } from "@/data/content";
import { useApprovedRevisions, usePublishedEntries } from "@/hooks/usePublishedEntries";
import { type PublicProfile, writerPath, usePublicWriters } from "@/hooks/usePublicWriters";
import { communityStats, type Contribution, type Writer } from "@/lib/community";
import { isStubEntry, isTopicRequest } from "@/lib/entry-search";
import { canContribute } from "@/lib/quick-contribution";
import "./community.css";

const tasks = [
  { kind: "example", title: "להוסיף דוגמה", Icon: Lightbulb, hint: "איזה מקרה מהחיים יעזור להבין את המושג?" },
  { kind: "source", title: "לצרף מקור", Icon: Link2, hint: "מכירים פרסום רשמי שמבסס את ההסבר?" },
  { kind: "fix", title: "לחדד ניסוח", Icon: PenLine, hint: "אפשר להסביר את אחד המשפטים בפשטות?" },
] as const;

function Tasks({ entries }: { entries: Entry[] }) {
  const [offset, setOffset] = useState(0);
  const options = entries.filter(entry => entry.contentFile || canContribute(entry));
  // Start with everyday topics and alternate subject areas rather than listing
  // consecutive biographies or technical terms from the catalog.
  const stubs = options.filter(isStubEntry).sort((a,b) =>
    Number(b.slug.startsWith("household-")) - Number(a.slug.startsWith("household-")) ||
    a.title.localeCompare(b.title, "he"));
  const first = ["household-salary-advance", "keren-hishtalmut", "household-travel-insurance",
    "ribit-deribit", "inflatzia", "household-prepaid-card"];
  const starters = first.flatMap(slug => options.filter(entry => entry.slug === slug));
  const candidates = stubs.length >= 6 ? [...starters, ...stubs.filter(entry => !first.includes(entry.slug))] : options;
  return <>
    <section className="club-section">
      <div className="club-heading">
        <h2>יש לכם כמה דקות?</h2>
        {candidates.length > 3 && <button type="button" className="text-link" onClick={() => setOffset(o => (o + 3) % candidates.length)}>
          <Shuffle aria-hidden="true" className="size-4"/>החלפת משימות
        </button>}
      </div>
      <div className="club-tasks" aria-live="polite">
        {tasks.slice(0, candidates.length).map(({kind, title, Icon, hint}, i) => {
          const entry = candidates[(offset + i) % candidates.length];
          return <article key={kind}>
            <h3><Icon className="size-5" aria-hidden="true"/>{title}</h3>
            <Link className="club-article" to={"/entry/" + entry.slug}>{entry.title}</Link>
            <p>{hint}</p>
            <Link className="text-link" to={"/edit/" + entry.slug + "?quick=" + kind}
              aria-label={title + " בערך " + entry.title}>להצעת שיפור <ArrowLeft className="size-4" aria-hidden="true"/></Link>
          </article>;
        })}
      </div>
    </section>
    {stubs.length > 0 && <section className="club-section">
      <div className="club-heading">
        <h2>ערכים שמחכים להרחבה</h2>
        <Link to="/search?type=stub" className="text-link">לכל הערכים הקצרים <ArrowLeft className="size-4" aria-hidden="true"/></Link>
      </div>
      <div className="club-stubs">
        {[...stubs.slice(offset + 3), ...stubs.slice(0, offset + 3)].slice(0, 6).map(entry =>
          <Link key={entry.slug} to={"/entry/" + entry.slug}><BookOpen className="size-4" aria-hidden="true"/>{entry.title}</Link>)}
      </div>
    </section>}
  </>;
}

function WriterAvatar({profile, writer, size}: {profile?: PublicProfile; writer: Writer; size: number}) {
  return <UserAvatar userId={writer.id} avatarUrl={profile?.avatar_url} name={publicName(profile?.display_name)}
    size={size} contributions={profile?.contributions_count ?? writer.changes.length}/>;
}

function ChangeList({ items, people }: { items: Contribution[]; people?: Map<string, PublicProfile> }) {
  const [count, setCount] = useState(6);
  return <>
    <ol className="club-changes">
      {items.slice(0, count).map(({ title, id, action, slug, at }, i) =>
        <li key={i}>
          <div><Link className="club-title" to={"/entry/" + slug}>{title}</Link>
            <div>{action}{people?.has(id) && <> · <Link to={writerPath(id)}><bdi>{publicName(people.get(id)?.display_name)}</bdi></Link></>}</div>
          </div>
          <time dateTime={at}>{new Date(at).toLocaleDateString("he-IL", {timeZone: "Asia/Jerusalem"})}</time>
        </li>)}
    </ol>
    {items.length > count && <button className="text-link mt-4" onClick={() => setCount(n => n + 12)}>לעוד תרומות</button>}
  </>;
}

function PublicWriter({ writer, profile }: { writer: Writer; profile: PublicProfile }) {
  const names = writer.domains.map(slug => getCategory(slug)?.name).filter(Boolean);
  const [showAll, setShowAll] = useState(false);
  const articles = [...writer.articles.values()];
  return <div className="club-writer">
    <div className="club-intro">
      <WriterAvatar writer={writer} profile={profile} size={116}/>
      <div>
        <p className="club-kicker">{writer.changes.length >= 10 ? "כותב ותיק" : "כותב חדש"}</p>
        <h1><bdi>{publicName(profile.display_name)}</bdi></h1>
        {names.length > 0 && <p>תחומי כתיבה · {names.join(" · ")}</p>}
      </div>
    </div>
    <dl className="club-counts">
      {([["ערכים חדשים", writer.originals], ["עריכות", writer.edits], ["מקורות חדשים", writer.sources.size]] as const)
        .map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl>
    <section>
      <h2>הישגים</h2><Badges writer={writer}/>
    </section>
    {articles.length > 0 && <section>
      <h2>ערכים שהשתתפתי בכתיבתם</h2>
      <div className="club-stubs">{articles.slice(0, showAll ? undefined : 8).map(item =>
        <Link to={"/entry/" + item.slug} key={item.slug}>{item.title}</Link>)}</div>
      {articles.length > 8 && <button className="text-link mt-3" onClick={() => setShowAll(!showAll)}>{showAll ? "פחות ערכים" : "לכל הערכים"}</button>}
    </section>}
    <section><h2>תרומות שאושרו</h2><ChangeList items={writer.changes}/></section>
  </div>;
}

function Activity({ requested }: { requested: string | null }) {
  const revisions = useApprovedRevisions();
  const {writers, activity} = useMemo(() => communityStats(revisions.data ?? []), [revisions.data]);
  const [limit, setLimit] = useState(6);
  const writer = requested ? writers.get(requested) : undefined;
  const recent = [...new Set(activity.map(item => item.id))];
  const ids = requested !== null ? (writer ? [writer.id] : []) : recent;
  const people = usePublicWriters(ids, requested !== null ? "writer-profile" : "community-profiles");
  if (revisions.isError || (ids.length && people.isError)) return <div role="alert" className="my-8">
    <p>לא הצלחנו לטעון את התרומות.</p>
    <button className="text-link" onClick={() => void (revisions.isError ? revisions.refetch() : people.refetch())}>ניסיון נוסף</button>
  </div>;
  if (revisions.isPending || (ids.length && people.isPending)) return <p className="my-10" role="status">טוענים את התרומות…</p>;
  if (requested !== null) {
    const profile = writer && people.data?.get(writer.id);
    return writer && profile ? <PublicWriter writer={writer} profile={profile}/> :
      <div className="my-12"><h1>אין כרטיס ציבורי זמין</h1><p>הכרטיס מופיע בקהילה אחרי אישור התרומה הראשונה.</p></div>;
  }
  if (!activity.length) return <section className="club-join">
    <Feather aria-hidden="true" className="size-8 shrink-0 text-gold"/>
    <div><h2>מי יהיו מאה הכותבים הראשונים?</h2>
      <p>אחרי אישור התרומה הראשונה יופיע כאן הכרטיס שלכם. מאה הכותבים הראשונים יקבלו גם את תג ״מייסד״.</p>
    </div>
    <Link className="text-link" to="/writing-guide">איך מתחילים? <ArrowLeft className="size-4" aria-hidden="true"/></Link>
  </section>;
  const visible = recent.filter(id => people.data?.has(id));
  return <div className="club-feed">
    {visible.length > 0 && <section>
      <h2>כותבים פעילים</h2>
      <ul>{visible.slice(0,limit).map(id => {
        const profile = people.data.get(id);
        const writer = writers.get(id);
        return <li key={id}><Link to={writerPath(id)} className="club-person">
          <WriterAvatar writer={writer} profile={profile} size={52}/>
          <div><bdi>{publicName(profile.display_name)}</bdi>
            <p>{writer.changes.length === 1 ? "תרומה אחת" : writer.changes.length + " תרומות"} · {getCategory(writer.changes[0].category)?.name ?? "מיכלכלה"}</p></div>
          <ArrowLeft className="size-4" aria-hidden="true"/>
        </Link></li>;
      })}</ul>
      {limit < visible.length && <button className="text-link mt-4" onClick={() => setLimit(n => n + 12)}>לעוד כותבים</button>}
    </section>}
    <section><h2>תרומות אחרונות</h2><ChangeList items={activity} people={people.data}/></section>
  </div>;
}

function Hub() {
  const {entries} = usePublishedEntries();
  return <>
    <header className="club-top">
      <div>
        <p className="club-kicker">כותבים יחד במיכלכלה</p>
        <h1>קהילת הכותבים<span aria-hidden="true">.</span></h1>
        <p>גם משפט אחד יכול לעזור למישהו להבין איך הכסף שלו עובד.</p>
        <div className="flex gap-x-6 gap-y-2 flex-wrap mt-5 items-center">
          <Link className="club-write" to="/edit?draft=1"><Feather aria-hidden="true" className="size-4"/>כתיבת ערך חדש</Link>
          <Link className="text-link" to="/writing-guide">מדריך לכותבים <ArrowLeft className="size-4" aria-hidden="true"/></Link>
        </div>
      </div>
      <Link className="club-art" to="/avatar">
        <span aria-hidden="true">{[presets.animal, presets.symbol, presets.portrait].map((pick, i) =>
          <span key={i}><AvatarArt size={112} pick={pick}/></span>)}</span>
        <span>עיצוב האווטאר שלי <ArrowLeft aria-hidden="true" className="size-4"/></span>
      </Link>
    </header>
    <Tasks entries={entries.filter(entry => !isTopicRequest(entry))}/>
    <Activity requested={null}/>
  </>;
}

export default function Community() {
  const [params] = useSearchParams();
  const requested = params.get("writer");
  return <Layout><div className="club container">
    {requested === null ? <Hub/> : <div className="max-w-3xl mx-auto">
      <Link to="/community" className="text-link mb-8"><ArrowRight className="size-4" aria-hidden="true"/>לקהילת הכותבים</Link>
      <Activity key={requested} requested={requested}/>
    </div>}
  </div></Layout>;
}
