import { useId } from "react";
import { palettes, type Portrait } from "./avatar";
import { Ornament, Pair } from "./Ornament";
import { mix } from "./paint";

type Art = { base: string; shade: string; light: string; color: string; gold: string; small: boolean };
const paper = "#fff8e4";
const copper = "#aa5320";

function Feather({ base, shade, light, gold, small }: Art) {
  return <>
    <path fill={base} stroke={shade} strokeWidth="1.1" d="M37 91C30 74 35 59 47 46L47 57L51 42Q64 27 80 25L76 31Q85 23 103 21C101 43 91 60 82 66L69 70L77 71Q71 78 59 81L66 82Q54 91 37 91Z"/>
    <path fill={shade} opacity=".7" d="M37 91Q71 48 103 21C99 46 91 59 82 66L69 70L77 71Q71 78 59 81L66 82Q54 91 37 91Z"/>
    <path fill={light} d="M51 60Q52 44 66 34L62 42L68 37Q58 49 51 60M39 77Q37 66 44 54Q40 69 42 70Z"/>
    {!small && <g stroke={light} strokeWidth="1.05" opacity=".85">
      <path d="M45 76L46 63M51 69L54 59M65 53L71 38M75 41L79 34M50 81Q61 78 68 73M58 72L67 68M66 65L83 58M74 54L90 47M83 44L94 39"/>
    </g>}
    <path d="M26 105Q55 64 98 26Q57 67 30 107Q24 112 26 105Z" fill={gold} stroke={copper} strokeWidth=".7"/>
    <path d="M27 105Q51 73 75 50" stroke={paper} strokeWidth="1.1" opacity=".76"/>
    <path d="M39 106C49 94 70 96 80 100Q92 105 98 96C96 107 81 104 74 102Q54 95 39 106Z" fill={shade}/>
  </>;
}

function Book({ base, shade, gold, color, small }: Art) {
  return <>
    <path fill={shade} d="M18 42Q43 35 64 46Q85 35 110 42V95Q78 91 69 99H59Q50 91 18 95Z"/>
    <path fill={base} d="M17 39Q43 34 64 44Q85 34 111 39V91Q85 88 64 97Q43 88 17 91Z"/>
    <Pair>
      <path d="M22 43Q44 39 64 49V94Q48 86 22 88Z" fill={gold}/>
      <path d="M25 37Q47 33 64 45V91Q40 80 25 83Z" fill="#e3c69f"/>
      <path d="M28 32Q46 28 64 44V90Q48 75 28 79Z" fill={paper}/>
      <path d="M64 44Q57 37 48 34L57 81L64 90Z" fill="#c18a53" opacity=".22"/>
      {!small && <path d="M34 45Q46 44 57 51M34 53Q46 52 57 59M34 61Q46 60 57 67M34 69Q42 68 49 71" stroke={color} opacity=".65" strokeWidth="2"/>}
    </Pair>
    <path d="M64 44V90" stroke={shade} strokeOpacity=".5" strokeWidth="1.15"/>
    <path fill={gold} stroke={copper} strokeWidth=".7" d="M75 36Q80 33 86 32V68L80 63L75 70Z"/>
  </>;
}

function Butterfly({ base, shade, light, gold, small }: Art) {
  return <Pair>
    <path d="M63 60C53 41 26 22 20 34Q16 51 27 61L37 66Q22 74 31 91Q41 107 52 97Q60 90 64 71Z" fill={base} stroke={shade} strokeWidth="1.8"/>
    <path d="M60 65Q40 63 29 48Q22 33 38 40C43 43 52 50 60 65M59 70Q40 69 37 82Q39 96 48 88Z" fill={light}/>
    <path d="M56 64Q37 57 36 46Q49 51 56 64M56 72Q45 74 42 84Q50 83 56 72" fill={gold}/>
    <path d="M62 68Q41 67 31 63M52 69L41 75M51 63L35 57" stroke={shade} strokeWidth="1.5"/>
    <path d="M64 55Q62 39 52 36" stroke={shade} strokeWidth="1.7"/>
    <circle cx="52" cy="36" r="2.2" fill={shade}/>
    <path d="M64 51C56 49 60 59 61 62Q59 72 64 88Z" fill={shade}/>
    {!small && <path d="M26 35h.1M24 42h.1M27 51h.1M32 56h.1M32 78h.1M34 88h.1M40 94h.1" stroke={paper} strokeWidth="3.4"/>}
  </Pair>;
}

