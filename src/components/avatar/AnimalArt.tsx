import { useId } from "react";
import { palettes, type Portrait } from "./avatar";
import { Ornament, Pair } from "./Ornament";
import { mix } from "./paint";

const ink = "#231e2b";
const snow = "#fff6dc";
const rose = "#ec997d";
type Art = { coat: string; shade: string; light: string; bib: string; gold: string; small: boolean };

function Owl({ coat, shade, light, bib, gold, small }: Art) {
  return <>
    <path fill={coat} d="M19 32C33 42 44 25 64 25S96 42 109 32Q108 42 103 48C126 94 86 108 64 108S2 94 25 48Q20 41 19 32Z"/>
    <path fill={shade} d="M23 42Q37 50 49 47Q59 46 64 62Q72 45 81 47Q97 49 105 42Q96 55 103 62C123 110 6 109 25 62Q30 54 23 42"/>
    <path fill={bib} d="M64 62C54 37 21 44 22 68Q23 83 38 90L36 92Q53 93 64 102Q75 93 92 92L90 90Q105 83 106 68C107 44 74 37 64 62Z"/>
    <Pair>
      <path fill={shade} d="M19 32Q27 44 41 42C52 41 58 46 62 55C53 43 38 46 31 44Q22 41 19 32Z"/>
      <path fill={light} d="M26 39Q34 41 42 38Q45 37 53 41Q39 39 36 42Z"/>
      <path fill={snow} d="M26 68Q25 53 41 50Q29 56 26 68"/>
      <ellipse cx="43.5" cy="79" rx="7" ry="2.7" fill={rose} opacity=".65"/>
      {!small && <path d="M37 86l3 2 3 -1M46 86l3 2 3 -1M50 91l3 2 3 -1" opacity=".55" stroke="#c99455" strokeWidth="1.6"/>}
    </Pair>
    <path fill={light} d="M53 38L58 39L56 43ZM61 39H67L64 45ZM70 39L75 38L72 43Z"/>
    <path fill="#864322" d="M57 76Q64 68 71 76Q70 83 64 88Q58 83 57 76"/>
    <path fill={gold} d="M56 76Q64 67 72 76L64 85Z"/>
    <path fill="#fc913b" d="M64 72Q69 73 72 76L64 85Z"/>
    <path d="M59 75L63 73" stroke={snow} strokeWidth="1.2"/>
  </>;
}

function Muzzle({ kind, bib, shade, small }: { kind: number; bib: string; shade: string; small: boolean }) {
  const cat = kind === 3;
  const rabbit = kind === 4;
  const bear = kind === 2;
  return <>
    <Pair>
      <ellipse cx="37" cy="78.5" rx="6.8" ry="3.3" fill={rose} opacity=".63"/>
      {!small && (cat || rabbit) && <path d="M39 79L16 76M38 82L16 85M39 84L23 91" stroke="#583827" opacity=".7" strokeWidth="1.3"/>}
    </Pair>
    {rabbit && <path d="M59 86L60 96H68L69 86" fill="#fff" stroke="#b48374"/>}
    <path fill={bib} d={bear ? "M43 83C43 66 85 66 85 83Q85 98 64 98Q43 98 43 83Z"
      : "M64 74C52 70 44 77 47 86Q51 94 64 89Q77 94 81 86C84 77 76 70 64 74Z"}/>
    <path d="M64 81V85Q58 90 54 85M64 85Q70 90 74 85" stroke="#432535" strokeWidth="1.9"/>
    <path d={bear ? "M54 76C54 70 74 70 74 76C73 85 55 85 54 76Z" : "M57 77C57 73.8 71 73.8 71 77Q66 83.5 64 82.5Q62 83.5 57 77Z"}
      fill={rabbit || cat ? "#a54d4f" : ink}/>
    {!small && <>
      <path stroke={snow} opacity=".75" strokeWidth="1.3" d={bear ? "M57 75Q58 74 62 74" : "M60 76.6L62.2 76.5"}/>
      {!bear && <Pair><path d="M51 82h.1M53.4 79.9h.1M55.5 82h.1" stroke={shade} opacity=".4" strokeWidth="1.55"/></Pair>}
    </>}
  </>;
}

