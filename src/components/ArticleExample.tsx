import { useId, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import type { Calculation, Diagram, Illustration } from "@/data/illustrations/types";
import type { Entry } from "@/data/content";
import { calculate, scenarioResult, expression, formatExample, operations } from "@/lib/example-math";
import OrderExample from "./OrderExample";

function Value({ number, unit }: { number: number; unit?: string }) {
  return <bdi className="ex-number" dir={unit === "%" ? "ltr" : "rtl"}>
    <bdi dir="ltr">{formatExample(number)}</bdi>{unit && <small>{unit}</small>}
  </bdi>;
}

function Graphic({ diagram }: { diagram: Diagram }) {
  const [, kind, fields, text, unit] = diagram;
  const labels = fields.split("|");
  const values = text.split("|");
  if (kind === "bars") {
    const numbers = values.map(Number);
    const largest = Math.max(1e-12, ...numbers);
    return <dl className="ex-bars">
      {numbers.map((n,i) => <div key={i}>
        <dt>{labels[i]}</dt>
        <dd><span className="ex-track" aria-hidden="true"><span style={{width: 100 * n / largest + "%"}} /></span>
          <Value number={n} unit={unit} /></dd>
      </div>)}
    </dl>;
  }
  return <ol className={"ex-sequence ex-" + kind}>{values.map((value, i) =>
    <li key={i}>
      {kind === "flow" && i>0 && <ArrowLeft aria-hidden="true"/>}
      <span>{labels[i]}</span>
      <strong><bdi dir={/^[+−-]?[\d.,]+%$/.test(value) ? "ltr" : "rtl"}>{value}</bdi></strong>
    </li>
  )}</ol>;
}

const toNumber = (s: string) => s && s !== "." ? Number(s) : NaN;
function Operand({ label, raw, set, unit, base, positive, integer = false, fixed = false }: {
  label: string; raw: string; set: (value: string) => void; unit: string; base: number; positive: boolean; integer?: boolean; fixed?: boolean;
}) {
  const id = useId();
  const [active, setActive] = useState(false);
  const value = toNumber(raw);
  const invalid = !Number.isFinite(value) || (positive && value === 0);
  const decimals = String(base).split(".")[1]?.length ?? 0;
  const step = integer ? 1 : Math.min(10 ** (Math.floor(Math.log10(base)) - 1), decimals ? 10 ** -decimals : base);
  const fine = Number.isFinite(value) && Math.abs(value/step - Math.round(value/step)) > .000001;
  const max = Math.max(fixed ? base : unit === "%" ? Math.min(100, base * 2) : base * 2, Number.isFinite(value) ? value : 0);
  if (fixed) return <div className="ex-operand"><label><span>{label}</span><span className="ex-field ex-fixed">{base}</span></label></div>;
  return <div className="ex-operand">
    <label htmlFor={id}><span>{label}</span>
      <span className="ex-field"><input id={id} type="text" inputMode="decimal" dir="ltr"
        value={active || invalid ? raw : formatExample(value)}
        aria-invalid={invalid} aria-label={label + (unit ? " (" + unit + ")" : "")}
        onFocus={e=>{setActive(true);e.currentTarget.select()}}
        onBlur={()=>setActive(false)}
        onKeyDown={e=>{if (e.key === "Enter") e.currentTarget.blur()}}
        onChange={e=>{
          const text = e.target.value.replace(/[,\s₪%]/g, "");
          if (/^\d{0,12}(?:\.\d{0,6})?$/.test(text)) set(text);
        }} />{unit && <small>{unit}</small>}</span>
    </label>
    <input className="ci-slider" type="range" dir="ltr" min={positive ? (fine ? Math.min(value, step) : step) : 0} max={max}
      step={fine ? "any" : step}
      aria-label={label} value={invalid ? 0 : value} aria-valuetext={invalid ? "חסר ערך" : formatExample(value) + " " + unit}
      onChange={e=>set(String(Number(Number(e.target.value).toFixed(6))))}
      style={{backgroundSize: (invalid ? 0 : 100 * value / max) + "% 4px, 100% 4px"}} />
    {invalid && <small role="alert">{positive ? "יש להזין מספר גדול מאפס" : "יש להזין מספר"}</small>}
  </div>;
}

function Exercise({ data, entry }: { data: Calculation; entry: Entry }) {
  const [question, kind, fields, x, y, units = "||"] = data;
  const [a, setA] = useState(String(x)), [b, setB] = useState(String(y));
  const {value: result, warning} = scenarioResult(entry.slug, kind, toNumber(a), toNumber(b));
  const capped = result !== null && result !== calculate(kind, toNumber(a), toNumber(b));
  const changed = toNumber(a) !== x || toNumber(b) !== y;
  const labels = fields.split("|"), u = units.split("|");
  const simple = ["sum","minus","divide","times","percent"].includes(kind);
  return <>
    <div className="ex-heading"><h2 id="ex-title">{question}</h2>
      <button type="button" className="ci-subtle" onClick={()=>{setA(String(x)); setB(String(y));}}>
        <RotateCcw aria-hidden="true"/>איפוס
      </button>
    </div>
    <div className="ex-work">
      <div className="ex-parameters">
        <Operand raw={a} set={setA} label={labels[0]} base={x} integer={kind==="pairs"} fixed={entry.slug==="methods-propensity-score"} unit={u[0]} positive={kind === "change"}/>
        <span className="ex-operator" aria-hidden="true">{simple && operations[kind].sign}</span>
        <Operand raw={b} set={setB} label={labels[1]} base={y} integer={kind==="pairs"} unit={u[1]} positive={kind === "divide" || kind === "share"}/>
      </div>
      <div className="ex-result" aria-live="polite" aria-atomic="true">
        <span>{labels[2]}</span>
        {result === null ? (warning ? <span role="alert">{warning}</span> : <strong>—</strong>) : <>
          <strong><Value number={result} unit={u[2]} /></strong>
          {entry.slug === "keren-hishtalmut" ?
            <span>בשנה של הפקדות קבועות <Value number={result * 12} unit="₪"/></span> : capped ?
            <span>{result === 0 ? "הסכום לא יורד מתחת לאפס" : "עד מלוא החוב"}</span> :
            <bdi className="ex-expression" dir="ltr">{expression(kind, toNumber(a), toNumber(b))}</bdi>}
        </>}
      </div>
    </div>
    <p className="ex-note">{changed && <strong>בדוגמה המקורית · </strong>}{entry.example}</p>
  </>;
}

function isCalculation(data: Illustration): data is Calculation {
  return typeof data[3] === "number";
}

export default function ArticleExample({ entry, data }: { entry: Entry; data?: Illustration }) {
  if (!entry.example) return null;
  if (data?.[1] === "order") return <OrderExample key={entry.slug} data={data} example={entry.example}/>;
  return <section className="ci-calc ex" id="example" aria-labelledby="ex-title">
    {data && isCalculation(data) ? <Exercise key={entry.slug} data={data} entry={entry}/> :
      <><div className="ex-heading"><h2 id="ex-title">{data?.[0] ?? "איך זה נראה בפועל?"}</h2></div>
        {data && !isCalculation(data) && <Graphic diagram={data}/>}
        <p className="ex-note">{entry.example}</p></>}
  </section>;
}