function Swallow({ base, shade, color, light, gold }: Art) {
  return <>
    <path d="M63 69Q67 39 50 19Q77 27 86 54L80 70Z" fill={color}/>
    <path d="M66 68Q64 35 28 26Q27 44 39 57L33 55Q38 70 55 76L21 93L49 89L42 110L66 87Q87 79 92 60L108 54L94 51C88 39 74 46 69 58Z" fill={base} stroke={shade} strokeWidth="1.2"/>
    <path d="M30 30Q50 63 64 67Q44 37 30 30M37 53Q43 66 63 70Q48 64 37 53" fill={light}/>
    <path d="M52 92Q83 73 77 58L92 56Q86 76 66 85Z" fill={paper}/>
    <path d="M81 65Q88 63 94 56L77 57Q79 59 81 65M91 51L108 54L92 57Z" fill={gold}/>
    <circle cx="85" cy="51.5" r="2.4" fill={paper}/>
    <circle cx="85.7" cy="51.3" r="1.35" fill="#141b30"/>
  </>;
}

function Tree({ base, shade, gold, color, light }: Art) {
  return <>
    <path fill={shade} d="M47 103Q61 99 60 75L39 58L60 69L58 43L65 61L74 49L67 68L93 51L68 76Q64 99 84 103Z"/>
    <path fill={base} d="M32 75Q15 67 26 52Q16 39 37 36Q39 20 53 28C61 11 77 19 79 29Q96 23 94 40C111 45 109 59 99 62Q102 79 79 76L94 56C78 66 69 62 65 52Q60 69 34 55L50 76Z"/>
    <path fill={light} d="M28 43Q37 41 40 54Q30 53 28 43M58 50Q43 47 42 33Q56 35 58 50M73 54Q77 41 90 39Q88 49 73 54M64 39Q59 29 69 23Q76 32 64 39M91 53Q92 47 100 49Q99 54 91 53"/>
    <path fill={color} d="M42 102Q26 92 34 81Q47 82 49 96Q42 93 38 87ZM83 100Q84 86 102 80Q98 98 83 100"/>
    <path fill={gold} d="M87 75Q87 63 97 61Q100 69 87 75M67 50Q69 35 82 34Q81 45 67 50M46 58Q41 46 55 53Q54 60 46 58M60 39Q48 30 59 24Q65 32 60 39"/>
    <rect fill={gold} x="37" y="102.5" width="55" height="3.5" rx="1.75"/>
  </>;
}

function Gem({ base, shade, light, color, gold }: Art) {
  return <>
    <path fill={base} stroke={shade} strokeWidth="1.7" d="M21 52L40 31H88L107 52L64 101Z"/>
    <path d="M21 52H107L64 101ZM40 31H88L64 52Z" fill={shade}/>
    <path d="M40 31L48 52H21ZM88 31L80 52H48L64 31Z" fill={light}/>
    <path fill={base} d="M48 52H80L64 101Z"/>
    <path fill={color} d="M21 52L64 101L48 52Z"/>
    <path d="M40 31L48 52L64 101L80 52L88 31M21 52H107M48 52L64 31L80 52" stroke={gold} strokeWidth="1.8"/>
    <path fill={paper} d="M42 40L45 50L56 52L45 54L42 66L39 54L28 52L39 50Z"/>
  </>;
}

function Lighthouse({ base, shade, light, gold }: Art) {
  return <>
    <path d="M55 36L22 29L14 49L55 43ZM73 36L106 29L114 49L73 43Z" fill={paper} opacity=".78"/>
    <path d="M47 92L55 46H73L81 92Z" fill={paper} stroke={shade} strokeWidth="1.7"/>
    <path d="M49 81L77 69L75 59L51 70ZM54 55L74 52L73 47H55ZM58 94V86Q64 78 70 86V94Z" fill={base}/>
    <path d="M54 32H74V46H54Z" fill={gold} stroke={shade} strokeWidth="2.5"/>
    <path d="M48 33L64 20L80 33ZM46 45H82V50H46ZM31 96Q32 87 51 89H77Q96 87 97 96Z" fill={shade}/>
    <path d="M64 18V24M64 33V45" stroke={shade} strokeWidth="2.5"/>
    <path d="M24 87Q35 95 47 88Q61 96 72 88Q84 95 104 86Q84 109 64 110Q40 107 24 87" fill={base}/>
    <path d="M34 96Q46 102 58 96Q70 102 82 95M55 105Q67 107 77 103" stroke={light} strokeWidth="2.4"/>
  </>;
}

