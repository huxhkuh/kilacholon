import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Search, User, LogOut, FileCheck2, UserCog } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { writerLinks } from "@/lib/discovery";
import { useAuth } from "@/hooks/useAuth";

const nav = [
  { to: "/categories", label: "תחומי ידע" },
  { to: "/dictionary", label: "מילון מושגים" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { user, isEditor, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const searchPage = location.pathname.replace(/\/$/, "") === "/search";
  const savedActive = searchPage && params.get("saved") === "1";
  const calculators = !savedActive && searchPage && params.get("type") === "calculator";
  const atHome = location.pathname === "/";
  const paths = atHome && location.hash === "#paths";
  useEffect(() => setOpen(false), [location.key]);

  const navigation = <>
    <Link to="/" className={cn("nav-link", atHome && !paths && "nav-link-active")} aria-current={atHome && !paths ? "page" : undefined}>ראשי</Link>
    <Link to="/#paths" className={cn("nav-link nav-extra", paths && "nav-link-active")} aria-current={paths ? "location" : undefined}>מסלולי קריאה</Link>
    {nav.map(item => <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({ isActive }) => cn("nav-link", isActive && "nav-link-active")}>{item.label}</NavLink>)}
    <Link to="/search?type=calculator" className={cn("nav-link nav-extra", calculators && "nav-link-active")} aria-current={calculators ? "page" : undefined}>מחשבונים</Link>
    <Link to="/search?saved=1" className={cn("nav-link", savedActive && "nav-link-active")} aria-current={savedActive ? "page" : undefined}>שמורים</Link>
  </>;

  return (
    <header className="site-header">
      <div className="container flex h-[76px] items-center justify-between gap-2 lg:gap-4">
        <Link to="/" className="brand" aria-label="מיכלכלה — לדף הבית">
          <img src={import.meta.env.BASE_URL + "coin.webp"} width="44" height="44" alt="" />
          <span>מיכלכלה<span className="brand-dot">.</span></span>
        </Link>
        <nav aria-label="ניווט ראשי" className="hidden md:flex items-center gap-3 lg:gap-4 xl:gap-7">{navigation}</nav>
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-3">
          <Button asChild variant="ghost" size="icon" aria-label="חיפוש במיכלכלה"><Link to="/search"><Search /></Link></Button>
          {user ? (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <button className="rounded-full" aria-label="פתיחת תפריט חשבון">
                  <Avatar className="size-9">
                    <AvatarImage src={user.user_metadata?.avatar_url} alt="" />
                    <AvatarFallback>{user.email?.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel><div className="truncate">{user.email}</div></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => navigate("/profile")}><User />הפרופיל שלי</DropdownMenuItem>
                  {isEditor && <DropdownMenuItem onClick={() => navigate("/admin/revisions")}><FileCheck2 />בדיקת עריכות</DropdownMenuItem>}
                  {isAdmin && <DropdownMenuItem onClick={() => navigate("/admin/users")}><UserCog />ניהול משתמשים</DropdownMenuItem>}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup><DropdownMenuItem onClick={signOut}><LogOut />התנתקות</DropdownMenuItem></DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <Button asChild variant="ghost" className="hidden md:inline-flex"><Link to="/auth">כניסה</Link></Button>}
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="hidden md:inline-flex gap-1 px-2 text-primary">
                כותבים יחד <ChevronDown className="size-4" aria-hidden="true" />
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
            <SheetTrigger asChild><Button size="icon" variant="ghost" className="md:hidden" aria-label="פתיחת תפריט ניווט"><Menu /></Button></SheetTrigger>
            <SheetContent side="right" className="mobile-navigation overflow-y-auto pt-14" dir="rtl">
              <SheetTitle>מיכלכלה</SheetTitle>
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
