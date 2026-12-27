import { ArrowLeft, ChevronDown } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { activeStep, pathLink } from "@/data/paths";
import type { Entry } from "@/data/content";
import "./path-continuation.css";

type PathProps = { slug: string; entries: Entry[]; intro?: boolean };

export default function PathContinuation({ slug, entries, intro }: PathProps) {
  const { search } = useLocation();
  const step = activeStep(new URLSearchParams(search).get("path"), slug);
  if (!step) return null;
  const { path, index } = step;
  const titles = path.steps.map(key => entries.find(item => item.slug === key)?.title);
  const number = "שלב " + (index + 1) + " מתוך " + titles.length;
  const next = titles[index + 1];
  if (intro) return <Link className="path-indicator" to={{ search, hash: "#learning-path" }}>
    <span>{number}</span><span>{path.question}</span><ChevronDown aria-hidden="true" />
  </Link>;
  return <nav className="path-next" id="learning-path" aria-label="מסלול קריאה">
    <div className="path-brow">{number}</div>
    <h2>{path.question}</h2>
    <ol>{titles.map((title, i) => <li key={path.steps[i]}>
      <Link to={pathLink(path, i)} aria-current={i === index ? "step" : undefined}>
        <span aria-hidden="true">{i + 1}</span>{title}
      </Link>
    </li>)}</ol>
    <div className="path-actions">
      {next && <Link className="path-forward" to={pathLink(path, index + 1)}>
        <span>הבא במסלול · {next}</span><ArrowLeft aria-hidden="true" />
      </Link>}
      <Link className="path-home" to="/#paths">{next ? "לכל המסלולים" : "לבחירת מסלול נוסף"}</Link>
    </div>
  </nav>;
}
