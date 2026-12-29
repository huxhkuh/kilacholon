import { useState } from "react";
import { Check, LockKeyhole, RotateCcw, Shuffle, Undo2 } from "lucide-react";
import {
  additions, avatarAllowed, colorNames, encodeAvatar, modeLabels, palettes, presets, publicName,
  requiredContributions, shuffleAvatar, styles, visibleSkinTones, type AvatarMode, type Portrait,
} from "./avatar";
import { AvatarArt } from "./AvatarArt";
import "./editor.css";

const options = { ...styles, ...additions };
type Style = keyof typeof options;
type Color = keyof typeof palettes;
type Section = {
  label: string;
  field?: Style;
  color?: Color;
  colorLabel?: string;
  details?: { field: Style; label: string }[];
};

const accessories: Section = { label: "אביזרים", field: "accessory" };
const glasses: Section = { label: "משקפיים", field: "glasses", color: "frames", colorLabel: "צבע המסגרת" };
const rim: Section = { label: "מסגרת", field: "rim" };
const ornaments: Section = { label: "עיטורים", field: "decor" };
const backdrop: Section = { label: "רקע", field: "texture", color: "background", colorLabel: "צבע הרקע" };
const sections: Record<AvatarMode, Section[]> = {
  symbol: [
    { label: "איור", field: "symbol", color: "suit", colorLabel: "צבע האיור" },
    rim, ornaments, backdrop, accessories,
  ],
  animal: [
    { label: "בחירת חיה", field: "animal", color: "hairColor", colorLabel: "צבע הפרווה" },
    { label: "כובע", field: "animalHat", color: "hatColor", colorLabel: "צבע הכובע" },
    glasses, rim, ornaments, backdrop, accessories,
  ],
  portrait: [
    { label: "כיסוי ראש", field: "hat", color: "hatColor", colorLabel: "צבע הכיסוי" },
    { label: "שיער", field: "hair", color: "hairColor", colorLabel: "צבע השיער והזקן" },
    { label: "זקן", field: "beard", color: "hairColor", colorLabel: "צבע השיער והזקן" },
    glasses,
    { label: "פנים", color: "skin", colorLabel: "גוון העור", details: [
      { label: "הבעה", field: "expression" }, { label: "מבנה", field: "shape" },
      { label: "גיל", field: "age" }, { label: "עיניים", field: "eyes" },
      { label: "גבות", field: "brows" }, { label: "אף", field: "nose" },
    ] },
    { label: "לבוש", field: "clothes", color: "suit", colorLabel: "צבע הלבוש" },
    { label: "רקע", color: "background", colorLabel: "צבע הרקע" },
    accessories,
  ],
};
const modes = Object.keys(modeLabels) as AvatarMode[];
function describe(p: Portrait) {
  const fields = sections[p.kind ?? "portrait"].flatMap(section =>
    section.details?.map(d => d.field) ?? (section.field ? [section.field] : []));
  return fields.map(field => options[field][p[field] ?? 0]).join(", ") + ", " + colorNames.background[p.background];
}

type Props = {
  initial: Portrait;
  name?: string;
  contributions?: number;
  action: string;
  onSave: (pick: Portrait) => Promise<void> | void;
  cancel?: () => void;
  error?: string;
};

