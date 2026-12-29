import { memo, useState } from "react";
import { decodeAvatar, initialAvatar } from "./avatar";
import { AvatarArt } from "./AvatarArt";

type Props = { userId: string; avatarUrl?: string | null; name?: string | null; size?: number; contributions?: number };

// Keep photos uploaded through the previous profile editor. Never interpret
// user-supplied SVG, data URLs or arbitrary external URLs as a portrait.
function isProfilePhoto(value: string, id: string) {
  try {
    const url = new URL(value);
    return url.origin === new URL(import.meta.env.VITE_SUPABASE_URL).origin
      && url.pathname.startsWith(`/storage/v1/object/public/avatars/${id}/`);
  } catch { return false; }
}

export const UserAvatar = memo(function UserAvatar({ userId, avatarUrl, size = 36, name, contributions }: Props) {
  const [broken, setBroken] = useState<string>();
  const pick = decodeAvatar(avatarUrl);
  if (!pick && avatarUrl && broken !== avatarUrl && isProfilePhoto(avatarUrl, userId)) {
    return <img src={avatarUrl} alt="" width={size} height={size} className="block rounded-full shrink-0 object-cover"
      style={{width: size, height: size}} onError={() => setBroken(avatarUrl)} />;
  }
  return <AvatarArt pick={pick ?? initialAvatar(userId)} size={size} name={name ?? undefined} contributions={contributions} />;
});