function Mammal({ kind, art }: { kind: number; art: Art }) {
  const { shade, coat, light, bib, small } = art;
  const fox = kind === 1;
  const bear = kind === 2;
  const cat = kind === 3;
  const rabbit = kind === 4;
  const lion = kind === 5;
  return <>
    {lion && <>
      <path fill={shade} d="M15 61C9 52 16 38 26 36Q27 19 43 19Q52 8 64 16Q76 8 85 19Q101 19 102 36C112 38 119 52 113 61Q122 74 112 84Q113 100 98 103Q94 116 78 115L64 122L50 115Q34 116 30 103Q15 100 16 84Q6 74 15 61"/>
      <path fill={coat} d="M64 22Q39 17 33 36Q19 41 20 57L16 68L22 67Q16 84 28 95L26 86Q35 109 50 104L64 114L78 104Q93 109 102 86L100 95Q112 84 106 67L112 68L108 57Q109 41 95 36Q89 17 64 22"/>
      <Pair><path fill={light} d="M33 42Q19 47 19 61Q23 49 34 49M20 72Q20 83 25 85L24 69Z"/></Pair>
    </>}
    <Pair>
      {fox || cat ? <>
        <path fill={fox ? shade : coat} d={fox ? "M24 63Q14 41 22 18Q39 24 51 44Z" : "M25 63Q18 46 23 24Q31 21 51 43Z"}/>
        <path fill={coat} d="M24 56Q21 46 23 28Q34 32 46 44Z"/>
        <path fill={rose} d="M27 56Q24 44 26 33Q36 39 42 45Z"/>
        <path fill={snow} opacity=".72" d="M27 54L26 43L30 48L30 44L35 47Z"/>
      </> : rabbit ? <>
        <path fill={coat} d="M36 65C18 43 19 7 34 8C46 8 51 35 49 55Z"/>
        <path fill={rose} d="M39 55C29 45 25 14 34 14Q42 13 45 50Z"/>
        <path fill="#b4514e" opacity=".53" d="M41 43Q42 31 35 17Q44 23 44 45Z"/>
      </> : <>
        <circle cx={lion ? 35 : 32} cy={lion ? 44 : 38} r={lion ? 12 : 16} fill={coat}/>
        <circle cx={lion ? 35 : 32} cy={lion ? 44 : 38} r={lion ? 8 : 10.5} fill={shade}/>
        <circle cx={lion ? 35 : 32} cy={lion ? 46 : 40} r={lion ? 6 : 8} fill={rose} opacity=".79"/>
      </>}
    </Pair>
    <path fill={lion ? light : coat} d={fox || cat ?
      "M64 31C33 31 30 52 25 65L18 67L24 71L16 75Q19 88 36 93L32 95Q50 101 64 106Q78 101 96 95L92 93Q109 88 112 75L104 71L110 67L103 65C98 52 95 31 64 31Z" :
      "M64 31C40 31 30 44 27 62C17 81 26 103 64 103S111 81 101 62C98 44 88 31 64 31Z"}/>
    {fox ? <path fill={bib} d="M16 75C29 68 46 83 56 75L64 54L72 75C82 83 99 68 112 75Q107 87 90 92L95 95Q72 99 64 106Q56 99 33 95L38 92Q21 87 16 75"/> :
      cat ? <g fill={shade} opacity=".72">
        <path d="M58 32L64 53L70 32Q65 30 58 32M44 36L53 49L50 34ZM84 36L75 49L78 34Z"/>
        <Pair><path d="M21 69L35 72L26 74ZM20 78L32 79L23 84Z"/></Pair>
      </g> : rabbit ? <path fill={bib} opacity=".73" d="M64 54Q61 71 51 76Q36 92 55 99H73Q92 92 77 76Q67 71 64 54"/> :
        lion ? <path fill={coat} d="M42 33Q53 33 61 25L61 29Q71 24 82 32Q87 38 77 43L78 39Q71 46 56 44L60 40Q46 42 42 33"/> :
          <path fill={light} opacity=".58" d="M41 42Q49 33 68 35Q51 37 41 42"/>}
    <Pair>
      <path d="M39 53Q44 48 49 51" stroke={bear || cat ? light : shade} opacity=".8" strokeWidth="2.6"/>
      {!small && fox && <path d="M25 78Q29 78 32 83L26 81L29 85" fill="#d59d6f" opacity=".7"/>}
    </Pair>
    <Muzzle kind={kind} bib={bib} small={small} shade={shade}/>
  </>;
}

