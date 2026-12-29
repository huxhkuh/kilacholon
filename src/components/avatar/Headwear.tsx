import { mix } from "./paint";

type Props = { type: number; color: string; id: string; small: boolean };

const dark = "#100d19";
const light = "#fcf4e4";

function Kippah({ type, color, id, small }: Props) {
  const large = type === 2;
  const knit = type === 1;
  const dome = large
    ? "M26.8 46C27.5 26 44 13 64 13C84 13 100 24 101.2 46Q65 24 26.8 46Z"
    : "M35.5 33.5C36.8 21 50 13.5 64 13.5C79 13.5 91.7 21.5 92.5 33.5Q64 20 35.5 33.5Z";
  const edge = large ? "M27 45.5Q65 23.5 101 45.5" : "M36 33Q64 19.5 92 33";
  return <g>
    <path fill={dark} opacity=".22" d={large
      ? "M29 44Q64 21 99 44L98 50Q66 27 30 49Z"
      : "M37 32Q65 17 91 32L91 36Q66 24 37 36Z"} />
    <path fill={`url(#${id}-felt)`} d={dome} />
    {!small && <g fill="none">
      <path d={large
        ? "M42 37Q47 19 62 13.5Q78 20 85 37M64 14V34"
        : "M47 28Q50 18 63 14Q77 18 81 28"}
        stroke={dark} strokeWidth=".9" opacity=".24" />
      <path d={large
        ? "M43 37Q48 19 62 13.5Q79 20 86 37M65 17V34"
        : "M48 28Q51 18 63 14Q78 18 82 28"}
        stroke="#fff" strokeWidth=".55" opacity=".15" />
      <path d={edge} stroke={dark} opacity=".32" strokeWidth="1.3" />
      <path d={edge} transform="translate(0 -1.2)" stroke={light} opacity=".22" strokeWidth=".55" />
    </g>}
    {knit && <g fill="none">
      <path d="M36.6 29Q64 14.4 91.4 29L92 31Q64 17.9 36 31Z" fill={mix(color, dark, .45)}/>
      <path d="M38.2 28.3Q64 15 89.8 28.3" stroke="#f5cd92" strokeWidth="2.3"
        strokeLinecap="butt" strokeDasharray={small ? "4 1" : "1.3 1.2"}/>
      {!small && <path d="M39.7 25.2Q64 12.9 88.3 25.2M38.5 30.8Q64 18 89.5 30.8"
        stroke="#fff0c1" strokeWidth=".9" strokeDasharray=".4 1.9" opacity=".87"/>}
    </g>}
  </g>;
}

function FeltHat({ type, color, id, small }: Props) {
  const dent = type === 3;
  const crown = dent
    ? "M31 35L35.6 13C37 6 41 5 48 7L59 10Q64 11.5 69 10L80 7C87 5 91 6 92.4 13L97 35Z"
    : "M31.5 35C31.5 13 45 5.5 64 5.5C83 5.5 96.5 13 96.5 35Z";
  const brim = dent
    ? "M10.8 30C24 26 41.8 33.2 64 33.2S104 28.7 116.5 28.2C120.5 29.3 116.1 36.3 104 39Q65 48.9 26.5 39C16.8 36.4 10.5 33.5 10.8 30Z"
    : "M15 31.3C31 30 44 33 64 33Q97 33.1 113 31.2C112 39.4 89 43 64 43S16 39.4 15 31.3Z";
  const edge = dent
    ? "M11 30.3C26 34.1 48.5 37.7 64 37.4S102 34 116.5 28.5"
    : "M15.2 31.8Q64 43.5 112.8 31.8";
  return <>
    <path d="M27 36Q64 43 101 36L99.5 44Q74 52.2 29 43Z" fill={dark} opacity=".19"/>
    <path d={crown} fill={`url(#${id}-felt)`}/>
    {dent && !small && <>
      <path d="M37.8 23C38 18 39 11.2 43.5 10C48.5 9.6 55.8 15.3 61 18C51 16.3 45 18 37.8 23Z" fill={`url(#${id}-pinch)`}/>
      <path d="M90.3 23C89.4 16 89 11.6 84.7 10C79.6 9.6 72.6 15.5 67 18C76 16.5 82.6 17.2 90.3 23Z" fill={`url(#${id}-pinch)`}/>
      <path d="M37 15Q38 5.5 48.5 8.5L60 11.8Q45 9.1 43.1 9.5Q40.2 9.7 37 15Z" fill={light} opacity=".21"/>
    </>}
    <path d="M33.4 23.2Q64 28.4 94.6 23.2L97 35Q64 40 31 35Z" fill={mix(color, dark, .57)}/>
    {!small && <>
      <path d="M33 24.1Q51 27.3 73 26.4L73 34Q53 35 31.5 31Z" fill={light} opacity=".065"/>
      <path d="M33 24Q52 27.5 77 26.1" stroke={light} opacity=".18" strokeWidth=".58" fill="none"/>
      <path d="M78 25.8Q83 25.6 87 28Q90 25.1 94 24.5L95 32L88 31L78 34Z" fill={dark} opacity=".62"/>
      <path d="M78 25.8L86.5 28.2L78.5 27.7ZM89 28L94 24.5L94 26Z" fill={light} opacity=".21"/>
      <path d="M85.6 26.9L89 26.4L89.5 31.2L86 31.6Z" fill={mix(color, dark, .25)}/>
    </>}
    <path d={brim} fill={mix(color, dark, .65)} />
    <path d={brim} transform="translate(0 -1.1)" fill={`url(#${id}-brim)`}/>
    {!small && <path d={edge} fill="none" stroke={light} strokeWidth=".8" opacity=".38"/>}
  </>;
}

