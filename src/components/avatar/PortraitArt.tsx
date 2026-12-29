import type { ReactNode } from "react";
import { palettes, type Portrait } from "./avatar";

const ink = "#242131";
const warm = "#9f3c29";
const shine = "#fff";
const mirror = "translate(128 0) scale(-1 1)";

function Pair({ children }: { children: ReactNode }) {
  return <>{children}<g transform={mirror}>{children}</g></>;
}

function Clothes({ type, color }: { type: number; color: string }) {
  const jacket = type === 0 || type >= 4;
  const shirt = type === 1;
  return <g>
    <path fill={shirt ? "#fafbff" : color} d="M7 136Q10 111 34 103L51 97H77L94 103Q118 111 121 136Z"/>
    <path fill={ink} opacity=".15" d="M14 132Q22 112 44 106L48 101L28 107Q11 116 8 132ZM88 104L98 108Q115 117 119 132H102Z"/>
    {type === 3 ? <>
      <path d="M43 102Q63 126 85 102" fill="none" stroke={ink} strokeWidth="9" opacity=".26"/>
      <path d="M43 100Q63 124 85 100" fill="none" stroke={shine} strokeWidth="2.3" opacity=".32"/>
    </> : <>
      <path fill="#fffcf5" d={type === 2 ? "M39 100L64 124L89 100L74 96H54Z" : "M42 99H86L72 132H56Z"}/>
      <path fill="#d4d9e5" d="M42 103L53 121L64 112L75 121L86 103L76 96H52Z"/>
      {type === 0 && <path fill="#b8573d" d="M57 111L64 106L71 111L67 118L71 132H57L61 118Z"/>}
      {shirt && <><path fill={color} d="M51 105L64 120L77 105Z"/><circle cx="64" cy="125" r="2.4" fill={color}/></>}
      {type === 4 && <path fill="#e7c7b5" d="M52 103L64 119L76 103Z"/>}
      <Pair><path fill={shine} d="M43 101L51 95L64 109L52 116Z"/></Pair>
      {jacket && <Pair>
        <path fill={color} d="M47 96L59 132H34L41 118L33 111Z"/>
        <path fill={shine} opacity=".13" d="M47 96L59 132L34 115L41 111L34 106Z"/>
      </Pair>}
      {type === 5 && <g fill="#aa4c38"><path d="M64 114L51 108Q47 115 51 123L64 118L77 123Q81 115 77 108Z"/><rect x="60" y="112" width="8" height="8" fill="#853127" rx="2"/></g>}
    </>}
  </g>;
}

function Headwear({ type, color }: { type: number; color: string }) {
  return <g fill={color}>
    {type < 3 ? <>
      <path d={type === 2 ? "M28 42C32 8 96 8 100 42Q64 23 28 42Z" : "M39 31C41 14 82 9 89 30Q64 20 39 31Z"}/>
      <path d={type === 2 ? "M36 31Q53 14 74 20Q51 20 36 31" : "M45 24Q58 14 72 18Q58 18 45 24"} fill={shine} opacity=".2"/>
      {type === 1 && <path fill="none" stroke="#f4bc63" strokeWidth="3.2" strokeDasharray="2 3" d="M43 26Q64 16 85 25"/>}
    </> : type === 5 ? <>
      <path d="M23 43Q19 35 21 28Q17 23 21 20Q19 13 28 14Q31 9 39 11Q42 6 50 8Q56 4 61 7Q66 3 74 7Q80 5 86 10Q94 7 98 13Q109 11 107 21Q111 24 107 31Q109 37 104 44Q66 34 23 43Z"/>
      {Array.from({length: 13}, (_,i) => {
        const x = 25 + 6.5*i;
        const y = 8 + ((x-64)/14)**2 + (i % 2)*3;
        return <path key={x} d={`M${x-2} ${y}q-3 9 1 21l1-14 2 8 1-10Z`} fill="#aa8062" opacity={i%2 ? ".55" : ".32"}/>;
      })}
      <path d="M22 36Q64 26 106 36L104 45Q64 36 23 45Z"/>
      <path d="M23 38Q64 29 105 38" stroke={ink} strokeWidth="4" opacity=".38"/>
    </> : <>
      <path d={type === 3 ? "M32 35L37 12Q38 6 45 7L60 11Q64 12 69 10L83 7Q90 6 91 12L96 35Z" : "M31 35Q29 6 62 5Q96 4 97 35Z"}/>
      <path d="M34 25Q64 31 94 25L97 36H31Z" fill={ink} opacity=".42"/>
      <path d="M43 14L39 25L47 26L56 16Z" fill={shine} opacity=".12"/>
      <path d={type === 3 ? "M11 29Q63 37 117 29Q120 36 100 40Q63 48 28 40Q8 36 11 29Z" : "M16 30Q64 39 112 30Q110 44 64 44Q18 44 16 30Z"}/>
      <path d="M17 34Q64 42 111 34" stroke={shine} strokeOpacity=".16" strokeWidth="1.5" fill="none"/>
    </>}
  </g>;
}

