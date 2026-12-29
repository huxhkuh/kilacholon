// A compact recipe fits in profiles.avatar_url alongside legacy profile photos.
// The order of choices is part of v1. Append choices, never reorder them.
export const styles = {
  hat: ["כיפת קטיפה", "כיפה סרוגה", "כיפה גדולה", "כובע קנייטש", "כובע עגול", "שטריימל"],
  hair: ["שביל בצד", "תלתלים", "קצוץ", "פאות", "שיער דליל", "בלורית"],
  beard: ["ללא זקן", "זיפים", "זקן קצר", "זקן עגול", "זקן ארוך", "זקן מחודד", "שפם", "זקנקן"],
  glasses: ["ללא משקפיים", "עגולים", "מלבניים", "חצי מסגרת", "מרובעים", "סגלגלים"],
  expression: ["חיוך", "צחוק", "חיוך רחב", "קריצה", "רגוע", "מופתע"],
  clothes: ["חליפה ועניבה", "חולצה מכופתרת", "אפודה", "סוודר", "חליפה פתוחה", "פפיון"],
};

export const palettes = {
  skin: ["#ffdfbf", "#fac69b", "#edae79", "#d58b5e", "#b9734e", "#965639", "#764531", "#58322a",
    "#ffe8d7", "#fbd3bf", "#efc6a6"],
  hairColor: ["#26232a", "#413033", "#634036", "#875036", "#b45b31", "#cb8a48", "#d3a76b", "#736968", "#9c9691", "#ece7dc"],
  hatColor: ["#20202b", "#283c5a", "#4e4a52", "#664536", "#52665d", "#7b3644", "#3f6797", "#8b6b48", "#c6a77e", "#f3e8d7"],
  frames: ["#202433", "#704638", "#975124", "#285780", "#716b6a", "#0e716a", "#86324c", "#7a559b", "#b78334", "#c4c5cc"],
  suit: ["#202433", "#2b4669", "#435872", "#453d4d", "#5e463b", "#326260", "#7c3340", "#565081", "#a36c40", "#c0b7a5"],
  background: ["#ffcb79", "#a3d9d1", "#bed8fb", "#f6afa4", "#d4c5ed", "#bcddaa", "#ffdfa7", "#a3b8d8", "#feeecf", "#c2eaf4", "#eac5ad", "#e4e7ef", "#ee8d57", "#54aa9e", "#7389bb", "#bb7c91"],
};
export const colorNames: Record<keyof typeof palettes, string[]> = {
  skin: ["אפרסק בהיר", "אפרסק", "דבש", "קרמל", "ענבר", "אגוז", "קקאו", "ערמון כהה",
    "פנינה", "ורדרד", "חול בהיר"],
  hairColor: ["שחור", "חום כהה", "אגוז", "ערמוני", "נחושת", "דבש", "בלונד", "אפור כהה", "אפור", "לבן"],
  hatColor: ["שחור", "כחול כהה", "פחם", "חום", "זית", "יין", "כחול", "חום בהיר", "חול", "שמנת"],
  frames: ["שחור", "חום", "נחושת", "כחול", "אפור", "טורקיז", "יין", "סגול", "זהב", "כסף"],
  suit: ["שחור", "כחול כהה", "כחול אפור", "סגול כהה", "חום", "ירוק", "בורדו", "אינדיגו", "קאמל", "בז׳"],
  background: ["מנגו", "מנטה", "תכלת", "אלמוג", "לילך", "פיסטוק", "משמש", "כחול מעושן", "וניל", "שמיים", "חול", "אפור פנינה", "כתום", "טורקיז", "כחול", "ורוד עתיק"],
};
// Order swatches separately from the permanent numbers in saved portraits.
const lightToMedium = [8, 0, 9, 10, 1, 2];
const skinSwatches = [...lightToMedium, 3, 5];
const fullRange = [...lightToMedium, 3, 4, 5, 6, 7];
export function visibleSkinTones(selected: number, expanded: boolean) {
  if (expanded) return fullRange;
  // Always include the current choice, even for older saved portraits.
  return skinSwatches.includes(selected) ? skinSwatches : [...lightToMedium, 3, selected];
}
export const additions = {
  animal: ["ינשוף", "שועל", "דוב", "חתול", "ארנב", "אריה"],
  animalHat: ["ללא כובע", "כובע צמר", "כובע עגול", "כובע מצחייה", "כובע צילינדר", "ברט"],
  symbol: ["נוצה", "ספר פתוח", "פרפר", "ציפור", "עץ", "יהלום", "מגדלור", "ינשוף", "ראשי תיבות"],
  texture: ["אחיד", "מעבר צבע", "נקודות", "גלים"],
  rim: ["ללא מסגרת", "דקה", "זהב", "מעוטרת"],
  decor: ["ללא עיטור", "ענפים", "כוכבים", "ניצוצות"],
  accessory: ["ללא אביזר", "ספר", "עט", "מחשבון", "כוכב ראשון", "עיטור זהב"],
  shape: ["קלאסי", "עגול", "צר", "מרובע"],
  age: ["בוגר", "צעיר", "מבוגר", "ותיק"],
  eyes: ["טבעיות", "גדולות", "שקדיות", "צרות"],
  nose: ["קלאסי", "עדין", "רחב", "ישר"],
  brows: ["טבעיות", "ישרות", "קמורות", "עבות"],
};
export const modeLabels = { symbol: "סמל", animal: "חיה", portrait: "דמות" };
export type AvatarMode = keyof typeof modeLabels;
const legacy = { ...styles, ...palettes };
const oldFields = Object.keys(legacy) as (keyof typeof legacy)[];
const choices = { ...legacy, ...additions };
type Field = keyof typeof choices;
export type Portrait = Record<keyof typeof legacy, number> &
  Partial<Record<keyof typeof additions, number>> & { kind?: AvatarMode };

