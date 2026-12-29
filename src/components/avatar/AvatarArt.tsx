import { BookOpen, Calculator, Medal, PenLine, Star } from "lucide-react";
import { AnimalArt } from "./AnimalArt";
import { PortraitArt } from "./PortraitArt";
import { SymbolArt } from "./SymbolArt";
import { avatarAllowed, type Portrait } from "./avatar";

type Props = { pick: Portrait; size?: number; name?: string; contributions?: number };
const pins = [null, BookOpen, PenLine, Calculator, Star, Medal];
const shades = ["", "#163e6b", "#00675c", "#804936", "#125089", "#8b4a12"];

export function AvatarArt({ pick, size = 128, name, contributions = 0 }: Props) {
  const art = pick.kind === "animal" ? <AnimalArt pick={pick} size={size} name={name} />
    : pick.kind === "symbol" ? <SymbolArt pick={pick} size={size} name={name} />
    : <PortraitArt pick={pick} size={size} />;
  const pin = pick.accessory ?? 0;
  const Icon = pins[pin];
  if (!Icon || !avatarAllowed(pick, contributions)) return art;
  const gold = pin >= 4;
  return <span className="avatar-with-pin" aria-hidden="true" style={{ display: "block", flexShrink: 0, position: "relative", width: `min(100%, ${size}px)` }}>
    {art}
    <svg viewBox="0 0 40 40" style={{ position: "absolute", left: 0, bottom: 0, width: size <= 40 ? "43%" : "31%", height: "auto" }}>
      <circle cx="20" cy="20" r="18.25" fill={shades[pin]} stroke={gold ? "#f7cb76" : "white"} strokeWidth="3.5"/>
      <Icon x="9" y="9" width="22" height="22" color={gold ? "#ffe393" : "white"}
        style={{width: 22, height: 22}} fill={pin === 4 ? "#ffdb72" : "none"} strokeWidth={size <= 40 ? 2.8 : 2}/>
    </svg>
  </span>;
}
