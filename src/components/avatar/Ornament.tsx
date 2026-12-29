import type { ReactNode } from "react";
import { palettes, type Portrait } from "./avatar";
import { mix } from "./paint";

export function Pair({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(128 0) scale(-1 1)">{children}</g></>;
}

function Decorations({ decor, gold }: { decor: number; gold: string }) {
  if (!decor) return null;
  if (decor === 1) return <g fill={gold} stroke="#774322" strokeOpacity=".45" strokeWidth=".65">
    <Pair>
      <path d="M52 115Q15 105 11 62" fill="none" stroke="#795432" strokeOpacity=".85" strokeWidth="1.6" />
      <path d="M13 76Q6 67 12 57Q17 64 13 76M17 86Q8 82 8 72Q16 76 17 86M17 86Q13 78 20 70Q24 80 17 86M24 96Q13 94 11 85Q19 86 24 96M24 96Q18 89 26 81Q29 90 24 96M34 106Q24 106 19 97Q29 97 34 106M34 106Q27 100 31 91Q38 96 34 106M47 114Q36 116 30 108Q40 105 47 114M47 114Q37 108 40 101Q46 102 47 114"/>
    </Pair>
  </g>;
  const star = decor === 2;
  const shape = star
    ? "M0 -7L2 -2.5L7 -2L3 1.5L4.5 6.5L0 4L-4.5 6.5L-3 1.5L-7 -2L-2 -2.5Z"
    : "M0 -8Q.8 -.8 6.5 0Q.8 .8 0 8Q-.8 .8 -6.5 0Q-.8 -.8 0 -8Z";
  return <g fill={star ? gold : "#fffbed"} stroke={star ? "#97501a" : "#a67641"} strokeOpacity=".54" strokeWidth=".8">
    {[[19,40,.9],[13,53,.45],[106,31,.55],[112,46,1],[18,88,.53],[104,97,.78]].map(([x,y,s]) =>
      <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d={shape}/>)}
  </g>;
}

type Props = { pick: Portrait; size: number; id: string; children: ReactNode };

// Draw the same circle, textures and border at each preview size. Paint server
// names are local to one avatar, even when a list contains duplicate recipes.
export function Ornament({ pick, id, size, children }: Props) {
  const background = palettes.background[pick.background];
  const texture = pick.texture ?? 0;
  const rim = pick.rim ?? 0;
  const gold = `url(#${id}-gold)`;
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width={size} height={size}
    aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round"
    style={{display:"block",borderRadius:"50%",flexShrink:0}}>
    <defs>
      <clipPath id={id+"-circle"}><circle cx="64" cy="64" r="64"/></clipPath>
      {texture !== 0 && <radialGradient id={id+"-bg"} cx="32%" cy="21%" r="84%">
        <stop stopColor={mix(background, "#fffdee", .62)}/><stop offset=".6" stopColor={background}/>
        <stop offset="1" stopColor={mix(background, "#211e50", .29)}/>
      </radialGradient>}
      {texture > 1 && <pattern id={id+"-texture"} width={texture === 2 ? 13 : 30} height="12" patternUnits="userSpaceOnUse">
        {texture === 2 ? <g fill="#fffcf3"><circle cx="2" cy="2" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/></g>
          : <path stroke="#fff9ec" strokeWidth="1.25" d="M-1 6Q7.5 0 15 6T31 6"/>}
      </pattern>}
      <linearGradient id={id+"-gold"} x1="0" y1=".05" x2=".68" y2=".97">
        <stop stopColor="#a35e20"/><stop offset=".25" stopColor="#ffdf85"/>
        <stop offset=".42" stopColor="#fff2b1"/><stop offset=".67" stopColor="#c97a2e"/>
        <stop offset=".92" stopColor="#f8c75c"/><stop offset="1" stopColor="#995623"/>
      </linearGradient>
    </defs>
    <g clipPath={`url(#${id}-circle)`}>
      <circle cx="64" cy="64" r="64" fill={texture ? `url(#${id}-bg)` : background}/>
      {texture > 1 && <path fill={`url(#${id}-texture)`} opacity=".48" d="M0 0H128V128H0Z"/>}
      {children}
      <Decorations gold={gold} decor={pick.decor ?? 0}/>
      {rim === 1 && <circle cx="64" cy="64" r="61" stroke="#fffff7" strokeWidth="2.3"/>}
      {rim >= 2 && <>
        <circle cx="64" cy="64" r="61.4" stroke="#784425" strokeWidth="5.4"/>
        <circle cx="64" cy="64" r="61.5" stroke={gold} strokeWidth="4.2"/>
        {rim === 3 ? <>
          <circle cx="64" cy="64" r="60.6" stroke="#182d47" strokeWidth="5.6"/>
          <circle cx="64" cy="64" r="60.5" stroke="#ffdc8e" strokeWidth="2.2" strokeDasharray=".1 5.18"/>
          <circle cx="64" cy="64" r="57.3" stroke={gold} strokeWidth="1.4"/>
        </> : <circle cx="64" cy="64" r="62.1" stroke="#fff4c8" strokeWidth=".7"/>}
      </>}
    </g>
  </svg>;
}