function PerchedOwl({ base, shade, gold, light }: Art) {
  return <>
    <path d="M30 101L97 97" stroke={shade} strokeWidth="5"/>
    <path d="M88 97L101 85M97 97L104 101" stroke={shade} strokeWidth="3"/>
    <path d="M28 26L46 33Q64 27 82 33L100 26L94 50Q100 73 83 93Q63 107 45 93Q28 72 34 50Z" fill={base} stroke={shade} strokeWidth="1.7"/>
    <Pair>
      <path d="M64 51C53 31 32 43 38 58Q41 68 52 66L64 74Z" fill={paper}/>
      <circle cx="51.2" cy="53.3" r="8.5" fill={gold}/>
      <circle cx="51.2" cy="53.3" r="5.6" fill="#171c31"/>
      <circle cx="49.3" cy="51" r="1.9" fill="white"/>
      <path d="M34 65Q26 86 41 92L51 86Q43 83 34 65" fill={light}/>
      <path d="M46 72L51 76L56 73M53 82L58 85L62 82" stroke={light} strokeWidth="2.6"/>
      <path d="M49 96V101M54 96V101" stroke="#eea734" strokeWidth="3.5"/>
    </Pair>
    <path d="M58 63L64 60L70 63L64 72Z" fill={gold}/>
  </>;
}

// Derive lettering solely from the public nickname. Never print e-mail or ids.
function initials(name: string | undefined) {
  const value = name?.trim();
  if (!value || /@|^[a-f\d-]{20,}$/i.test(value)) return "מ";
  const words = value.normalize("NFD").replace(/\p{M}/gu, "").match(/[A-Za-zא-ת]+/g) ?? [];
  return words.length ? (words[0][0] + (words.length > 1 ? words[words.length-1][0] : "")).toUpperCase() : "מ";
}

function Monogram({ name, art }: { name?: string; art: Art }) {
  const label = initials(name);
  return <>
    <path d="M36 34Q64 13 92 34M36 94Q64 115 92 94" stroke={art.shade} strokeWidth="1.7"/>
    <path d="M55 24L64 19L73 24L64 30ZM55 104L64 99L73 104L64 110Z" fill={art.gold} stroke={copper} strokeWidth=".7"/>
    <text x="64" y="64" fontFamily="Arial, sans-serif" fontWeight="800" direction={/[א-ת]/.test(label) ? "rtl" : "ltr"}
      fontSize={label.length === 2 ? 46 : 64} textAnchor="middle" dominantBaseline="central"
      stroke={art.shade} strokeWidth="1.3" fill={art.base}>{label}</text>
  </>;
}

const motifs = [Feather, Book, Butterfly, Swallow, Tree, Gem, Lighthouse, PerchedOwl];

export function SymbolArt({ pick, name, size = 128 }: { pick: Portrait; size?: number; name?: string }) {
  const id = "symbol-" + useId().replace(/:/g, "");
  const color = palettes.suit[pick.suit];
  const shade = mix(color, "#111129", .54);
  const light = mix(color, "#eef4ff", .42);
  const art = { color, shade, light, small: size <= 40, base: `url(#${id}-base)`, gold: `url(#${id}-gold)` };
  const symbol = pick.symbol ?? 0;
  const Motif = motifs[symbol];
  const scale = pick.decor === 1 ? .875 : symbol === 0 || symbol === 7 ? .93 : 1;
  return <Ornament id={id} pick={pick} size={size}>
    <defs>
      <linearGradient id={id+"-base"} x1=".26" y1="0" x2=".74" y2="1">
        <stop stopColor={mix(color, "#d2eaff", .26)}/><stop offset=".42" stopColor={color}/><stop offset="1" stopColor={shade}/>
      </linearGradient>
    </defs>
    <g transform={`translate(64 ${pick.decor === 1 ? 61 : 64}) scale(${scale}) translate(-64 -64)`}>
      {Motif ? <Motif {...art}/> : <Monogram name={name} art={art}/>}
    </g>
  </Ornament>;
}
