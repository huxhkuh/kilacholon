import { useId, type ReactNode } from "react";
import { palettes, type Portrait } from "./avatar";
import { Clothes } from "./Clothes";
import { Headwear } from "./Headwear";
import { mix } from "./paint";
import { Beard, Hair, Moustache } from "./Hair";

const ink = "#231b25";
const contour = "#772e28";
const forehead = "M32.1 53C32.1 32 44 19.2 64 19.2S95.9 32 95.9 53L95 69";
const jaws = [
  "C94 78 92.2 84.5 87.4 90C83.7 94.3 75 101.8 68.6 102.1Q64 102.7 59.4 102.1C53 101.8 44.3 94.3 40.6 90C35.8 84.5 34 78 33 69Z",
  "C95 91 81 102 64 102S33 91 33 69Z",
  "C93 89 72 104 64 104S35 89 33 69Z",
  "L94 84Q92 96 74 101H54Q36 96 34 84L33 69Z",
];
// Move all the head layers together so facial hair, ears and frames still fit.
const headScales = ["", "1.11 .96", ".91 1.03", "1.075 1"];
const eyebrows = [
  "M39.5 51.4Q43.5 44.8 55.4 47.5Q59.3 48.5 56.6 50.9C50 50 47 48.3 39.5 51.4",
  "M39.7 50Q40 47.5 45 47.5L57 48.2L56.6 50.5Z",
  "M39.1 51.5Q44 39 57 48L56.7 51Q44 44 39.1 51.5",
  "M38.8 51Q41 44.5 48 44.5L57 46L58 49L57 52Q45 48 38.8 51",
];

