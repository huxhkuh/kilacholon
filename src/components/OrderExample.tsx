import { useId, useState } from "react";
import type { OrderIllustration } from "@/data/illustrations/types";
import "./order-example.css";

const offers = {
  buy: [{ quantity: 4, price: 100 }, { quantity: 6, price: 101 }],
  sell: [{ quantity: 4, price: 99 }, { quantity: 6, price: 98 }],
};
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
const average = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function Choices({ label, options, selected, select }: {
  label: string; options: string[]; selected: number; select: (index: number) => void;
}) {
  const name = useId();
  return <fieldset>
    <legend>{label}</legend>
    <div className="order-options">
      {options.map((option, i) => <label key={option}>
        <input type="radio" name={name} checked={selected === i} onChange={() => select(i)} />
        <bdi dir="auto">{option}</bdi>
      </label>)}
    </div>
  </fieldset>;
}

export default function OrderExample({ data, example }: { data: OrderIllustration; example: string }) {
  const [buy, setBuy] = useState(true);
  const [limited, setLimited] = useState(data[2] === "LMT");
  const [choice, setChoice] = useState(1);
  const [quantity, setQuantity] = useState(data[3]);
  const book = buy ? offers.buy : offers.sell;
  const best = book[0].price;
  const prices = [best - 1, best, best + 1];
  const limit = prices[choice];
  const fits = (price: number) => !limited || (buy ? price <= limit : price >= limit);
  // Offers are ordered from best to worst for the selected side.
  const capacity = book.reduce((sum, offer) => sum + offer.quantity, 0);
  let remaining = quantity;
  const rows = book.map(offer => {
    const filled = fits(offer.price) ? Math.min(remaining, offer.quantity) : 0;
    remaining -= filled;
    return { ...offer, filled };
  });
  const count = quantity - remaining;
  const total = rows.reduce((sum, row) => sum + row.filled * row.price, 0);
  const verb = buy ? "נקנו" : "נמכרו";
  const single = buy ? "נקנתה" : "נמכרה";

  return <section className="ci-calc ex order-demo" id="example" aria-labelledby="ex-title">
    <div className="ex-heading"><h2 id="ex-title">{data[0]}</h2><span>הדגמה בלבד</span></div>
    <div className="order-grid">
      <div className="order-controls">
        <Choices label="פעולה" options={["קנייה", "מכירה"]} selected={buy ? 0 : 1}
          select={i => { setBuy(i === 0); setChoice(1); }}/>
        <label className="order-quantity">
          <span>כמות מניות <bdi>{quantity}</bdi></span>
          <input type="range" min={1} max={capacity} value={quantity} dir="ltr" className="ci-slider"
            aria-label="כמות מניות" onChange={event => setQuantity(event.target.valueAsNumber)}
            style={{ backgroundSize: ((quantity - 1) / (capacity - 1) * 100) + "% 4px, 100% 4px" }}/>
        </label>
        <Choices label="סוג הוראה (Order Type)" options={["Market (MKT)", "Limit (LMT)"]}
          selected={limited ? 1 : 0} select={i => setLimited(i === 1)}/>
        {limited ? <Choices label={buy ? "מחיר מרבי למניה" : "מחיר מזערי למניה"}
          options={prices.map(price => dollars.format(price))} selected={choice} select={setChoice}/>
          : <p>בפקודת שוק אין שדה למחיר גבול. נסו לעבור ללימיט ולראות מה משתנה.</p>}
      </div>
      <div className="order-output" role="status" aria-atomic="true">
        <h3>{buy ? "מה המוכרים מציעים עכשיו?" : "מה הקונים מציעים עכשיו?"}</h3>
        {rows.map(({ quantity, price, filled }) => <div className="order-offer" key={price}>
          <span>{quantity} מניות ב־<bdi dir="ltr">{dollars.format(price)}</bdi> למניה</span>
          <b>{filled ? (filled === 1 ? single + " אחת" : verb + " " + filled)
            : remaining === 0 ? "הכמות הושלמה" : buy ? "מעל הגבול" : "מתחת לגבול"}</b>
        </div>)}
        <strong>{!count ? "אין ביצוע כרגע" : count === 1 ? single + " מניה אחת"
          : verb + " " + count + " מתוך " + quantity + " מניות"}</strong>
        {count > 0 && <p>{buy ? "עלות" : "תמורה"} לפני עמלות <bdi dir="ltr">{dollars.format(total)}</bdi>
          {" · "}<bdi dir="ltr">{average.format(total / count)}</bdi> בממוצע למניה</p>}
        {remaining > 0 && <p>{remaining === 1 ? "ההוראה למניה אחת" : "ההוראה ל־" + remaining + " מניות"} עדיין פתוחה בדוגמה הזו.</p>}
      </div>
    </div>
    <p className="ex-note">
      {(quantity !== data[3] || !buy || limited !== (data[2] === "LMT") || (limited && choice !== 1)) && <strong>בדוגמה המקורית · </strong>}
      {example}
    </p>
  </section>;
}
