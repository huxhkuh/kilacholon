import { useState } from "react";
import { Check, RotateCcw, Shuffle, Undo2 } from "lucide-react";
import { colorNames, encodeAvatar, palettes, publicName, randomAvatar, styles, visibleSkinTones, type Portrait } from "./avatar";
import { PortraitArt } from "./PortraitArt";
import "./editor.css";

type Style = keyof typeof styles;
type Color = keyof typeof palettes;
type Section = { label: string; field?: Style; color: Color; colorLabel: string };
const sections: Section[] = [
  { label: "כיסוי ראש", field: "hat", color: "hatColor", colorLabel: "צבע הכיסוי" },
  { label: "שיער", field: "hair", color: "hairColor", colorLabel: "צבע השיער והזקן" },
  { label: "זקן", field: "beard", color: "hairColor", colorLabel: "צבע השיער והזקן" },
  { label: "משקפיים", field: "glasses", color: "frames", colorLabel: "צבע המסגרת" },
  { label: "פנים", field: "expression", color: "skin", colorLabel: "גוון העור" },
  { label: "לבוש", field: "clothes", color: "suit", colorLabel: "צבע הלבוש" },
  { label: "רקע", color: "background", colorLabel: "צבע הרקע" },
];

type Props = {
  initial: Portrait;
  name?: string;
  action: string;
  onSave: (pick: Portrait) => Promise<void> | void;
  cancel?: () => void;
  error?: string;
};

export default function AvatarEditor({ initial, name, action, onSave, cancel, error }: Props) {
  const [section, setSection] = useState(sections[0]);
  const [history, setHistory] = useState([initial]);
  const [moreTones, setMoreTones] = useState(false);
  const [busy, setBusy] = useState(false);
  const pick = history[history.length - 1];
  const { field, color, label, colorLabel } = section;
  function change(next: Portrait) {
    if (encodeAvatar(next) !== encodeAvatar(pick)) setHistory(prev => [...prev.slice(-39), next]);
  }
  async function commit() {
    if (busy) return;
    setBusy(true);
    try { await onSave(pick); } finally { setBusy(false); }
  }
  const lostColor = field === "glasses" && pick.glasses === 0;
  const swatches = color === "skin" ? visibleSkinTones(pick.skin, moreTones) : palettes[color].map((_, i) => i);
  return <fieldset className="portrait-editor" disabled={busy} dir="rtl" aria-label="עיצוב האווטאר">
    <div className="portrait-stage">
      <div className="portrait-preview" role="img" aria-label={(Object.keys(styles) as Style[]).map(k => styles[k][pick[k]]).join(", ")}>
        <PortraitArt pick={pick} size={256} />
      </div>
      <div className="portrait-tools">
        <button type="button" onClick={() => change(randomAvatar())}><Shuffle aria-hidden="true"/>הפתיעו אותי</button>
        <button type="button" title="ביטול השינוי האחרון" aria-label="ביטול השינוי האחרון" disabled={history.length < 2}
          onClick={() => setHistory(prev => prev.slice(0, -1))}><Undo2 aria-hidden="true"/></button>
        <button type="button" title="חזרה לדמות ההתחלתית" aria-label="חזרה לדמות ההתחלתית"
          disabled={encodeAvatar(initial) === encodeAvatar(pick)} onClick={() => change(initial)}><RotateCcw aria-hidden="true"/></button>
      </div>
    </div>
    <div className="portrait-settings">
      <div className="portrait-categories" role="group" aria-label="מה לעצב?">
        {sections.map(s => <button type="button" key={s.label} aria-pressed={s === section}
          onClick={() => setSection(s)}>{s.label}</button>)}
      </div>
      {field && <div className={styles[field].length === 6 ? "portrait-grid portrait-six" : "portrait-grid"} role="group" aria-label={label}>
        {styles[field].map((text, i) => <button type="button" key={text} aria-pressed={pick[field] === i}
          onClick={() => change({ ...pick, [field]: i })}>
          <PortraitArt pick={{ ...pick, [field]: i }} size={62} />
          <span>{text}</span>
        </button>)}
      </div>}
      {!lostColor && <div className="portrait-colors" role="group" aria-label={colorLabel}>
        <p>{colorLabel} <span>· {colorNames[color][pick[color]]}</span>
          {color === "skin" && <button type="button" className="portrait-more-tones"
            aria-expanded={moreTones} onClick={() => setMoreTones(value => !value)}>
            {moreTones ? "פחות גוונים" : "עוד גוונים"}
          </button>}
        </p>
        <div className={!field ? "portrait-backdrops" : color === "skin" ? "portrait-tones" : ""}>
          {swatches.map(i => {
            const hex = palettes[color][i];
            const active = pick[color] === i;
            const colorName = colorNames[color][i];
            return <button type="button" aria-pressed={active} key={hex} title={colorName} aria-label={colorName}
              onClick={() => change({ ...pick, [color]: i })}>
              {field ? <span style={{ backgroundColor: hex }}>{active && <Check aria-hidden="true" />}</span>
                : <PortraitArt pick={{ ...pick, background: i }} size={62} />}
            </button>;
          })}
        </div>
      </div>}
    </div>
    <div className="portrait-bottom">
      <div className="portrait-sample">
        <span>תצוגה בדף הערך</span>
        <PortraitArt pick={pick} size={36} /><bdi>{name ? publicName(name) : "שם התצוגה שלך"}</bdi>
      </div>
      <div className="portrait-actions">
        {cancel && <button type="button" className="portrait-cancel" onClick={cancel}>ביטול</button>}
        <button type="button" className="portrait-save" onClick={commit}>{busy ? "שומרים…" : action}</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  </fieldset>;
}