// Long sweeping hairs with uneven groups of highlights follow the curved fur band.
const fur = Array.from({ length: 61 }, (_, n) => {
  const x = 22 + n * 1.4;
  const offset = (x - 64) / 40;
  const y = 11 + 8 * offset ** 2 + Math.sin(n * 3.75) * 3;
  const sweep = offset * 2.5 + Math.sin(n * .75) * 1.1;
  const length = 17 + Math.cos(n * .75) * 4;
  const width = 1.3 + Math.sin(n * .58) * .75;
  return `M${x.toFixed(1)} ${(y + length).toFixed(1)}q${(-sweep).toFixed(1)} -8 ${sweep.toFixed(1)} ${(-length).toFixed(1)}q${(-sweep * 2 + width).toFixed(1)} ${(length - 8).toFixed(1)} ${(-sweep).toFixed(1)} ${length.toFixed(1)}Z`;
});
const furLights = fur.filter((_, n) => n % 3 === 1).join("");
const furMids = fur.filter((_, n) => n % 3 === 2).join("");
const furDarks = fur.filter((_, n) => n % 3 === 0).join("");

function Shtreimel({ color, id, small }: Props) {
  return <>
    <path d="M28 36Q64 28 100 36L99 49Q67 39 29 49Z" fill={dark} opacity=".24"/>
    <path d="M22.6 45Q19 40 19.1 35.4Q16.5 31 18 26Q16 17 25 16Q28 13 34 13Q38 9 44 10Q46 7 53 8Q58 5.8 64 6.6Q70 5.7 76 8Q82 7 86 10Q92 9.3 96 13Q103 12.6 106 17Q112 20 110 26Q112 31 109 36Q109.5 40.6 105 45Q65 34 22.6 45Z"
      fill={`url(#${id}-felt)`}/>
    {!small && <>
      <path fill={dark} opacity=".34" d={furDarks}/>
      <path fill="#d7a474" opacity=".28" d={furMids}/>
      <path fill="#ffcf9a" opacity=".36" d={furLights}/>
    </>}
    <path d="M19.8 38.6Q61 24.8 108.8 38.6Q108 43 105 45.6Q62 37.1 23 45.6Q20 43 19.8 38.6Z" fill={`url(#${id}-brim)`}/>
    {!small && <path d="M22 39.2Q54 28 86 34.4Q51 30 23 41Z" fill={light} opacity=".15"/>}
  </>;
}

export function Headwear({ type, color, id, small }: Props) {
  const props = { type, color, id: id + "-hat", small };
  const pile = type === 5;
  return <>
    <defs>
      <radialGradient id={props.id + "-felt"} cx="30%" cy="20%" r="81%">
        <stop stopColor={mix(color, pile ? "#e7ac74" : "#dae4ff", pile ? .41 : .28)}/>
        <stop offset=".61" stopColor={color}/>
        <stop offset="1" stopColor={mix(color, dark, .57)}/>
      </radialGradient>
      {type === 3 && !small && <linearGradient id={props.id + "-pinch"} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor={dark} stopOpacity=".4"/>
        <stop offset=".93" stopColor={dark} stopOpacity="0"/>
      </linearGradient>}
      {type >= 3 && <linearGradient id={props.id + "-brim"} x1="0" x2=".95" y1="0" y2=".35">
        <stop stopColor={mix(color, light, .13)}/>
        <stop offset=".5" stopColor={mix(color, dark, .18)}/>
        <stop offset="1" stopColor={mix(color, dark, .46)}/>
      </linearGradient>}
    </defs>
    {type < 3 ? <Kippah {...props}/> : pile ? <Shtreimel {...props}/> : <FeltHat {...props}/>}
  </>;
}