function Hair({ type, color }: { type: number; color: string }) {
  return <g fill={color}>
    {type === 4 ? <Pair><path d="M27 59Q26 31 47 26Q34 38 35 57L30 65Z"/></Pair> : <>
      <path d="M27 62Q22 42 35 30Q43 20 64 20Q86 20 95 33Q105 46 100 63L94 66L91 48L84 36Q61 43 41 36L35 48L33 65Z"/>
      {type === 0 && <><path d="M85 30Q70 47 38 42L31 53L34 35L59 24Z"/><path d="M43 37Q57 37 75 28Q64 38 43 37" fill={shine} opacity=".2"/></>}
      {type === 1 && <>{[[33,43],[39,36],[47,35],[56,35],[66,33],[76,33],[86,35],[94,43]].map(([cx,cy]) => <circle key={cx} cx={cx} cy={cy} r="8.4"/>)}</>}
      {type === 2 && <path d="M34 40L39 42L41 39L45 41L49 39L54 41L58 38L64 40L69 38L74 41L79 39L85 42L90 39L95 40L89 33L64 27L38 32Z"/>}
      {type === 3 && <Pair>
        <path d="M33 47C26 57 37 60 30 69C21 80 34 82 29 90Q37 85 33 80Q30 77 33 74Q40 69 36 58L37 47Z"/>
        <path d="M31 61Q33 65 29 71Q25 76 30 80" fill="none" stroke={shine} strokeOpacity=".25" strokeWidth="1.5"/>
      </Pair>}
      {type === 5 && <><path d="M34 31Q28 21 46 20Q45 23 50 24Q72 11 81 30Q70 39 58 41Q34 46 34 31Z"/><path d="M38 27Q40 36 63 30Q43 42 38 27" fill={shine} opacity=".23"/></>}
    </>}
  </g>;
}

function Beard({ type, color }: { type: number; color: string }) {
  if (!type || type === 6) return null;
  const hem = [
    "", "C32 95 48 104 64 104S96 95 96 72",
    "C33 93 42 104 64 105C86 104 95 93 96 72",
    "Q30 110 64 111Q98 110 96 72",
    "Q30 101 43 106L42 109L52 110L57 115L61 114L64 119L70 114L75 115L80 110L86 109L85 106Q97 101 96 72",
    "C31 94 48 105 64 116C80 105 97 94 96 72",
  ];
  if (type === 7) return <path d="M49 86Q51 96 64 96Q77 96 79 86L76 101Q64 111 52 101Z" fill={color}/>;
  return <g fill={color} opacity={type === 1 ? ".36" : "1"}>
    <path d={`M32 72${hem[type]} L96 61Q91 84 78 83C78 100 50 100 50 83Q37 84 32 61Z`}/>
    {type === 1 ? <Pair>{[[41,87],[45,91],[49,94],[53,98],[59,100]].map(([x,y])=><circle cx={x} cy={y} r="1" key={x} fill={ink}/>)}</Pair> :
      <><path d="M37 83Q40 100 59 101Q44 97 37 83" fill={shine} opacity=".17"/>
        {type >= 3 && <path d="M69 99Q85 95 91 83Q85 99 69 99" fill={ink} opacity=".25"/>}</>}
  </g>;
}

function Glasses({ type, color }: { type: number; color: string }) {
  if (!type) return null;
  const lens = ["", "M49 50a12.5 12.5 0 1 1 -.01 0Z",
    "M38 54H62V61Q62 71 54 71H47Q38 71 38 61Z",
    "M38 54Q50 52 62 55V63Q62 73 50 73Q39 73 38 62Z",
    "M37 53Q49 51 62 54V64Q62 73 51 73Q38 73 38 64Z",
    "M38 62a12 9 0 1 0 24 0a12 9 0 1 0 -24 0Z"][type];
  return <g stroke={color} strokeWidth={type === 4 ? 3.7 : 2.35} strokeLinejoin="round" strokeLinecap="round">
    <path d="M60 59Q64 56 68 59" fill="none"/>
    <Pair>
      <path d="M31 56L40 59"/>
      <path d={lens}
        fill={shine} fillOpacity=".1" strokeWidth={type === 3 ? 1 : undefined}/>
      {type === 3 && <path d="M37 60L37 54Q50 51 62 55V60" fill="none" strokeWidth="3"/>}
      <path d="M42 60L45 57" stroke={shine} strokeOpacity=".6" strokeWidth="2"/>
    </Pair>
  </g>;
}

