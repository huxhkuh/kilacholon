import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Save, LogOut, Shield, PenLine } from "lucide-react";
import { z } from "zod";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { useQueryClient } from "@tanstack/react-query";
import { updateAvatar } from "@/components/avatar/account";
import { MyContributions } from "@/components/WriterProgress";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABELS, ROLE_COLORS } from "@/hooks/useAuth";
import { toast } from "sonner";

const schema = z.object({
  display_name: z.string().trim().min(2).max(60),
  bio: z.string().max(280).optional(),
});

export default function Profile() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user, roles, loading, signOut } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [contributions, setContributions] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    document.title = "הפרופיל שלי — מיכלכלה";
    if (!loading && !user) navigate("/auth", { replace: true });
  }, [user, loading, navigate]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from("profiles").select("display_name, bio, avatar_url, contributions_count").eq("id", userId).single().then(({ data }) => {
      if (active && data) {
        setDisplayName(data.display_name);
        setBio(data.bio ?? "");
        setAvatarUrl(data.avatar_url);
        setContributions(data.contributions_count);
      }
    });
    return () => { active = false; };
  }, [userId]);

  async function save() {
    if (!user) return;
    const parsed = schema.safeParse({ display_name: displayName, bio });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      display_name: parsed.data.display_name,
      bio: parsed.data.bio ?? "",
    }).eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      void client.invalidateQueries({ queryKey: ["account-avatar", userId] });
      void client.invalidateQueries({ queryKey: ["article-contributors"] });
      void client.invalidateQueries({ queryKey: ["community-profiles"] });
      void client.invalidateQueries({ queryKey: ["writer-profile"] });
      toast.success("הפרופיל נשמר");
    }
  }

  async function uploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    if (!user || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("יש לבחור תמונת JPG, PNG או WebP"); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("קובץ גדול מ-2MB"); return; }
    setUploading(true);
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type];
    const path = `${user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (upErr) { setUploading(false); toast.error(upErr.message); return; }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const url = `${data.publicUrl}?v=${Date.now()}`;
    try { await updateAvatar(client, user.id, url); }
    catch { setUploading(false); toast.error("התמונה הועלתה אך עדכון הפרופיל נכשל"); return; }
    setAvatarUrl(url);
    setUploading(false);
    toast.success("התמונה עודכנה");
  }

  if (loading || !user) return <Layout><div className="container py-20 text-center text-muted-foreground">טוען...</div></Layout>;

  const veteran = roles.includes("veteran_writer") || contributions >= 10;
  const started = roles.includes("new_writer") || contributions >= 1;
  const writerLevel = veteran
    ? "כותב ותיק"
    : started
      ? "כותב חדש"
      : "כותב מתחיל";
  const nextThreshold = veteran ? null : started ? 10 : 1;
  const trustProgress = nextThreshold ? Math.min(100, (contributions / nextThreshold) * 100) : 100;

  return (
    <Layout>
      <div className="container max-w-3xl py-12">
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div className="bg-gradient-hero h-16 sm:h-24" />
          <div className="px-5 md:px-10 pb-10 -mt-10">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-5 mb-4">
              <div className="relative shrink-0">
                <Link to="/avatar" aria-label="עריכת האווטאר שלי" className="block rounded-full border-4 border-card shadow-md">
                  <UserAvatar userId={user.id} avatarUrl={avatarUrl} contributions={contributions} name={displayName} size={96} />
                </Link>
                <label title="העלאת תמונת פרופיל" className="absolute bottom-1 right-1 h-9 w-9 focus-within:ring-2 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer hover:bg-primary/90 shadow-md">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" className="sr-only" aria-label="העלאת תמונת פרופיל" onChange={uploadAvatar} disabled={uploading} />
                </label>
              </div>
              <div className="min-w-0 max-w-full text-center sm:text-start sm:flex-1 sm:pt-12 [overflow-wrap:anywhere]">
                <h1 className="heading-display text-2xl text-primary mb-1">{displayName || "פרופיל"}</h1>
                <p className="text-sm text-muted-foreground"><bdi>{user.email}</bdi></p>
              </div>
            </div>

            <div className="mb-7 text-center sm:text-start">
              <Link to="/avatar" className="font-bold text-primary underline underline-offset-4">עיצוב האווטאר שלי</Link>
              <p className="mt-1 text-muted-foreground">האווטאר ושם התצוגה גלויים בדיונים, בערכים שתרמתם להם ובכרטיס הציבורי בקהילה. אפשר להשתמש בכינוי.</p>
            </div>

            {/* Roles */}
            <div className="mb-6">
              <Label className="mb-2 block flex items-center gap-1.5"><Shield className="h-4 w-4 text-gold" /> דרגות</Label>
              <div className="flex flex-wrap gap-1.5">
                {roles.length === 0 && <span className="text-sm text-muted-foreground">טוען...</span>}
                {roles.map(r => (
                  <span key={r} className={`text-xs px-2.5 py-1 rounded-full font-medium ${ROLE_COLORS[r]}`}>{ROLE_LABELS[r]}</span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-secondary/25 p-5 mb-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <PenLine className="h-4 w-4 text-primary" />
                  הצעות שאושרו <strong className="text-primary">{contributions}</strong>
                </div>
                <span className="text-sm text-primary font-medium">{writerLevel}</span>
              </div>
              <Progress value={trustProgress} className="h-2 mb-3" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                {nextThreshold
                  ? nextThreshold === 1 ? "ההצעה הראשונה שתאושר תקדם אתכם לדרגת כותב חדש." : "אחרי עשר הצעות שיאושרו תעברו לדרגת כותב ותיק."
                  : "הגעתם לדרגת כותב ותיק. הרשאת אישור תוכן ניתנת בנפרד על ידי מנהל."}
              </p>
            </div>

            <MyContributions id={user.id} />
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="dn">שם תצוגה</Label>
                <Input id="dn" value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={60} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">עליי בקצרה</Label>
                <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} maxLength={280} rows={3} placeholder="כמה מילים על עצמכם..." />
                <div className="text-xs text-muted-foreground text-left">{bio.length}/280</div>
              </div>

              <div className="flex justify-between pt-4 border-t">
                <Button variant="outline" onClick={signOut}><LogOut className="h-4 w-4" /> התנתקות</Button>
                <Button onClick={save} disabled={saving}><Save className="h-4 w-4" /> {saving ? "שומר..." : "שמירה"}</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