export default function AvatarEditor({ initial, name, contributions = 0, action, onSave, cancel, error }: Props) {
  // Keep independent edit histories, so trying a new style never discards work.
  const [mode, setMode] = useState<AvatarMode>(initial.kind ?? "portrait");
  const [histories, setHistories] = useState<Record<AvatarMode, Portrait[]>>(() => ({
    portrait: [presets.portrait], symbol: [presets.symbol], animal: [presets.animal],
    [initial.kind ?? "portrait"]: [initial],
  }));
  const [panel, setPanel] = useState(0);
  const [detail, setDetail] = useState(0);
  const [moreTones, setMoreTones] = useState(false);
  const [busy, setBusy] = useState(false);
  const history = histories[mode];
  const pick = history[history.length - 1];
  const section = sections[mode][panel];
  const { details, color, label, colorLabel } = section;
  const field = details ? details[detail].field : section.field;
  const variants = field ? options[field] : [];
  const allowed = avatarAllowed(pick, contributions);
  const reset = initial.kind === mode || (!initial.kind && mode === "portrait") ? initial : presets[mode];
  const art = { name, contributions };
  const resetLabel = mode === "portrait" ? "חזרה לדמות ההתחלתית" : "חזרה לעיצוב ההתחלתי";

  function change(next: Portrait) {
    if (encodeAvatar(next) === encodeAvatar(pick)) return;
    setHistories(prev => ({ ...prev, [mode]: [...prev[mode].slice(-39), next] }));
  }
  async function commit() {
    if (busy || !allowed) return;
    setBusy(true);
    try { await onSave(pick); } finally { setBusy(false); }
  }

  const hiddenColor = (field === "glasses" && pick.glasses === 0)
    || (field === "animalHat" && !pick.animalHat);
  const swatches = !color ? [] : color === "skin" ? visibleSkinTones(pick.skin, moreTones) : palettes[color].map((_, i) => i);

  return <fieldset className="portrait-editor" disabled={busy} dir="rtl" aria-label="עיצוב האווטאר">
    <div role="group" aria-label="סוג האווטאר" className="portrait-modes">
      {modes.map(key => <button type="button" key={key} aria-pressed={key === mode}
        onClick={() => { if (mode !== key) { setMode(key); setPanel(0); setDetail(0); } }}>
        <AvatarArt pick={presets[key]} size={46} />
        <span>{modeLabels[key]}</span>
      </button>)}
    </div>
    <div className="portrait-stage">
      <div className="portrait-preview" role="img" aria-label={describe(pick)}>
        <AvatarArt {...art} pick={pick} size={256} />
      </div>
      <div className="portrait-tools">
        <button type="button" onClick={() => change(shuffleAvatar(mode))}><Shuffle aria-hidden="true"/>הפתיעו אותי</button>
        <button type="button" title="ביטול השינוי האחרון" aria-label="ביטול השינוי האחרון" disabled={history.length < 2}
          onClick={() => setHistories(prev => ({ ...prev, [mode]: prev[mode].slice(0, -1) }))}><Undo2 aria-hidden="true"/></button>
        <button type="button" title={resetLabel} aria-label={resetLabel}
          disabled={encodeAvatar(reset) === encodeAvatar(pick)} onClick={() => change(reset)}><RotateCcw aria-hidden="true"/></button>
      </div>
    </div>
    <div className="portrait-settings">
      <div className="portrait-categories" role="group" aria-label="מה לעצב?">
        {sections[mode].map((s, i) => <button type="button" key={s.label} aria-pressed={i === panel}
          onClick={() => { setPanel(i); setDetail(0); }}>{s.label}</button>)}
      </div>
      {details && <div className="portrait-details" role="group" aria-label="תווי הפנים">
        {details.map((d, i) => <button key={d.field} type="button" aria-pressed={i === detail}
          onClick={() => setDetail(i)}>{d.label}</button>)}
      </div>}
      {field && <div className={"portrait-grid" + (variants.length % 3 === 0 ? " portrait-six" : "")}
        role="group" aria-label={details ? details[detail].label : label}>
        {variants.map((text, i) => {
          const next = { ...pick, [field]: i };
          const locked = field === "accessory" && !avatarAllowed(next, contributions);
          return <button type="button" key={text} aria-pressed={(pick[field] ?? 0) === i}
            disabled={locked} onClick={() => change(next)}>
            <AvatarArt {...art} pick={next} size={field === "symbol" ? 54 : 62} />
            <span>{text}</span>
            {locked && <span className="portrait-lock">
              <LockKeyhole aria-hidden="true" />{requiredContributions(i) === 1 ? "אחרי אישור ראשון" : "אחרי 10 אישורים"}
            </span>}
          </button>;
        })}
      </div>}
      {field === "symbol" && pick.symbol === 8 && <p className="portrait-note">ראשי התיבות נוצרים משם התצוגה בפרופיל.</p>}
      {field === "accessory" && <p className="portrait-note">
        {contributions < 1 ? "כשתרומה ראשונה שלכם תאושר, ייפתח הכוכב הראשון."
          : contributions < 10 ? "כבר קיבלתם כוכב. אחרי 10 תרומות מאושרות ייפתח גם עיטור הזהב."
          : "כל האביזרים פתוחים לבחירה. תודה על התרומות שלכם!"}
      </p>}
      {color && !hiddenColor && <div className="portrait-colors" role="group" aria-label={colorLabel}>
        <p>{colorLabel} <span>· {colorNames[color][pick[color]]}</span>
          {color === "skin" && <button type="button" className="portrait-more-tones"
            aria-expanded={moreTones} onClick={() => setMoreTones(value => !value)}>
            {moreTones ? "פחות גוונים" : "עוד גוונים"}
          </button>}
        </p>
        <div className={!field ? "portrait-backdrops" : color === "skin" ? "portrait-tones" : color === "background" ? "portrait-paints" : ""}>
          {swatches.map(i => {
            const hex = palettes[color][i];
            const active = pick[color] === i;
            const colorName = colorNames[color][i];
            return <button type="button" aria-pressed={active} key={hex} title={colorName} aria-label={colorName}
              onClick={() => change({ ...pick, [color]: i })}>
              {field ? <span style={{ backgroundColor: hex }}>{active && <Check aria-hidden="true" />}</span>
                : <AvatarArt {...art} pick={{ ...pick, background: i }} size={62} />}
            </button>;
          })}
        </div>
      </div>}
    </div>
    <div className="portrait-bottom">
      <div className="portrait-sample">
        <span>תצוגה בדף הערך</span>
        <AvatarArt {...art} pick={pick} size={36} /><bdi>{name ? publicName(name) : "שם התצוגה שלך"}</bdi>
      </div>
      <div className="portrait-actions">
        {cancel && <button type="button" className="portrait-cancel" onClick={cancel}>ביטול</button>}
        <button type="button" className="portrait-save" disabled={!allowed} onClick={commit}>{busy ? "שומרים…" : action}</button>
      </div>
      {!allowed ? <p role="alert">האביזר הזה עדיין נעול. בחרו אביזר אחר בלשונית ״אביזרים״ כדי לשמור.</p>
        : error && <p role="alert">{error}</p>}
    </div>
  </fieldset>;
}
