import Wordmark from "@/components/Wordmark";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Search, Pencil, User, LogOut, FileCheck2, UserCog, Palette } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAccountAvatar } from "@/components/avatar/account";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { writerLinks } from "@/lib/discovery";
import { useAuth } from "@/hooks/useAuth";

// Fine engraved curves at the edge of the ivory surface.
const ornament = (
  <svg className="masthead-lines" viewBox="0 0 520 100" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 19 }, (_, i) =>
      <path key={i} d={`M-10 ${35 + 4 * i} C115 ${-43 + i * 4} 175 ${125 - i * 3.8} 296 ${48 + i * 2.7} S480 ${19 + i * 2} 560 20`} />
    )}
  </svg>
);

const nav = [
  { to: "/categories", child: "/category/", label: "תחומי ידע" },
  { to: "/dictionary", child: "/entry/", label: "מילון מושגים" },
];

function AccountAvatar({ userId }: { userId: string }) {
  const { data } = useAccountAvatar(userId);
  return <UserAvatar userId={userId} avatarUrl={data?.avatar_url} name={data?.display_name} contributions={data?.contributions_count} size={36} />;
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const { user, isEditor, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const current = location.pathname.replace(/\/$/, "");
  const params = new URLSearchParams(location.search);
  const searchPage = current === "/search";
  const savedActive = searchPage && params.get("saved") === "1";
  const calculators = !savedActive && searchPage && params.get("type") === "calculator";
  const atHome = location.pathname === "/";
  const paths = atHome && location.hash === "#paths";
  useEffect(() => setOpen(false), [location.key]);

  const navigation = <>
    <Link to="/" className={cn("nav-link", atHome && !paths && "nav-link-active")} aria-current={atHome && !paths ? "page" : undefined}>ראשי</Link>
    <Link to="/#paths" className={cn("nav-link", paths && "nav-link-active")} aria-current={paths ? "location" : undefined}>מסלולי קריאה</Link>
    {nav.map(item => {
      const section = current.startsWith(item.child);
      return <Link key={item.to} to={item.to}
        className={cn("nav-link", (current === item.to || section) && "nav-link-active")}
        aria-current={current === item.to ? "page" : section ? "location" : undefined}>{item.label}</Link>;
    })}
    <Link to="/search?type=calculator" className={cn("nav-link", calculators && "nav-link-active")} aria-current={calculators ? "page" : undefined}>מחשבונים</Link>
    <Link to="/search?saved=1" className={cn("nav-link", savedActive && "nav-link-active")} aria-current={savedActive ? "page" : undefined}>שמורים</Link>
  </>;

  return (
    <header className="site-header">
      <div className="masthead">
        {ornament}
        <Link to="/" className="brand" aria-label="מיכלכלה — לדף הבית">
          <img src={import.meta.env.BASE_URL + "coin.webp"} width="44" height="44" alt="" />
          <Wordmark />
        </Link>
        <nav aria-label="ניווט ראשי" className="masthead-links">{navigation}</nav>
        <div className="masthead-actions">
          <Button asChild variant="ghost" size="icon" className="masthead-search" aria-label="חיפוש במיכלכלה"><Link to="/search"><Search /></Link></Button>
          {user ? (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <button className="flex rounded-full" aria-label="פתיחת תפריט חשבון">
                  <AccountAvatar userId={user.id} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel><div className="truncate">{user.email}</div></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => navigate("/profile")}><User />הפרופיל שלי</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/avatar")}><Palette />עיצוב האווטאר</DropdownMenuItem>
                  {isEditor && <DropdownMenuItem onClick={() => navigate("/admin/revisions")}><FileCheck2 />בדיקת עריכות</DropdownMenuItem>}
                  {isAdmin && <DropdownMenuItem onClick={() => navigate("/admin/users")}><UserCog />ניהול משתמשים</DropdownMenuItem>}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup><DropdownMenuItem onClick={signOut}><LogOut />התנתקות</DropdownMenuItem></DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <Button asChild variant="ghost" className="masthead-login"><Link to="/auth"><User aria-hidden="true" />כניסה</Link></Button>}
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="masthead-write">
                <Pencil aria-hidden="true" />כותבים יחד <ChevronDown className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {writerLinks.map(item => (
                <DropdownMenuItem key={item.to} asChild>
                  <Link to={item.to}>{item.label}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button size="icon" variant="ghost" className="masthead-menu" aria-label="פתיחת תפריט ניווט"><Menu /></Button></SheetTrigger>
            <SheetContent side="right" className="mobile-navigation overflow-y-auto pt-14" dir="rtl">
              <SheetTitle><Wordmark /></SheetTitle>
              <SheetDescription>מקום פשוט להבין כסף.</SheetDescription>
              <nav aria-label="ניווט במכשיר נייד" className="flex flex-col mt-5">
                {navigation}
                <Link className="nav-link" to="/search">חיפוש במיכלכלה</Link>
                {!user && <Link className="nav-link" to="/auth">כניסה / הרשמה</Link>}
              </nav>
              <nav aria-label="כותבים יחד" className="flex flex-col mt-4 pt-4 border-t">
                <h2 className="px-3 pb-1 font-semibold text-primary">כותבים יחד</h2>
                {writerLinks.map(item => <Link key={item.to} className="nav-link" to={item.to}>{item.label}</Link>)}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
