import type { ReactNode } from "react";
import { mix } from "./paint";

type Props = { type: number; color: string; id: string; small: boolean };
const light = "#fff3d6";
const shadow = "#1e111d";

function Mirror({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(128 0) scale(-1 1)">{children}</g></>;
}

const cuts = [
  "M30 54Q24 38 39 28Q50 19 65 19Q84 18 93 32Q100 38 97 58L93 65L90.5 46L84 36Q67 46 40 41L36 49L34 65Z",
  "M30 56C21 50 25 40 29 38C26 30 34 26 38 26Q43 19 50 20C66 16 88 18 94 31C101 34 104 43 99 47L94 64L90 45Q85 41 84 37Q75 42 68 38Q64 44 54 41Q45 46 39 41L36 51L34 65Z",
  "M30 54Q25 39 39 27Q58 12 83 24Q102 36 97 56L94 64L90.4 45L84 38Q81 36 79 37Q64 39 49 37Q45 36 42 40L37 46L34 64Z",
  "M28 52Q25 37 40 26C53 16 78 16 90 28Q101 38 99 54L94 64L90 44L85 37Q81 35 77 37Q63 40 48 37Q37 36 34 63Z",
  "M30 55Q26 32 46 26Q34 34 34 64ZM98 55Q102 32 82 26Q94 34 94 64Z",
  "M30 55C24 46 31 36 34 33C29 29 33 21 41 20Q39 25 47 23C58 20 81 11 89 29Q102 40 97 57L94 65L91 46L84 36Q74 43 62 44Q47 47 40 41L36 49L34 65Z",
];

export function Hair({ type, color, id, small }: Props) {
  const dark = mix(color, shadow, .45);
  const glint = mix(color, light, .42);
  return <>
    <defs>
      <linearGradient id={id+"-locks"} x1="0" x2="1" y1=".6" y2=".36">
        <stop stopColor={dark}/><stop offset=".16" stopColor={color}/>
        <stop offset=".36" stopColor={mix(color,light,.23)}/>
        <stop offset=".71" stopColor={color}/><stop offset=".98" stopColor={dark}/>
      </linearGradient>
    </defs>
    <path d={cuts[type]} transform="translate(.3 1.65)" fill={shadow} opacity=".18"/>
    <path d={cuts[type]} fill={"url(#"+id+"-locks)"}/>
    {!small && type !== 4 && <g opacity=".64">
      <path fill={dark} d="M85 32Q93 41 94 55Q95 38 85 32M39 36Q32 39 32 51Q34 41 39 36"/>
      <path stroke={glint} strokeWidth=".78" d="M31 48Q31 41 37 36M93 37Q96 41 96 50"/>
    </g>}
    {type === 0 && !small && <>
      <path d="M34 40C61 45 74 35 80 29Q63 38 34 40M80 29Q85 31 87 36Q81 32 77 32" fill={dark} opacity=".75"/>
      <path d="M37 37C49 36 59 36 71 30Q55 40 37 37" fill={glint}/>
      <path d="M43 33Q50 34 58 31M47 40Q58 39 62 37M79 28Q89 31 91 38" stroke={glint} strokeWidth=".58"/>
    </>}
    {type === 1 && <g>{[[32,42],[39,36],[46.5,36.5],[56.8,36.6],[66.8,34.5],[76,33],[87,35.8],[95,41]].map(([x,y],i) =>
      <g key={i} transform={"translate("+x+" "+y+") rotate("+(i*83 % 180)+")"}>
        <path d="M-6 1C-7 -4 -3 -7 .7 -6.4Q8 -6 6.5 1C6 7 .8 8 -3.8 5Q-6 4 -6 1Z" fill={i%2 ? color : mix(color,light,.055)}/>
        {!small && <>
          <path d="M-5 3C-1 8 6 4 4 0C4 4 -.4 5 -5 3M-4 -2Q-1 -5 3 -2Q-1 -3 -2.5 0Z" fill={dark}/>
          <path d="M-5 1Q-6 -3 -.4 -5Q-4 -3 -5 1" fill={glint}/>
        </>}
      </g>)}</g>}
    {type === 2 && !small && <path stroke={glint} strokeWidth=".72" opacity=".73"
      d="M40 37l-1 -2M43 35l-1 -2M46 36l-1 -2M49 35l-1 -2M52 36l-.6 -2M56 36l-.6 -2M59 35v-2M62 36v-2M66 36v-2M69 36l.5 -2M72 35l1 -2M75 36l1 -2M78 34l.8 -2M82 35l1 -1"/>}
    {type === 3 && <Mirror>
      <path d="M33.6 41C24 47 34 58 28 67C21.7 76 35.8 81.5 28.7 89.7C39.5 84.9 28.6 78 33 72C41 63 32 51 38 40Z" fill={color}/>
      <path d="M30 53C32.5 64 25 68 27.9 73C30 77 34.9 80 31 85C32 78 22 76.5 26.7 67C30.2 62.3 30 59.9 30 53ZM34.4 56C39 68 27 70 32 76Q31 73 34.4 70Q40 63 34.4 56" fill={dark}/>
      {!small && <path d="M30.9 48C30 55 35 61 29.6 68M29.5 71Q28 73 31 76M32.8 79Q36 83 31.7 87.1" stroke={glint} strokeWidth=".92"/>}
    </Mirror>}
    {type === 4 && !small && <Mirror>
      <path d="M30.3 51Q28 37 40.5 30M32 48Q32.5 39 36 37" stroke={glint} strokeWidth=".72"/>
    </Mirror>}
    {type === 5 && !small && <>
      <path fill={dark} d="M35 30C37 46 64 41 78 34Q39 53 35 30M39 28Q45 37 68 28Q46 41 39 28"/>
      <path fill={glint} d="M34 26Q36 38 52 37Q35 40 34 26M54 37Q73 32 77 29Q71 36 54 37"/>
      <path d="M43 42Q59 46 73 38M37 30Q39 35 48 35" stroke={glint} strokeWidth=".72"/>
    </>}
  </>;
}

// The outside of the beard changes with the cut. The common cheek line
// leaves the whole mouth free to change expression behind the moustache.
const hems = [
  "", "C35 87 43 93 55 100Q64 105 73 100C85 93 93 87 95 70",
  "C35 88 44 97 55 102Q64 106 73 102C84 97 93 88 95 70",
  "C33 92 43 108 64 108C85 108 95 92 95 70",
  "Q32 90 42 101L42 104L48 108L52 112L54 111Q60 116 65 117L68 115L72 116L79 110L82 109L85 103Q96 91 95 70",
  "C34 92 42 98 64 114C86 98 94 92 95 70",
];

export function Beard({ type, color, id, small }: Props) {
  if (type === 0 || type === 6) return null;
  const short = type === 1;
  const goatee = type === 7;
  const long = type === 4 || type === 5;
  const outline = goatee ? "M49.3 85L53.6 89Q64 99 74.4 89L78.7 85L76.6 99Q64 110 51.4 99Z"
    : "M33 70"+hems[type]+"L94 57Q90.5 75 79.6 79C76 80.3 77.3 85 73.2 89Q64 97 54.8 89C50.7 85 52 80.3 48.4 79Q37.5 75 34 57Z";
  const dark = mix(color,shadow,.56);
  const glint = mix(color,light,.31);
  return <g opacity={short ? .39 : 1}>
    <defs>
      <radialGradient id={id+"-beard"} cx=".33" cy=".36" r=".72">
        <stop stopColor={glint}/><stop offset=".58" stopColor={color}/>
        <stop offset="1" stopColor={dark}/>
      </radialGradient>
    </defs>
    <path d={outline} fill={"url(#"+id+"-beard)"}/>
    {!small && !goatee && (short ? <Mirror>
      <path d="M37 78l.3 1M39 81l.5 1M40 78l.6 1M43 83l.4 1M44 87l.6 1M46 81l.65 1M48 85l.7 1M47 90l.6 1M51 89l.6 1M51 93l.55 1M55 95l.4 1M58 98l.35 1M59 94l.25 1M62 97v1" stroke={dark} strokeWidth="1"/>
    </Mirror> : <>
      <Mirror>
        <path fill={dark} opacity=".74" d="M37 74Q42 85 50 87Q43 82 43 79L44 82Q40 79 37 74M41 84Q46 94 56 96Q47 90 47 87L47 90Q44 88 41 84"/>
        <path stroke={glint} strokeWidth=".75" d="M36.4 73.3Q38 80.7 44 85M37.6 81Q39 85 41 86.5M40 84Q42 89 47.3 92M43.5 86L46.8 89M47.3 92.9Q50.2 95.3 52 95.7M50.7 93Q53 95 56.2 95.5" opacity=".59"/>
        {long && <path d="M41 91Q46 101 51.5 104Q46 98 47 95L47 98ZM51 96Q54 103 59 105Q55 101 55 97L55 100Z" fill={dark} opacity=".7"/>}
      </Mirror>
      <path d="M50 91Q55 98 63 101Q53 99 50 91M58 94Q61 96 64 96L63 94L67 97Q60 97 58 94" fill={glint} opacity=".54"/>
      {long && <path d="M48 97Q53 106 61 109M53 100Q54 103 58 104M57 99Q59 105 63 107M62 99L64 103M68 102L73 98" stroke={glint} opacity=".68" strokeWidth=".87"/>}
    </>)}
    {!small && goatee && <path d="M53 92Q57 99 63 100Q55 100 53 92" fill={glint}/>}
    {!short && <path d="M59.7 91.7Q64 90.4 68.3 91.7L66.6 95H61.4Z" fill={color}/>}
  </g>;
}

export function Moustache({ type, color, id, small }: Props) {
  const sweep = type === 6;
  const shape = sweep
    ? "M64.3 78.7C57 71 50 86 43 78.6C45.6 89 56 81.1 60 81.4Q63 81.4 64.3 78.7"
    : "M64.25 78.7C61.6 73.2 53.1 76.5 47.5 83.9C51.3 81.1 54.9 80.9 56.6 80.1L55.6 80.8Q63.4 80.4 64.25 78.7";
  return <g>
    <defs>
      <linearGradient id={id+"-moustache"} x1=".42" x2=".6" y2="1">
        <stop stopColor={mix(color,light,.2)}/><stop offset=".6" stopColor={color}/>
        <stop offset="1" stopColor={mix(color,shadow,.42)}/>
      </linearGradient>
    </defs>
    <Mirror>
      {!small && <path d={shape} transform="translate(0 1)" fill="#681b15" opacity=".33"/>}
      <path fill={"url(#"+id+"-moustache)"} d={shape}/>
      {!small && <path d={sweep ? "M61 77.8Q59 77.1 53 80.3" : "M61 77.1Q57.7 76.9 53.7 79M59.7 78.4L57.1 79.1"} stroke={light} opacity=".31" strokeWidth=".72"/>}
    </Mirror>
  </g>;
}