export const example: Portrait = {
  hat: 0, hair: 0, beard: 2, glasses: 1, expression: 0, clothes: 0,
  skin: 1, hairColor: 2, hatColor: 0, frames: 0, suit: 1, background: 0,
};
export const presets: Record<AvatarMode, Portrait> = {
  portrait: example,
  symbol: { ...example, kind: "symbol", symbol: 0, suit: 1, texture: 1, rim: 2, decor: 3, background: 6, accessory: 0 },
  animal: { ...example, kind: "animal", animal: 0, animalHat: 0, texture: 1, rim: 0, decor: 3, background: 1, accessory: 0 },
};

// All serialized indices are bounded single hex digits. No names or other
// arbitrary text are stored in the recipe or passed through sign-in links.
const fields: Record<AvatarMode, Field[]> = {
  portrait: [...oldFields, "shape", "age", "eyes", "nose", "brows", "accessory"],
  symbol: ["symbol", "suit", "texture", "rim", "decor", "background", "accessory"],
  animal: ["animal", "animalHat", "hairColor", "hatColor", "glasses", "frames", "texture", "rim", "decor", "background", "accessory"],
};
const oldPrefix = "michlchala:v1:";
const prefixes = { portrait: "michlchala:v2:p", animal: "michlchala:v2:a", symbol: "michlchala:v2:s" };
const modes = Object.keys(prefixes) as AvatarMode[];

export function encodeAvatar(pick: Portrait) {
  const mode = pick.kind ?? "portrait";
  const original = mode === "portrait" && fields.portrait.slice(oldFields.length).every(k => !pick[k]);
  return (original ? oldPrefix : prefixes[mode]) +
    (original ? oldFields : fields[mode]).map(key => (pick[key] ?? 0).toString(16)).join("");
}

export function decodeAvatar(value?: string | null): Portrait | null {
  if (!value || typeof value !== "string") return null;
  const original = value.startsWith(oldPrefix);
  const mode = original ? "portrait" : modes.find(m => value.startsWith(prefixes[m]));
  if (!mode) return null;
  const keys = original ? oldFields : fields[mode];
  const body = value.slice((original ? oldPrefix : prefixes[mode]).length);
  if (body.length !== keys.length || !/^[a-f0-9]+$/.test(body)) return null;
  const pick = { ...presets[mode] };
  for (const [i, key] of keys.entries()) {
    const n = parseInt(body[i], 16);
    if (n >= choices[key].length) return null;
    pick[key] = n;
  }
  return pick;
}

export function requiredContributions(accessory = 0) {
  return accessory === 5 ? 10 : accessory === 4 ? 1 : 0;
}

export function avatarAllowed(pick: Portrait, contributions: number) {
  const required = requiredContributions(pick.accessory);
  return !required || contributions >= required;
}

export function randomAvatar(random: () => number = Math.random): Portrait {
  const pick = { ...example };
  for (const k of oldFields) {
    const value = random();
    // Six light-to-medium shades make up most automatic portraits. Reuse
    // the same random draw so other features of seeded profiles stay stable.
    if (k === "skin") {
      pick.skin = value < .9 ? lightToMedium[Math.floor(value / .9 * lightToMedium.length)] : (value < .97 ? 3 : 5);
    } else pick[k] = Math.floor(value * choices[k].length);
  }
  // Neutral hats and frames keep the face legible against saturated backgrounds.
  pick.hatColor = Math.floor(random() * 4);
  pick.frames = Math.floor(random() * 5);
  return pick;
}
export function shuffleAvatar(mode: AvatarMode, random: () => number = Math.random): Portrait {
  const pick = mode === "portrait" ? randomAvatar(random) : { ...presets[mode] };
  const keys = mode === "portrait" ? fields.portrait.slice(oldFields.length) : fields[mode];
  for (const key of keys) {
    // Initials and pins are deliberate choices. Keep generated avatars uncluttered.
    if (key === "accessory") continue;
    const count = key === "symbol" ? 8 : choices[key].length;
    pick[key] = Math.floor(random() * count);
  }
  return pick;
}

export function initialAvatar(id: string) {
  let seed = 1;
  for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return shuffleAvatar("symbol", () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
}
export function publicName(name?: string | null) {
  const text = name?.trim();
  return text && !text.includes("@") ? text : "כותב";
}
