import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import AvatarEditor from "@/components/avatar/AvatarEditor";
import { decodeAvatar, encodeAvatar, presets, avatarAllowed, initialAvatar, type Portrait } from "@/components/avatar/avatar";
import { updateAvatar, useAccountAvatar } from "@/components/avatar/account";
import { useAuth } from "@/hooks/useAuth";

export default function AvatarPage() {
  const { user, loading } = useAuth();
  const account = useAccountAvatar(user?.id ?? "");
  const navigate = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const draft = decodeAvatar(params.get("pick"));
  const saved = decodeAvatar(account.data?.avatar_url);
  const initial = draft ?? saved ?? (user ? initialAvatar(user.id) : presets.symbol);
  const isPhoto = !!account.data?.avatar_url && !saved;
  const back = user ? "/profile" : "/";

  async function save(pick: Portrait) {
    const recipe = encodeAvatar(pick);
    if (!user) {
      // Only the chosen style indices travel with the email confirmation link.
      // Returning to the editor still requires an explicit save.
      navigate("/auth?returnTo=" + encodeURIComponent("/avatar?pick=" + recipe));
      return;
    }
    if (!avatarAllowed(pick, account.data?.contributions_count ?? 0)) {
      setError("הסיכה הזו תיפתח אחרי אישור תרומות נוספות. אפשר לבחור סיכה אחרת.");
      return;
    }
    setError("");
    try {
      await updateAvatar(client, user.id, recipe);
    } catch {
      setError("השמירה לא הצליחה. הבחירות נשארו כאן ואפשר לנסות שוב.");
      return;
    }
    toast.success("האווטאר נשמר בפרופיל");
    navigate("/profile", { replace: true });
  }

  return <Layout>
    <div className="portrait-shell">
      <header className="portrait-head">
        <h1>האווטאר שלי<span aria-hidden="true">.</span></h1>
        <p>כשתרומה שלכם תאושר, האווטאר ושם התצוגה שלכם יופיעו בראש הערך. תמיד אפשר לחזור ולשנות.</p>
      </header>
      {loading || (user && account.isPending) ? <p role="status">טוענים את האווטאר…</p>
        : user && !account.data && account.isError ? <div role="alert">
          <p>לא הצלחנו לטעון את הפרופיל.</p>
          <button type="button" className="underline py-3" onClick={() => void account.refetch()}>ניסיון נוסף</button>
        </div> : <>
          {isPhoto && <p className="mb-4">בשמירה, האווטאר יחליף את תמונת הפרופיל שיש לכם עכשיו.</p>}
          <AvatarEditor key={(user?.id ?? "guest") + params.get("pick")} initial={initial} contributions={account.data?.contributions_count} name={account.data?.display_name} error={error}
            action={user ? "שמירה בפרופיל" : "כניסה לשמירת האווטאר"} onSave={save} cancel={() => navigate(back)} />
          {!user && <p className="mt-4 text-base text-muted-foreground">אפשר להתנסות בלי הרשמה. אחרי הכניסה תחזרו לכאן כדי לאשר את הבחירה.</p>}
          {user && <Link className="mt-5 inline-block underline underline-offset-4" to="/profile">שינוי שם התצוגה בפרופיל</Link>}
        </>}
    </div>
  </Layout>;
}