function Face({ mood, brow }: { mood: number; brow: string }) {
  const laugh = mood === 1;
  const surprise = mood === 5;
  return <>
    <Pair>
      <path d={surprise ? "M42 48Q47 41 55 46" : "M42 50Q47 46 55 48"} fill="none" stroke={brow} strokeWidth="3.4"/>
      <ellipse cx="43" cy="74" rx="6.8" ry="3.8" fill="#e86246" opacity=".3"/>
    </Pair>
    {[49,79].map(x => laugh || (x === 79 && mood === 3)
      ? <path key={x} d={`M${x-4} 64q4-6 8 0`} fill="none" stroke={ink} strokeWidth="3.6"/>
      : <g key={x}><ellipse cx={x} cy={62} rx="5.6" ry="6.4" fill="#fff4e7"/><ellipse cx={x} cy={62} rx={surprise ? 4 : 3.4} ry={5} fill={ink}/><circle cx={x+1} cy={60} r="1.15" fill={shine}/></g>)}
    <path d="M63 62L59 72Q62 76 68 73" opacity=".25" fill={warm}/>
    <path d="M60 73Q64 76 68 73" stroke="#813629" opacity=".62" strokeWidth="1.9" fill="none"/>
    {surprise ? <ellipse cx="64" cy="87" rx="4.2" ry="4.8" fill="#58262b"/> :
      laugh || mood === 2 ? <g>
        <path fill="#552531" d="M53 84Q64 86 75 84Q73 94 64 94Q55 94 53 84"/>
        <path fill={shine} d="M54 84Q64 85 74 84L72 88Q64 90 56 88Z"/>
        {laugh && <path fill="#f18b78" d="M59 92Q62 88 69 92Q64 95 59 92"/>}
      </g> : <path d={mood === 4 ? "M59 86Q64 87 69 86" : "M55 84Q64 93 73 84"} fill="none" stroke="#612e2d" strokeWidth="2.8"/>}
  </>;
}

export function PortraitArt({ pick: p, size = 128 }: { pick: Portrait; size?: number }) {
  const hair = palettes.hairColor[p.hairColor];
  const skin = palettes.skin[p.skin];
  return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 128 128"
    style={{ display: "block", borderRadius: "50%", flexShrink: 0 }} width={size} height={size}
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path fill={palettes.background[p.background]} d="M0 0h128v128H0z"/>
    <path d="M51 88H77V104Q64 117 51 104Z" fill={skin}/>
    <path d="M51 90H77V102Q65 111 51 101Z" fill={warm} opacity=".35"/>
    <Clothes type={p.clothes} color={palettes.suit[p.suit]}/>
    <Pair>
      <ellipse cx="31" cy="66" rx="10" ry="11" fill={skin}/>
      <path d="M26 65Q26 59 32 64L33 71" stroke={warm} opacity=".35" strokeWidth="2.7"/>
    </Pair>
    <path d="M32 53C32 32 44 20 64 20C84 20 96 32 96 53V71C96 94 79 104 64 104C49 104 32 94 32 71Z" fill={skin}/>
    <path d="M86 35Q96 40 96 56V72Q94 104 61 104Q89 99 89 68V49Z" fill="#762515" opacity=".12"/>
    <path d="M38 43Q65 34 90 43" stroke={warm} opacity=".095" strokeWidth="4"/>
    <Beard type={p.beard} color={hair}/>
    <Hair type={p.hair} color={hair}/>
    <Headwear type={p.hat} color={palettes.hatColor[p.hatColor]}/>
    <Face mood={p.expression} brow={p.hairColor === 9 ? "#998d85" : hair}/>
    {p.beard >= 2 && <Pair><path fill={hair} d={p.beard === 6
      ? "M65 80Q62 74 55 78Q46 85 43 79Q42 90 58 85Q64 83 65 80"
      : "M65 80Q63 76 57 77Q51 77 45 87Q53 82 60 83Q64 83 65 80"}/></Pair>}
    <Glasses type={p.glasses} color={palettes.frames[p.frames]}/>
  </svg>;
}
