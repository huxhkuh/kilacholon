import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import Layout from "@/components/Layout";
import { infoPages, serviceReferences, contactEmail, contactLink } from "@/lib/site-info";
import { useReadEntries } from "@/hooks/useReadEntries";
import "./site-info.css";

function ReadingHistory() {
  const { readCount, clearHistory } = useReadEntries();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState("");
  return <div className="info-history">
    {readCount > 0 && (confirming ? <>
      <p>למחוק את סימוני הקריאה במכשיר הזה? הערכים השמורים וטיוטות הכתיבה יישארו במקומם.</p>
      <button type="button" onClick={() => {
        setNotice(clearHistory() ? "סימוני הקריאה נמחקו במכשיר הזה." : "הדפדפן חסם את השינוי. אפשר למחוק את נתוני האתר בהגדרות הדפדפן.");
        setConfirming(false);
      }}>כן, למחוק את הסימונים</button>
      <button type="button" onClick={() => setConfirming(false)}>ביטול</button>
    </> : <button type="button" onClick={() => setConfirming(true)}>מחיקת סימוני הקריאה במכשיר הזה</button>)}
    <p role="status">{notice}</p>
  </div>;
}

export default function SiteInfo() {
  const route = useLocation().pathname.toLowerCase().replace(/\/+$/, "");
  const page = infoPages.find(item => item.path === route)!;
  const mail = contactLink(page.path === "/contact" ? "פנייה למערכת" : page.label);
  return <Layout><div className="info-shell container" key={page.path}>
    <nav aria-label="מידע על מיכלכלה">
      {infoPages.map(({path, label}) => <Link key={path} aria-current={path === route ? "page" : undefined} to={path}>{label}</Link>)}
    </nav>
    <article>
      <header><h1>{page.title}<span aria-hidden="true">.</span></h1><p>{page.description}</p></header>
      {mail && ["/contact", "/privacy", "/accessibility"].includes(page.path) &&
        <div className="info-mail">
          <a href={mail}><Mail size={20} aria-hidden="true" /><bdi dir="ltr">{contactEmail}</bdi></a>
          <p>לחיצה תפתח את יישום הדואר. אפשר גם להעתיק את הכתובת ולשלוח הודעה ישירות, בלי הרשמה לאתר.</p>
        </div>}
      {page.sections.map(([title, text], index) => <section key={title}>
        <h2>{title}</h2><p>{text}</p>
        {serviceReferences[title]?.map(([label, url]) =>
          <p key={url}><a className="underline underline-offset-4" href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a></p>)}
        {index === 0 && route === "/privacy" && <ReadingHistory />}
      </section>)}
      <div className="info-links">
        {page.links.map(([url, label]) => <Link key={url} to={url} reloadDocument={url.includes("view=static")}>{label}<ArrowLeft size={16} aria-hidden="true"/></Link>)}
      </div>
    </article>
  </div></Layout>;
}