function Pair({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(128 0) scale(-1 1)">{children}</g></>;
}

type Paint = { id: string; small: boolean };
function Skin({ id, small, skin, shape, age }: Paint & { skin: string; shape: number; age: number }) {
  const shadow = mix(skin, "#641c21", .43);
  const light = mix(skin, "#fff6e2", .33);
  return <>
    <defs>
      <radialGradient id={id+"-skin"} cx=".36" cy=".46" r=".62">
        <stop stopColor={light}/><stop offset=".57" stopColor={skin}/>
        <stop offset=".88" stopColor={mix(skin, "#ab432b", .27)}/>
        <stop offset="1" stopColor={shadow}/>
      </radialGradient>
      <radialGradient id={id+"-cheek"}>
        <stop stopColor="#df5f50" stopOpacity=".39"/><stop offset="1" stopColor="#dc4a36" stopOpacity="0"/>
      </radialGradient>
      {!small && <radialGradient id={id+"-glow"}>
        <stop stopColor="#fff9e5" stopOpacity=".38"/><stop offset="1" stopColor="#fff8ec" stopOpacity="0"/>
      </radialGradient>}
      <linearGradient id={id+"-socket"} x2="0" y2="1">
        <stop stopColor="#6d251b" stopOpacity=".34"/>
        <stop offset="1" stopColor="#ad4a26" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <Pair>
      <path d="M34.5 60C30 54 22 57.4 23.8 65.5C25 70.8 27 78.7 32.4 78.7Q35.4 78.7 36 75Z" fill={skin}/>
      <path d="M32 61C26 57.1 24 65 28.1 68C29.2 65.3 31.8 67.3 30.3 71.6Q32 76 34.6 72Z" fill={contour} opacity=".42"/>
      {!small && <path d="M26 64Q26.4 58.2 32 61.6M30.5 74Q31.8 76 33.2 75" opacity=".6" stroke={light} strokeWidth="1.3"/>}
    </Pair>
    <path d={forehead + jaws[shape]} fill={"url(#"+id+"-skin)"}/>
    <path fill="#75211a" opacity=".12" d="M89 39Q99 63 89 83C82 96 73 100 64 102Q78 98 86 79Q92 63 89 39"/>
    <Pair>
      <ellipse cx="44" cy="71.6" rx="10.3" ry="7.4" fill={"url(#"+id+"-cheek)"}/>
      <path d="M38.8 54Q48 45 58.4 52L60.3 68Q57 59 41 62Z" fill={"url(#"+id+"-socket)"}/>
      {age === 1 && <g fill={contour} opacity=".46">
        <ellipse cx="44" cy="72" rx="10" ry="7" fill={"url(#"+id+"-cheek)"}/>
        <circle cx="42" cy="70" r="1"/><circle cx="46" cy="72.4" r=".8"/><circle cx="50.2" cy="70.8" r=".95"/>
      </g>}
      {age >= 2 && <g stroke={contour} opacity={age === 2 ? .27 : .4}>
        <path d="M42 65Q47 71 54 67M38.4 61L41.1 61.4M38.5 64L41 63M54 75Q47 78 47 86"/>
        {age === 3 && <path d="M41.8 68Q46 72 50 71M46 76Q43 80 44 83M52 89Q54 94 57 94"/>}
      </g>}
    </Pair>
    {age >= 2 && <g stroke={contour} opacity=".28">
      <path d="M53 42Q64 44 75 42"/>
      {age === 3 && <path d="M49 39Q64 41 79 39M59.7 46L61 49M66.3 49L67.3 46"/>}
    </g>}
    {!small && <g fill={"url(#"+id+"-glow)"}>
      <ellipse cx="56" cy="43.5" rx="16" ry="5.7"/>
      <ellipse cx="43" cy="66.7" rx="7" ry="3.2"/>
      <ellipse cx="61.4" cy="93.3" rx="10" ry="5.6"/>
      <path d="M37.8 48Q35 67 39 80Q32.2 71 35 50Z" fill={light} opacity=".56"/>
    </g>}
  </>;
}

// Both pupils have a catchlight on the same side, including the winking expression.
function Eye({ x, closed, surprise, small, shape, young }: {
  x: number; closed: boolean; surprise: boolean; small: boolean; shape: number; young: boolean;
}) {
  const style = ["", "scale(1.15 1.21)", `rotate(${x < 64 ? 9 : -9}) scale(1.1 .8)`, "scale(.96 .63)"][shape];
  return <g transform={`translate(${x} 60.5) ${style} ${young ? "scale(1.08)" : ""}`}>
    {closed ? <>
      <path d="M-6 1.7Q0 -4.4 6 1.7" stroke={ink} strokeWidth="2.45"/>
      <path d="M-5 4Q0 6 5 4" stroke={contour} strokeOpacity=".4"/>
    </> : <>
      {!small && <path d="M-7 -1.8C-4.9 -6.6 3.3 -7.8 6.6 -2.8" stroke={contour} opacity=".35" strokeWidth=".8"/>}
      <g transform={surprise ? "scale(1.03 1.22)" : undefined}>
        <path d="M-7 .2C-5.7 -5.1 4.4 -5.8 7 .1C5.4 5.65 -4.6 5.65 -7 .2" fill="#fff8ed"/>
        <circle r="4.12" fill="#311f24"/>
        {!small && <><path d="M-3.62 .5A3.65 3.6 0 0 0 3.62 .5Q.5 4 -3.62 .5" fill="#ae6f41"/>
          <circle r="2.67" fill="#1a1720"/></>}
        <path d="M-7 .1C-4.4 -5.5 4.7 -5.5 7 .1C4.6 -3.7 -4 -3.7 -7 .1" fill="#331926" opacity=".48"/>
        <path d="M-7 .1C-4.7 -5.3 4.6 -5.3 7 .1" stroke={ink} strokeWidth={small ? 1.8 : 1.2}/>
        <circle cx="-1.55" cy="-1.7" r={small ? 1.45 : 1.12} fill="#fff"/>
        {!small && <circle cx="1.94" cy="1.68" r=".52" fill="#ffeace"/>}
      </g>
      {!small && <path d="M-5.1 4.5Q-.8 7.8 5 4.8" opacity=".28" stroke={contour} strokeWidth=".82"/>}
    </>}
  </g>;
}

function Expression({ traits, brow, small, skin }: { traits: Portrait; brow: string; small: boolean; skin: string }) {
  const { expression: mood, brows = 0, eyes = 0, nose = 0, age } = traits;
  const noseScale = ["", ".69 .8", "1.35 1", ".85 1.12"][nose];
  const laugh = mood === 1;
  const surprise = mood === 5;
  const happy = laugh || mood === 2;
  const browColor = mix(brow, "#412626", .25);
  return <>
    <Pair>
      <g transform={surprise ? "translate(0 -2.1)" : laugh ? "translate(0 1.8)" : undefined}>
        <path d={eyebrows[brows]} fill={browColor}/>
        {!brows && !small && <path d="M42.2 49.2Q46 46 54 47.2M51 47.9L54.4 46.8M53.6 48.6L56.2 47.3" stroke={browColor} strokeWidth=".65"/>}
      </g>
      {!small && happy && <path d="M49.6 77Q46.4 79.7 47.4 82.8" stroke={contour} opacity=".27"/>}
    </Pair>
    <Eye x={49.3} closed={laugh} small={small} surprise={surprise} shape={eyes} young={age === 1} />
    <Eye x={78.7} closed={laugh || mood === 3} small={small} surprise={surprise} shape={eyes} young={age === 1} />
    <g transform={noseScale ? `translate(64 72) scale(${noseScale}) translate(-64 -72)` : undefined}>
      <path d="M65.7 58.4Q66.6 64.3 70 69.9C72.2 74.7 66.9 76.3 63.4 76Q60 76 58.8 73.6Q66.2 73.2 65.7 58.4" fill={contour} opacity=".23"/>
      <path d="M62 62C62 66.2 58.6 70.1 59.2 72.2Q60.4 75.9 66.6 73Q68 71.4 66.3 68L64.8 61Z" fill={skin}/>
      {!small && <path d="M63.4 60Q63.5 64 62.2 67.6Q59.6 68.3 60.4 71Q62.8 71.4 64.4 68.9Z" fill="#fff9f1" opacity=".4"/>}
      <path d="M58.1 72.6Q58.9 70.8 61.3 72.6Q64.2 74.5 66.5 72.7Q69 70.9 69.7 72.9C67.2 72.5 66.5 75.1 64 75.1C61.4 75.1 60.7 72.6 58.1 72.6" fill={mix(skin, "#582025", .62)}/>
      {nose === 3 && <path d="M62 61L60 70Q60 73 63 73" stroke={contour} opacity=".54" strokeWidth="1.2"/>}
    </g>
    {surprise ? <><ellipse cx="64" cy="85.4" rx="4.2" ry="5.3" fill="#57212a"/><path d="M61.4 88Q64 85.2 66.6 88Q64 90.4 61.4 88" fill="#d86b66"/></>
      : happy ? <g transform={laugh ? "translate(0 -5) scale(1 1.06)" : undefined}>
        <path d="M52.4 81.2Q64.2 84.1 75.6 81.2C74.5 86.4 69.5 91.3 64 91.3S54.5 87.8 52.4 81.2" fill="#471d27"/>
        <path d="M54.7 82.1Q64.1 84.3 73.3 82.1L71.8 85Q64.3 87 56.2 85Z" fill="#fff8ee"/>
        <path d="M58.6 88.9Q64 86.1 69.4 88.9C66.6 91.1 61.4 91.1 58.6 88.9" fill="#e27c77"/>
      </g> : <g>
        <path d={mood === 4 ? "M57.2 84.2Q64 89 70.8 84.2" : "M55 83Q64 93.5 73 83"} fill="#c3574e" opacity=".5"/>
        <path d={mood === 4 ? "M57.5 84Q64 85.6 70.5 84" : "M54.6 82.7C60.3 87.7 67.7 87.7 73.4 82.7"} stroke="#622b2d" strokeWidth={small ? 2.7 : 1.85}/>
        {!small && mood !== 4 && <path d="M52.7 83.8Q53.1 81.8 55.7 81.3M72.4 81.3Q75 81.8 75.3 83.8" stroke="#873830" opacity=".55"/>}
      </g>}
  </>;
}

const lenses = [
  "", "M49.3 49.4a11.65 11.65 0 1 1 -.01 0Z",
  "M37.2 53.5Q37.2 52.6 39 52.5H59.3Q61 52.5 61 54L60.6 61.5Q60 68.3 54 68.5H45Q38.4 68.5 37.8 62Z",
  "M37 54.1Q48.5 50.4 61 54L60.4 62Q59 70.5 49.3 70.5T37.7 62Z",
  "M37 53Q48.3 50 61 53L60.4 63Q60 71 50.5 71H46.6Q38.3 70.5 37.8 63Z",
  "M37.6 61a11.7 8.9 0 1 0 23.4 0a11.7 8.9 0 1 0 -23.4 0Z",
];

function Glasses({ type, color, id, small }: Paint & { type: number; color: string }) {
  if (!type) return null;
  const width = type === 4 ? 3.3 : type === 3 ? .75 : small ? 2.3 : 1.72;
  const lens = lenses[type];
  return <g stroke={color}>
    {!small && <defs>
      <linearGradient id={id+"-glass"} x2=".4" y2="1">
        <stop stopColor="#c7e5ff" stopOpacity=".48"/>
        <stop offset=".46" stopColor="#eef2ff" stopOpacity=".015"/>
        <stop offset="1" stopColor="#dfeeff" stopOpacity=".18"/>
      </linearGradient>
      <linearGradient id={id+"-metal"} x2="0" y2="1">
        <stop stopColor={mix(color, "#fffafa", .2)}/>
        <stop offset=".4" stopColor={mix(color, "#120f23", .23)}/>
        <stop offset="1" stopColor={color}/>
      </linearGradient>
    </defs>}
    <path d="M60.7 58Q64 55.9 67.3 58" strokeWidth="2.25"/>
    <Pair>
      <path d="M31.7 56.6L38 57.9" strokeWidth="2.5"/>
      {!small && <path d={lens} transform="translate(.35 1.65)" stroke="#46141e" strokeWidth={width+.65} opacity=".25"/>}
      <path d={lens} stroke={small ? color : "url(#"+id+"-metal)"} strokeWidth={width}
        fill={small ? "none" : "url(#"+id+"-glass)"}/>
      {type === 3 && <path d="M37 59V53.6Q49 50.3 61 53.6V58" strokeWidth="2.65"/>}
      {!small && <><circle cx="36.1" cy="57.4" r=".66" stroke="none" fill="#faf2e5" opacity=".8"/>
        <path d="M41.1 58.9L44.1 55.7M41.2 62.1L42.5 60.8" stroke="white" opacity=".65" strokeWidth="1.1"/></>}
    </Pair>
  </g>;
}

export function PortraitArt({ pick: p, size = 128 }: { pick: Portrait; size?: number }) {
  // SVG paint servers share one document, even in a row of different portraits.
  const id = "portrait-" + useId().replace(/:/g, "");
  const small = size <= 40;
  const { age = 0, shape = 0 } = p;
  const hairColor = palettes.hairColor[p.hairColor];
  const hair = age < 2 ? hairColor : mix(hairColor, "#dedbd5", age === 2 ? .33 : .75);
  const skin = palettes.skin[p.skin];
  const bg = palettes.background[p.background];
  const paint = { id, small };
  return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 128 128"
    style={{ display: "block", borderRadius: "50%", flexShrink: 0 }} width={size} height={size}
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <radialGradient id={id+"-bg"} cx=".33" cy=".24" r=".88">
        <stop stopColor={mix(bg, "#fffaf2", .5)}/><stop offset=".68" stopColor={bg}/>
        <stop offset="1" stopColor={mix(bg, "#40333b", .2)}/>
      </radialGradient>
    </defs>
    <path fill={"url(#"+id+"-bg)"} d="M0 0h128v128H0z"/>
    <path d="M51 88H77V104Q64 117 51 104Z" fill={mix(skin, contour, .24)}/>
    <path d="M51 90H77V102Q65 111 51 101Z" fill={ink} opacity=".31"/>
    <Clothes type={p.clothes} color={palettes.suit[p.suit]} {...paint}/>
    <g transform={shape ? `translate(64 32) scale(${headScales[shape]}) translate(-64 -32)` : undefined}>
      <Skin shape={shape} age={age} skin={skin} {...paint}/>
      <Beard type={p.beard} color={hair} {...paint}/>
      <Hair type={p.hair} color={hair} {...paint}/>
      <Headwear type={p.hat} color={palettes.hatColor[p.hatColor]} {...paint}/>
      <Expression traits={p} brow={hair} skin={skin} small={small}/>
      {p.beard >= 2 && <Moustache type={p.beard} color={hair} {...paint}/>}
      <Glasses type={p.glasses} color={palettes.frames[p.frames]} {...paint}/>
    </g>
  </svg>;
}
