import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Calculator, Check } from "lucide-react";
import { learningPaths, pathLink } from "@/data/paths";
import type { Entry } from "@/data/content";
import { useReadEntries } from "@/hooks/useReadEntries";
import { readingMinutes } from "@/lib/entry-search";
import "./learning-paths.css";

export default function LearningPaths({ entries }: { entries: Entry[] }) {
  const { isRead } = useReadEntries();
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash !== "#paths") return;
    const section = document.getElementById("paths");
    const frame = requestAnimationFrame(() => {
      section?.focus({ preventScroll: true });
      section?.scrollIntoView?.({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);
  const bySlug = new Map(entries.map(entry => [entry.slug, entry]));
  return <section className="container section-space learning" aria-labelledby="path-title" id="paths" tabIndex={-1}>
    <div className="section-heading">
      <div><h2 id="path-title">מסלולי קריאה<span className="brand-dot">.</span></h2>
        <p>בוחרים שאלה ומתקדמים בארבעה צעדים קצרים.</p>
      </div>
      <Link className="text-link" to="/search?type=calculator"><Calculator className="size-5" aria-hidden="true" />לכל הערכים עם מחשבון<ArrowLeft className="size-4" aria-hidden="true" /></Link>
    </div>
    <div className="path-grid">
      {learningPaths.map(path => {
        const steps = path.steps.map(s => bySlug.get(s)).filter((e): e is Entry => !!e);
        if (steps.length !== path.steps.length) return null;
        const count = steps.filter(e => isRead(e.slug)).length;
        const next = Math.max(0, steps.findIndex(e => !isRead(e.slug)));
        const minutes = steps.reduce((total, e) => total + readingMinutes(e), 0);
        return <Link key={path.id} to={pathLink(path, next)} className="path-tile">
          <img width={512} height={341} loading="lazy" decoding="async" alt="" src={import.meta.env.BASE_URL + "subjects/" + path.art + ".webp"} />
          <div>
            <span className="path-time">{count === steps.length ? <><Check aria-hidden="true" />כל השלבים נפתחו</> :
              count ? <>פתחתם {count} מתוך {steps.length}</> : <>{path.topic} · כ־{minutes} דקות</>}</span>
            <h3>{path.question}</h3>
            <span className="path-start">{count === steps.length ? "מתחילים שוב" : count ? "ממשיכים במסלול" : "מתחילים כאן"}<ArrowLeft aria-hidden="true" /></span>
          </div>
        </Link>;
      })}
    </div>
  </section>;
}
