import Wordmark from "@/components/Wordmark";
import { Link } from "react-router-dom";
import { infoPages } from "@/lib/site-info";
import { writerLinks } from "@/lib/discovery";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.25fr] py-12">
        <div>
          <Link to="/" className="brand mb-3" aria-label="מיכלכלה — לדף הבית">
            <img src={import.meta.env.BASE_URL + "coin.webp"} width="44" height="44" alt="" />
            <Wordmark />
          </Link>
          <p className="text-muted-foreground leading-relaxed max-w-xs">מקום פשוט להבין כסף.</p>
        </div>
        <nav aria-label="תוכן האתר" className="footer-column">
          <h2>מגלים ולומדים</h2>
          <Link to="/#paths">מסלולי קריאה</Link>
          <Link to="/search?type=calculator">ערכים עם מחשבון</Link>
          <Link to="/categories">תחומי ידע</Link><Link to="/dictionary">מילון מושגים</Link><Link to="/dictionary?view=gallery">המילון המאויר</Link><Link to="/search">חיפוש במיכלכלה</Link><Link to="/search?saved=1">שמורים</Link>
        </nav>
        <nav aria-label="השתתפות בקהילה" className="footer-column">
          <h2>כותבים יחד</h2>
          {writerLinks.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}
          <Link to="/auth">כניסה / הרשמה</Link>
        </nav>
        <div className="footer-column">
          <h2>ידע לקבלת החלטות</h2>
          <p className="leading-relaxed text-muted-foreground">התוכן נועד ללימוד ולהעשרה, ואינו ייעוץ השקעות, מס או ייעוץ פנסיוני אישי.</p>
          <span className="text-sm text-muted-foreground">© {new Date().getFullYear()} מיכלכלה</span>
        </div>
      </div>
      <nav className="container border-t border-border flex flex-wrap items-center gap-x-7 py-3 text-base font-semibold text-primary" aria-label="מידע ושירות">
        {infoPages.map(({ path, label }) => <Link key={path} to={path} className="py-3 hover:underline underline-offset-4">{label}</Link>)}
      </nav>
    </footer>
  );
}
