import { mix } from "./paint";

type ClothesProps = { type: number; color: string; id: string; small: boolean };
const white = "#fffdf6";
const shade = "#070e22";
const shoulder = "M7 135Q9 112 28 105L49 96Q64 118 79 96L100 105Q119 112 121 135Z";
const crew = "M45 98C48 117 80 117 83 98";
const vestTrim = "M46 98Q51 110 64 120Q77 110 82 98";

export function Clothes({ type, color, id, small }: ClothesProps) {
  const suit = type === 0 || type >= 4;
  const vest = type === 2;
  const sweater = type === 3;
  const bow = type === 5;
  const necktie = type === 0 || type === 1;
  const silk = type === 1 ? color : "#b44332";
  const brush = (part: string) => id + "-wear-" + part;
  const paint = (part: string, flat: string) => small ? flat : `url(#${brush(part)})`;
  const cloth = paint("cloth", color);
  const shirt = paint("cotton", "#f4f6fc");
  const knot = paint("silk", silk);

  return <g>
    {!small && <defs>
      {type !== 1 && <linearGradient id={brush("cloth")} x1="18%" y1="8%" x2="84%" y2="85%">
        <stop stopColor={mix(color, white, .29)}/>
        <stop offset=".29" stopColor={color}/>
        <stop offset=".6" stopColor={mix(color, shade, .22)}/>
        <stop offset="1" stopColor={mix(color, shade, .49)}/>
      </linearGradient>}
      {!sweater && <linearGradient id={brush("cotton")} x1="30%" y1="4%" x2="67%" y2="95%">
        <stop stopColor="#c2cadd"/>
        <stop offset=".4" stopColor="#fffefa"/>
        <stop offset=".75" stopColor="#eff3fb"/>
        <stop offset="1" stopColor="#b5bed1"/>
      </linearGradient>}
      {suit && <linearGradient id={brush("lapel")} x1="20%" y1="48%" x2="81%" y2="66%">
        <stop stopColor={mix(color, white, .22)}/>
        <stop offset=".48" stopColor={mix(color, white, .1)}/>
        <stop offset="1" stopColor={mix(color, shade, .36)}/>
      </linearGradient>}
      {(necktie || bow) && <linearGradient id={brush("silk")} x1="0%" y1="0%" x2="95%" y2="48%">
        <stop stopColor={mix(silk, shade, .42)}/>
        <stop offset=".4" stopColor={mix(silk, white, .24)}/>
        <stop offset=".62" stopColor={silk}/>
        <stop offset="1" stopColor={mix(silk, shade, .4)}/>
      </linearGradient>}
    </defs>}

    <path d={shoulder} fill={suit || sweater ? cloth : shirt}/>
    {!small && <>
      <path fill={shade} opacity=".15" d="M33 107Q29 111 28 123L22 125ZM95 107Q99 111 100 123L106 125Z"/>
      <path stroke={white} opacity=".33" strokeWidth=".75" d="M20 111.1Q24 107.6 42 100.5"/>
    </>}

    {sweater ? <>
      <path d="M45 98Q64 119 83 98C82 120 46 120 45 98" fill={mix(color, shade, .48)}/>
      <path d={crew} fill="none" stroke={mix(color, shade, .3)} strokeWidth="7"/>
      {!small && <>
        <path d={crew} stroke={mix(color, white, .19)} strokeWidth="5" strokeDasharray="1 1.05" strokeLinecap="butt"/>
        <path d="M42 102C47 122 81 122 86 102" stroke={mix(color, white, .35)} strokeWidth=".75"/>
        <path d="M28 108L41 125M100 108L87 125" stroke={shade} opacity=".25" strokeWidth="1.3"/>
      </>}
    </> : <>
      {suit && <path d="M42 99L49 96Q64 116 79 96L86 99L74 132H54Z" fill={shirt}/>}
      {vest && <>
        <path d="M32 103L47 97Q53 112 64 118Q75 112 81 97L96 103Q91 115 96 131H32Q37 115 32 103" fill={cloth}/>
        <path d={vestTrim} stroke={mix(color, shade, .33)} strokeWidth="5"/>
        {!small && <path d={vestTrim} stroke={mix(color, white, .2)} strokeDasharray="1 1" strokeLinecap="butt" strokeWidth="3.5"/>}
      </>}
      {!necktie && !small && <>
        <path stroke="#b0bace" strokeWidth=".8" d={vest ? "M61 105V114" : "M61 105V130M67 105V130"}/>
        <circle fill="#9ea9c0" cx="64" cy={vest ? 112 : bow ? 122 : 118} r="1.35"/>
      </>}

      <path fill={shade} opacity=".14" d="M45 101L50 118L64 107L78 118L83 101Z"/>
      {necktie && <>
        <path fill={knot} d="M61 112H67L72 132H56Z"/>
        <path fill={knot} d="M56 107Q64 104 72 107L67 115H61Z"/>
        {!small && <>
          <path fill={shade} opacity=".28" d="M61 115H67L67.6 118L64 116L63 122L62 116L60 118Z"/>
          {type === 0 && <path stroke="#ffdeb3" strokeWidth="1.2" strokeLinecap="butt" opacity=".68" d="M59.1 122L67.5 117M57.4 128L68.8 121.2"/>}
        </>}
      </>}
      <path fill={shirt} d="M44 100L50 94Q52 100 62 105L51 116ZM84 100L78 94Q76 100 66 105L77 116Z"/>
      {!small && <path fill="#8992ad" opacity=".36" d="M51 116L62 105Q57 108 51 111L45 100ZM77 116L66 105Q72 109 77 110L82 103Z"/>}

      {suit && <>
        <path fill={shade} opacity=".45" d="M41 107L30 111L53 131H61L46 100ZM87 107L98 111L75 131H67L82 100Z"/>
        <path fill={paint("lapel", mix(color, white, .16))}
          d="M47 95L32 106L42 108L32 111L59 132Q49 112 47 95ZM81 95L96 106L86 108L96 111L69 132Q79 112 81 95Z"/>
        {!small && <>
          <path fill={shade} opacity=".23" d="M81 95L96 106L86 108L96 111L69 132Q79 112 81 95Z"/>
          <path stroke={white} strokeOpacity=".38" strokeWidth=".68" d="M34 106L42 108L33 111L54 128M81 96Q80 111 70 130"/>
          <path stroke={shade} strokeWidth="1" strokeOpacity=".62" d="M84 111L88 112.5"/>
        </>}
      </>}
      {bow && <>
        <path fill={knot} d="M64 111C49 102 47 104 49 116Q49 124 64 115Q79 124 79 116C81 104 79 102 64 111"/>
        {!small && <path fill={shade} opacity=".4" d="M52 110L63 112L52 116L56 113ZM76 110L65 112L76 116L72 113Z"/>}
        <rect x="60" y="108" width="8" height="10" rx="2.7" fill={knot}/>
      </>}
    </>}
  </g>;
}
