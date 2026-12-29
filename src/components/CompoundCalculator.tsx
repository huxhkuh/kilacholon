import { useId, useState } from "react";
import { ChevronDown, Plus, RotateCcw, Table2, X } from "lucide-react";
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compoundSeries, defaultScenario, type Scenario } from "@/lib/compound-interest";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const money = (value: number) => <bdi className="ci-money">{fmt.format(value)} <span>₪</span></bdi>;
const duration = (year: number) => year === 1 ? "שנה" : year === 2 ? "שנתיים" : year < 11 ? `${year} שנים` : `${year} שנה`;
const labels = {
  initial: { name: "סכום התחלתי", min: 0, max: 500000, step: 1000, unit: "₪", description: "שקלים" },
  monthly: { name: "הפקדה חודשית", min: 0, max: 10000, step: 50, unit: "₪", description: "שקלים" },
  rate: { name: "ריבית שנתית", min: 0, max: 15, step: 0.1, unit: "%", description: "אחוזים" },
  years: { name: "תקופת החיסכון", min: 1, max: 40, step: 1, unit: "שנים", description: "שנים" },
};

function Parameter({ field, value, change }: {
  field: keyof Scenario; value: number; change: (n: number) => void;
}) {
  const { name, min, max, step, unit, description } = labels[field];
  const [draft, setDraft] = useState<string>();
  const id = useId();
  const normalize = (text: string) => Math.min(max, Math.max(min, field === "rate"
    ? Math.round(Number(text) * 10) / 10 : Math.round(Number(text))));
  const amount = field === "monthly" || field === "initial";
  const typed = draft === undefined ? String(value) : draft;
  const formatted = draft === undefined && amount ? fmt.format(value) : typed;
  const rangeText = field === "years" ? duration(value) : `${value} ${description}`;
  // Fine-grained amounts can be entered directly, independent of the coarse slider.
  const invalid = draft !== undefined && !!draft && (Number(typed) > max || Number(typed) < min);
  return <div className="ci-parameter">
    <div className="ci-field-row">
      <label htmlFor={id}>{name}</label>
      <span className="ci-value">
        <input id={id} type="text" dir="ltr" inputMode={field === "rate" ? "decimal" : "numeric"}
          aria-label={name + " ב" + description} aria-invalid={invalid} value={formatted}
          style={{ width: Math.max(2, formatted.length + .5) + "ch" }}
          onFocus={event => { setDraft(String(value)); event.currentTarget.select(); }}
          onChange={event => {
            const raw = event.target.value.replace(/[,\s₪%]/g, "");
            if (!(field === "rate" ? /^\d{0,3}(?:\.\d?)?$/ : /^\d{0,7}$/).test(raw)) return;
            setDraft(raw);
            if (raw && raw !== ".") change(normalize(raw));
          }}
          onBlur={() => setDraft(undefined)}
          onKeyDown={event => {
            if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
            if (["ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              const next = normalize(String(value + (event.key === "ArrowUp" ? step : -step)));
              change(next); setDraft(String(next));
            }
          }}/>
        <span aria-hidden="true">{field === "years" && value === 1 ? "שנה" : unit}</span>
      </span>
    </div>
    {invalid && <small role="alert">הטווח הוא מ־{min} עד {fmt.format(max)}. החישוב נעצר בגבול הטווח.</small>}
    <input className="ci-slider" dir="ltr" type="range" min={min} max={max}
      step={amount && value % step ? 1 : step} value={value} aria-label={name} aria-valuetext={rangeText}
      onChange={event => change(Number(event.target.value))}
      style={{ backgroundSize: `${100 * (value - min) / (max - min)}% 4px, 100% 4px` }}/>
  </div>;
}

type Point = ReturnType<typeof compoundSeries>[number];

const scaleAmount = (n: number) => n >= 1000000
  ? Number((n / 1000000).toFixed(2)) + "M" : n >= 1000 ? Number((n / 1000).toFixed(1)) + "K" : fmt.format(n);

function balanceTip(point?: Point) {
  if (!point) return null;
  return <div dir="rtl" className="ci-tip">
    <strong>{point.year ? 'אחרי ' + duration(point.year) : "בתחילת החיסכון"}</strong>
    <div>הפקדות {money(point.deposits)}</div><div>ריבית {money(point.interest)}</div>
    <div>סה״כ {money(point.total)}</div>
  </div>;
}

function GrowthChart({ points }: { points: Point[] }) {
  const years = points.length - 1;
  const total = points[years].total;
  const interval = years <= 5 ? 1 : Math.ceil(years / 5);
  const ticks = points.filter(p => p.year % interval === 0 && years - p.year >= interval * .7).map(p => p.year);
  const key = useId().replace(/:/g, "");
  return <div className="ci-plot" dir="ltr" role="img" aria-label="הסכום המצטבר לעומת סך ההפקדות בשקלים לאורך השנים. הנתונים בטבלה שמתחת למחשבון.">
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <AreaChart data={points} margin={{ top: 9, right: 13, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={key + "yield"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dc8955" stopOpacity={.36} />
            <stop offset="100%" stopColor="#f8d8bb" stopOpacity={.15} />
          </linearGradient>
          <linearGradient id={key + "capital"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c1d1e2" /><stop offset="100%" stopColor="#f6f9fd" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#dfe4ea" strokeDasharray="3 5" />
        <XAxis dataKey="year" type="number" domain={[0,years]} ticks={[...ticks,years]} axisLine={{stroke:"#c9d2dd"}}
          tickLine={false} tickMargin={8} tick={{ fontSize: 12, fill: "#536278" }} />
        <YAxis width={46} axisLine={false} tickLine={false} tickCount={5} domain={[0, total > 0 ? "auto" : 100]}
          tickFormatter={scaleAmount} tick={{fontSize:12,fill:"#536278"}} />
        <Tooltip animationDuration={0} cursor={{stroke:"#7e8da3",strokeDasharray:"3 4"}}
          content={({active, payload}) => active ? balanceTip(payload?.[0]?.payload) : null} />
        <Area dataKey="total" type="monotone" stroke="#ba5a24" strokeWidth={3}
          fill={`url(#${key}yield)`} fillOpacity={1} isAnimationActive={false} activeDot={{r:4}}
          dot={({cx, cy, index}) => index === years
            ? <circle key={index} cx={cx} cy={cy} r={5} fill="#ba5a24" stroke="#fff" strokeWidth={2}/> : <g key={index} />} />
        <Area dataKey="deposits" type="linear" stroke="#163f72" strokeWidth={2.2} strokeDasharray="5 4"
          fill={`url(#${key}capital)`} fillOpacity={1} isAnimationActive={false} activeDot={{r:4}} />
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}

export default function CompoundCalculator() {
  const [scenario, update] = useState<Scenario>(defaultScenario);
  const [initialVisible, setInitialVisible] = useState(false);
  const points = compoundSeries(scenario);
  const result = points[scenario.years];
  const parameter = (field: keyof Scenario) => <Parameter key={field} field={field} value={scenario[field]}
    change={value => update(old => ({ ...old, [field]: value }))} />;
  return <section id="example" aria-labelledby="ci-title" className="ci-calc">
    <div className="ci-playground">
      <div className="ci-inputs">
        <div className="ci-field-row ci-calc-heading">
          <h2 id="ci-title">כמה כסף יצטבר?</h2>
          <button type="button" className="ci-subtle" title="חזרה לדוגמה המקורית"
            onClick={() => {update(defaultScenario); setInitialVisible(false);}}><RotateCcw/>איפוס</button>
        </div>
        {parameter("monthly")}
        {parameter("years")}
        {parameter("rate")}
        {initialVisible && parameter("initial")}
        <button type="button" className="ci-add" aria-expanded={initialVisible}
          onClick={() => {
            if (initialVisible) update(old=>({...old, initial:0}));
            setInitialVisible(!initialVisible);
          }}>{initialVisible ? <><X/>הסרת הסכום ההתחלתי</> : <><Plus/>הוספת סכום התחלתי</>}</button>
      </div>
      <div className="ci-output">
        <div className="ci-totals" aria-live="polite" aria-atomic="true">
          <div className="ci-total">
            <span>סכום מצטבר אחרי {duration(scenario.years)}</span>
            <strong>{money(result.total)}</strong>
          </div>
          <div className="ci-split">
            <div><span>הפקדות</span>{money(result.deposits)}</div>
            <div><span>ריבית שנצברה</span>{money(result.interest)}</div>
          </div>
        </div>
        <GrowthChart points={points}/>
        <div className="ci-key"><span>סכום מצטבר</span><span>סך ההפקדות</span><span>שנים</span></div>
      </div>
    </div>
    <div className="ci-notes">
      <p>ההפקדה בסוף החודש. הריבית השנתית הנומינלית קבועה ומחושבת מדי חודש. החישוב להמחשה בלבד, ללא מס, דמי ניהול או אינפלציה. <a className="underline" href="#sources">מקורות ושיטות חישוב</a></p>
      <details>
        <summary><Table2 />פירוט לפי שנה<ChevronDown /></summary>
        <div className="ci-rows" role="region" aria-label="נתונים לפי שנה" tabIndex={0}>
          <table>
            <caption>סכומים בשקלים, בעיגול לשקל הקרוב</caption>
            <thead><tr><th scope="col">שנה</th><th scope="col">הפקדות</th><th scope="col">ריבית</th><th scope="col">סה״כ</th></tr></thead>
            <tbody>{points.map(p => <tr key={p.year}><th scope="row">{p.year}</th>
              {[p.deposits, p.interest, p.total].map((n,i)=><td key={i}><bdi>{fmt.format(n)}</bdi></td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  </section>;
}