function Eyes({ owl, small }: { owl: boolean; small: boolean }) {
  const radius = owl ? 11.4 : 8.4;
  return <>{[45,83].map(x => <g key={x} transform={`translate(${x} 64)`}>
    <circle r={radius+1.2} fill="#301a24" opacity=".29"/>
    <circle r={radius} fill={owl ? "#e8a13f" : "#fff8e9"}/>
    <circle r={radius*.81} fill={ink}/>
    {!small && <path fill="#ac713d" d={owl ? "M-7 2Q0 9 7 2C6 10 -6 10 -7 2" : "M-5 2Q0 6 5 2C4 7 -4 7 -5 2"}/>}
    <circle cx="-2" cy="-2.3" r={owl ? 2.9 : 2.3} fill="white"/>
    {!small && <circle cx="2.9" cy="1.9" r="1" fill="#ffecbd"/>}
  </g>)}</>;
}

function Spectacles({ type, color, small }: { type: number; color: string; small: boolean }) {
  const path = ["", "M45 48.7a15.3 15.3 0 1 1 -.01 0",
    "M30 53H60V65Q60 75 51 75H39Q30 75 30 65Z",
    "M30 54Q45 50 60 54V64Q60 76.5 45 76.5Q30 76.5 30 64Z",
    "M29 52Q45 48 61 52L60 67Q60 77 45 77T30 67Z",
    "M30 64a15 12 0 1 1 30 0a15 12 0 1 1 -30 0"][type];
  return <g stroke={color} strokeWidth={type === 4 ? 3.9 : 2.7}>
    <path d="M60 61Q64 58 68 61"/>
    <Pair>
      <path d="M26 59L30 61"/>
      {!small && <path d={path} transform="translate(0 1.4)" stroke="#220f19" opacity=".27" strokeWidth="3.3"/>}
      <path d={path} fill="#eaefff" fillOpacity=".075" strokeWidth={type === 3 ? 1 : undefined}/>
      {type === 3 && <path d="M30 61V54Q45 50 60 54V61" strokeWidth="3"/>}
      {!small && <path d="M34.5 60L38.7 55.8" stroke="white" opacity=".79" strokeWidth="1.85"/>}
    </Pair>
  </g>;
}

