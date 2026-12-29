import { useId, useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { AlertCircle, BookOpen, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { decodeAvatar, encodeAvatar, presets } from "@/components/avatar/avatar";
import { AvatarArt } from "@/components/avatar/AvatarArt";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { safeReturnPath } from "@/lib/edit-drafts";

const communityRulesVersion = "community-v1";
const consentMessage = "כדי להצטרף יש לאשר את כללי הקהילה.";
const acceptedRules = z.literal(communityRulesVersion, { error: consentMessage });

function PolicyLinks() {
  return <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-primary">
    <Link to="/terms" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      תנאי השימוש<span className="sr-only"> (נפתחים בלשונית חדשה)</span>
    </Link>
    <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      מדיניות הפרטיות<span className="sr-only"> (נפתחת בלשונית חדשה)</span>
    </Link>
  </p>;
}

function CommunityRules() {
  const id = useId();
  return <div className="space-y-2 rounded-lg border border-primary/15 bg-primary/5 p-3 text-sm leading-relaxed">
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" name="community_rules_version" value={communityRulesVersion} required autoComplete="off"
        aria-labelledby={id} aria-describedby={id + "-rules"} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
        onInvalid={e => e.currentTarget.setCustomValidity(consentMessage)}
        onChange={e => e.currentTarget.setCustomValidity("")} />
      <span>
        <strong id={id} className="block text-primary">כללי הקהילה מקובלים עליי</strong>
        <span id={id + "-rules"}>אכתוב במילים שלי ובכבוד. אציין מקורות אמינים, אשמור על פרטיות הזולת ואשתף רק תוכן שיש לי רשות לפרסם.</span>
      </span>
    </label>
    <PolicyLinks />
  </div>;
}

const signUpSchema = z.object({
  rules: acceptedRules,
  email: z.string().trim().email("כתובת אימייל לא תקינה").max(255),
  password: z.string().min(6, "סיסמה חייבת להיות לפחות 6 תווים").max(72),
  displayName: z.string().trim().min(2, "שם תצוגה חייב להיות לפחות 2 תווים").max(60),
});

const signInSchema = z.object({
  email: z.string().trim().email("כתובת אימייל לא תקינה"),
  password: z.string().min(1, "נא להזין סיסמה"),
});

const magicLinkSchema = z.discriminatedUnion("existingOnly", [
  z.object({ existingOnly: z.literal(true), email: signUpSchema.shape.email }),
  z.object({
    existingOnly: z.literal(false),
    email: signUpSchema.shape.email,
    rules: acceptedRules,
    displayName: z.string().trim().max(60).refine(name => !name || name.length >= 2, {
      message: "שם תצוגה חייב להיות לפחות 2 תווים",
    }),
  }),
]);

type AuthNotice = {
  kind: "success" | "error";
  text: string;
};

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const resumeDraft = searchParams.get("draft") === "1";
  const returnPath = safeReturnPath(searchParams.get("returnTo"), resumeDraft ? "/edit" : "/profile");
  const pick = returnPath.startsWith("/avatar?pick=") ? decodeAvatar(returnPath.slice("/avatar?pick=".length)) : null;
  const returnAuthPath = `auth/?returnTo=${encodeURIComponent(returnPath)}`;

  // signup state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  // signin state
  const [signinEmail, setSigninEmail] = useState("");
  const [signinPassword, setSigninPassword] = useState("");

  // passwordless state
  const [existingOnly, setExistingOnly] = useState(false);
  const [magicEmail, setMagicEmail] = useState("");
  const [magicDisplayName, setMagicDisplayName] = useState("");

  function appRedirectUrl(path = "") {
    const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
    return new URL(path.replace(/^\//, ""), baseUrl).toString();
  }

  function explainAuthError(error: { code?: string; message: string }, action: "signup" | "signin" | "email") {
    const message = error.message.toLowerCase();

    if (error.code === "email_not_confirmed" || message.includes("email not confirmed")) {
      return "החשבון נוצר, אבל האימייל עדיין לא אושר. פתחו את הודעת האישור או שלחו אותה שוב כאן.";
    }
    if (error.code === "invalid_credentials" || message.includes("invalid login credentials")) {
      return "האימייל או הסיסמה שגויים. אם רק נרשמתם, יש לאשר קודם את האימייל.";
    }
    if (error.code === "user_already_exists" || message.includes("already registered") || message.includes("already been registered")) {
      return "האימייל כבר רשום. עברו לכניסה, או שלחו שוב אישור אם עדיין לא אימתתם אותו.";
    }
    if (error.code === "weak_password" || message.includes("password")) {
      return "הסיסמה נדחתה. השתמשו בלפחות 8 תווים, כולל אות ומספר.";
    }
    if (error.code === "over_email_send_rate_limit" || message.includes("rate limit")) {
      return "נשלחו יותר מדי הודעות בזמן קצר. המתינו מעט ונסו לשלוח שוב.";
    }
    if (error.code === "signup_disabled") {
      return "הרשמה חדשה חסומה כעת בהגדרות האתר.";
    }
    if (message.includes("email") && (message.includes("invalid") || message.includes("valid"))) {
      return "כתובת האימייל נדחתה. הזינו כתובת אמיתית שאליה ניתן לקבל קישור אישור.";
    }
    if (action === "email") {
      return "לא הצלחנו לשלוח הודעת אישור כרגע. נסו שוב בעוד רגע.";
    }
    if (action === "signin") {
      return "הכניסה נכשלה. בדקו את הפרטים ואת אישור האימייל.";
    }
    return "ההרשמה לא הושלמה. בדקו את האימייל והסיסמה ונסו שוב.";
  }

  useEffect(() => {
    document.title = "כניסה / הרשמה — מיכלכלה";
    if (!loading && user) navigate(returnPath, { replace: true });
  }, [user, loading, navigate, returnPath]);

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    const parsed = signUpSchema.safeParse({
      email, password, displayName, rules: new FormData(e.currentTarget).get("community_rules_version"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: appRedirectUrl(returnAuthPath),
        data: { display_name: parsed.data.displayName, community_rules_version: parsed.data.rules },
      },
    });
    setBusy(false);
    if (error) {
      const text = explainAuthError(error, "signup");
      setNotice({ kind: "error", text });
      toast.error(text);
    } else if (data.session) {
      const text = "נרשמתם והתחברתם בהצלחה.";
      setNotice({ kind: "success", text });
      toast.success(text);
    } else {
      const text = "ההרשמה התקבלה. שלחנו מייל אישור. רק לאחר לחיצה על הקישור תוכלו להתחבר ולשלוח עריכות.";
      setSigninEmail(parsed.data.email);
      setMagicEmail(parsed.data.email);
      setNotice({ kind: "success", text });
      toast.success(text);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsed = signInSchema.safeParse({ email: signinEmail, password: signinPassword });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setBusy(false);
    if (error) {
      const text = explainAuthError(error, "signin");
      setNotice({ kind: "error", text });
      toast.error(text);
    } else {
      setNotice({ kind: "success", text: "התחברתם בהצלחה." });
      toast.success("התחברת בהצלחה");
    }
  }

  async function resendConfirmation() {
    const confirmationEmail = signinEmail || email;
    const parsed = z.string().trim().email("נא להזין אימייל תקין קודם").safeParse(confirmationEmail);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setBusy(true);
    setNotice(null);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: parsed.data,
      options: { emailRedirectTo: appRedirectUrl(returnAuthPath) },
    });
    setBusy(false);

    if (error) {
      const text = explainAuthError(error, "email");
      setNotice({ kind: "error", text });
      toast.error(text);
      return;
    }

    const text = "מייל אישור חדש נשלח. בדקו גם את תיקיית הספאם ולחצו על הקישור לפני כניסה עם סיסמה.";
    setNotice({ kind: "success", text });
    toast.success(text);
  }

  async function handleMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    const parsed = magicLinkSchema.safeParse({
      existingOnly, email: magicEmail, displayName: magicDisplayName,
      rules: new FormData(e.currentTarget).get("community_rules_version"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data.email,
      options: {
        shouldCreateUser: !parsed.data.existingOnly,
        emailRedirectTo: appRedirectUrl(returnAuthPath),
        ...(parsed.data.existingOnly === false && {
          data: { display_name: parsed.data.displayName || "כותב", community_rules_version: parsed.data.rules },
        }),
      },
    });
    setBusy(false);

    // Keep the same response for an unregistered email in sign-in-only mode.
    const unknownAccount = parsed.data.existingOnly && (error?.code === "user_not_found" ||
      error?.message.toLowerCase().includes("signups not allowed for otp"));
    if (error && !unknownAccount) {
      const text = explainAuthError(error, "email");
      setNotice({ kind: "error", text });
      toast.error(text);
      return;
    }

    const text = parsed.data.existingOnly
      ? "אם יש חשבון לכתובת הזו, תקבלו קישור כניסה באימייל."
      : "שלחנו קישור כניסה מאובטח לאימייל. לחצו עליו כדי להתחיל לכתוב.";
    setNotice({ kind: "success", text });
    toast.success(text);
  }

  return (
    <Layout>
      <div className="container max-w-md py-16">
        <div className="text-center mb-8">
          {pick ? <div className="flex justify-center mb-4"><AvatarArt pick={pick} size={82} /></div> : <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-hero shadow-card mb-4">
            <BookOpen className="h-6 w-6 text-primary-foreground" />
          </div>}
          <h1 className="heading-display text-3xl text-primary mb-2">ברוכים הבאים</h1>
          <p className="text-muted-foreground">{pick ? "אחרי הכניסה תוכלו לשמור את האווטאר בפרופיל." : "הצטרפו לקהילת הכותבים והקוראים"}</p>
        </div>

        {notice && (
          <div
            role="alert"
            className={`mb-5 flex gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
              notice.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border-destructive/25 bg-destructive/5 text-foreground"
            }`}
          >
            {notice.kind === "success"
              ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
              : <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />}
            <p>{notice.text}</p>
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card shadow-card p-6 md:p-8">
          <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
            אפשר לקרוא בלי הרשמה. בכתיבה יופיעו שם התצוגה והאווטאר ליד תגובות ובערכים שעזרתם לכתוב. אפשר לבחור כינוי.
          </p>
          <Tabs dir="rtl" defaultValue="magic" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="magic">קישור כניסה</TabsTrigger>
              <TabsTrigger value="signin">סיסמה</TabsTrigger>
              <TabsTrigger value="signup">הרשמה</TabsTrigger>
            </TabsList>

            <TabsContent value="magic">
              <div className="mb-3 flex items-center gap-2.5">
                <Switch id="ml-existing" dir="ltr" disabled={busy} checked={existingOnly}
                  onCheckedChange={checked => { setExistingOnly(checked); setNotice(null); }} />
                <Label className="cursor-pointer" htmlFor="ml-existing">כבר יש לי חשבון</Label>
              </div>
              <form onSubmit={handleMagicLink} className="space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {existingOnly ? "הקישור יאפשר כניסה לחשבון קיים בלבד."
                    : "נשלח לאימייל קישור חד־פעמי לכניסה בלי סיסמה. בכניסה הראשונה ייווצר חשבון."}
                </p>
                <div className="space-y-2">
                  <Label htmlFor="ml-email">אימייל</Label>
                  <Input id="ml-email" autoComplete="email" type="email" value={magicEmail} onChange={e => setMagicEmail(e.target.value)} required />
                </div>
                {existingOnly ? <PolicyLinks /> : <>
                  <div className="space-y-2">
                    <Label htmlFor="ml-name">שם תצוגה <span className="text-muted-foreground">(לחשבון חדש)</span></Label>
                    <Input id="ml-name" placeholder="אפשר לבחור כינוי" autoComplete="nickname" value={magicDisplayName} onChange={e => setMagicDisplayName(e.target.value)} maxLength={60} />
                  </div>
                  <CommunityRules />
                </>}
                <Button type="submit" className="w-full" disabled={busy}>
                  <Mail className="h-4 w-4" />
                  {busy ? "שולח..." : "שלחו לי קישור כניסה"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="si-email">אימייל</Label>
                  <Input id="si-email" autoComplete="username" type="email" value={signinEmail} onChange={e => setSigninEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="si-pw">סיסמה</Label>
                  <Input id="si-pw" autoComplete="current-password" type="password" value={signinPassword} onChange={e => setSigninPassword(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "מתחבר..." : "כניסה"}
                </Button>
                <Button type="button" variant="ghost" className="w-full" onClick={resendConfirmation} disabled={busy}>
                  שליחה מחדש של אישור אימייל
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  נרשמתם עכשיו? יש ללחוץ על הקישור באימייל לפני כניסה עם סיסמה.
                </p>
                <PolicyLinks />
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="su-name">שם תצוגה</Label>
                  <Input id="su-name" autoComplete="nickname" value={displayName} onChange={e => setDisplayName(e.target.value)} required maxLength={60} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-email">אימייל</Label>
                  <Input id="su-email" autoComplete="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-pw">סיסמה (6+ תווים)</Label>
                  <Input id="su-pw" autoComplete="new-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
                </div>
                <CommunityRules />
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "נרשם..." : "הרשמה לאתר"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>

        {returnPath === "/profile" && <section className="mt-5 text-center rounded-xl border border-border bg-card p-4">
          <h2 className="font-display font-semibold text-primary">איך יזהו אתכם במיכלכלה?</h2>
          <p className="text-sm text-muted-foreground mt-1">אפשר לעצב אווטאר עוד לפני ההרשמה.</p>
          <div className="grid grid-cols-3 mt-2">
            {([["symbol", "סמל"], ["portrait", "דמות"], ["animal", "חיה"]] as const).map(([mode, label]) =>
              <Link key={mode} to={"/avatar?pick=" + encodeAvatar(presets[mode])}
                className="flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-muted text-primary font-bold">
                <AvatarArt pick={presets[mode]} size={60} />{label}
              </Link>)}
          </div>
          <p className="text-sm text-muted-foreground">הכינוי והאווטאר יופיעו לצד תרומות שיאושרו ובכרטיס הציבורי בקהילה.</p>
        </section>}

        <div className="mt-5 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            איך הופכים לכותבים במיכלכלה?
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            כל משתמש מאומת יכול להציע ערכים ותיקונים. אחרי אישור ההצעה הראשונה מקבלים דרגת כותב חדש,
            ואחרי עשר הצעות שאושרו מקבלים דרגת כותב ותיק. פרסום ואישור עריכות נשארים בידי עורכים מורשים.
          </p>
        </div>

        <div className="mt-5 rounded-xl border border-border bg-secondary/35 p-4 text-center">
          <p className="text-sm text-foreground/85 mb-3">
            רוצים קודם לראות את כלי הכתיבה? אפשר לכתוב טיוטה ולצפות בה בלי הרשמה.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/edit?draft=1">כניסה לעורך כאורח</Link>
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            הטיוטה נשמרת במכשיר הזה. התחברות נדרשת רק לשליחה לבדיקה.
          </p>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          <Link to="/" className="hover:text-primary">← חזרה לעמוד הבית</Link>
        </p>
      </div>
    </Layout>
  );
}