function Hat({ type, color, id, small }: { type: number; color: string; id: string; small: boolean }) {
  const cloth = `url(#${id}-cap)`;
  const dark = mix(color, "#10122a", .53);
  const light = mix(color, "#ffeed8", .34);
  return <g fill={cloth}>
    <defs>
      <radialGradient id={id+"-cap"} cx=".28" cy=".25" r=".76">
        <stop stopColor={light}/><stop offset=".62" stopColor={color}/><stop offset="1" stopColor={dark}/>
      </radialGradient>
    </defs>
    <path d="M34 39Q64 29 94 39L94 46Q64 40 34 46Z" fill="#20122a" opacity=".24"/>
    {type === 1 ? <>
      <path d="M34 37Q34 13 64 13Q94 13 94 37Z"/>
      <circle cx="63" cy="12" r="8"/>
      <path d="M33 34Q64 27 95 34Q98 39 95 45Q64 39 33 45Q30 39 33 34Z" stroke={dark}/>
      {!small && <path d="M34 39Q64 32 94 39" strokeWidth="8" stroke={light} strokeDasharray="1 2.8" strokeLinecap="butt" opacity=".68"/>}
    </> : type === 3 ? <>
      <path d="M33 42C33 6 90 1 94 41Q66 33 33 42"/>
      <circle cx="61" cy="13.4" r="3.2" fill={dark}/>
      <path d="M61 15Q54 18 52 35M62 15Q80 23 79 34" stroke={light} strokeWidth="1.3" opacity=".54"/>
      <path d="M33 42Q63 30 90 37Q114 41 96 46Q60 39 33 42Z" stroke={dark} strokeWidth="1.35"/>
      <path fill={snow} opacity=".82" d="M66 19L68 24L73 26L68 28L66 33L64 28L59 26L64 24Z"/>
    </> : type === 5 ? <>
      <path stroke={dark} strokeWidth="4" d="M54 17L49 11"/>
      <path d="M35 41C13 32 30 18 54 15C77 12 95 18 94 33Q87 44 35 41"/>
      <path d="M36 36Q64 29 92 33L91 42Q60 38 36 45Z" fill={dark}/>
      <path d="M31 30Q36 21 53 20" opacity=".55" stroke={light} strokeWidth="1.7"/>
    </> : <>
      <path d={type === 4 ? "M40 37L35 12Q64 4 93 12L88 37Z" : "M36 37C33 2 95 2 92 37Z"}/>
      <path fill={type === 4 ? "#e5ac62" : dark} d="M37 28Q64 32 91 28L92 38H36Z"/>
      <path d="M23 35Q64 39 105 35C109 47 19 47 23 35Z"/>
      {!small && <path d="M26 36Q67 40 102 36" stroke={light} strokeWidth="1.2" opacity=".8"/>}
    </>}
  </g>;
}

export function AnimalArt({ pick, size = 128 }: { pick: Portrait; size?: number; name?: string }) {
  const id = "animal-" + useId().replace(/:/g, "");
  const kind = pick.animal ?? 0;
  const hat = pick.animalHat ?? 0;
  const color = palettes.hairColor[pick.hairColor];
  const shade = mix(color, "#230f1a", .49);
  const light = mix(color, "#ffe4ab", .41);
  const art = { coat: `url(#${id}-coat)`, bib: `url(#${id}-bib)`, gold: `url(#${id}-gold)`, shade, light, small:size <= 40 };
  return <Ornament pick={pick} id={id} size={size}>
    <defs>
      <radialGradient id={id+"-coat"} cx=".32" cy=".32" r=".75">
        <stop stopColor={light}/><stop offset=".63" stopColor={color}/><stop offset="1" stopColor={shade}/>
      </radialGradient>
      <radialGradient id={id+"-bib"} cx=".44" cy=".32" r=".8">
        <stop stopColor="#ffffef"/><stop offset=".68" stopColor="#ffecd0"/>
        <stop offset="1" stopColor={mix(color, "#ffe2bd", .68)}/>
      </radialGradient>
    </defs>
    <path fill={art.coat} d="M16 133Q16 87 64 84Q112 87 112 133Z"/>
    <path fill={art.bib} d="M39 132Q40 96 64 96Q88 96 89 132Z"/>
    <path fill="#422332" opacity=".26" d="M29 95Q61 128 99 95Q79 85 29 95"/>
    {kind === 0 && <path d="M51 112q3 4 6 0M61 112q3 4 6 0M71 112q3 4 6 0M56 119q3 4 6 0M66 119q3 4 6 0" stroke={shade} opacity=".46" strokeWidth="2.2"/>}
    {kind === 0 ? <Owl {...art}/> : <Mammal kind={kind} art={art}/>}
    <Eyes owl={kind === 0} small={art.small}/>
    {hat > 0 && <Hat type={hat} color={palettes.hatColor[pick.hatColor]} id={id} small={art.small}/>}
    {pick.glasses > 0 && <Spectacles type={pick.glasses} color={palettes.frames[pick.frames]} small={art.small}/>}
  </Ornament>;
}
