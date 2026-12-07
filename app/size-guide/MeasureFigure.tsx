/** Original lightweight, anatomically placed measurement diagrams.
 * All strokes and labels are vector art, not raster text or product imagery.
 */
export type Measure = 'bust'|'waist'|'hips'|'height';

export function MeasureFigure({kind}:{kind:Measure}) {
  const id='feya-measure-'+kind;
  const shade='url(#'+id+'-body)';
  const rim='url(#'+id+'-rim)';
  const tape='url(#'+id+'-tape)';
  const full=kind==='height';
  // The same mannequin coordinates are used for each detail crop.
  // Bust at y=74, natural waist y=116, seat at y=151.
  const view=kind==='bust'?'24 24 152 94':kind==='waist'?'22 77 156 82':kind==='hips'?'24 111 152 81':'26 0 152 300';
  return <svg viewBox={view} aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id={id+'-body'} x1="0" x2="1" y1=".15" y2=".65">
        <stop stopColor="#171516"/><stop offset=".18" stopColor="#9b8165"/><stop offset=".38" stopColor="#504238"/>
        <stop offset=".64" stopColor="#242123"/><stop offset=".86" stopColor="#554337"/><stop offset="1" stopColor="#d5b18a"/>
      </linearGradient>
      <linearGradient id={id+'-rim'} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f4d8ad"/><stop offset=".5" stopColor="#796049"/><stop offset="1" stopColor="#b99b78"/></linearGradient>
      <linearGradient id={id+'-tape'} x1="0" x2="1" y1="0" y2=".7"><stop stopColor="#b38035"/><stop offset=".35" stopColor="#ffe7a4"/><stop offset=".7" stopColor="#e5ba68"/><stop offset="1" stopColor="#98703c"/></linearGradient>
    </defs>
    <g fill={shade} stroke={rim} strokeWidth=".8" strokeLinejoin="round">
      <path d="M88 31 C85 35 84 41 80 43 L66 49 C58 52 54 57 51 65 L46 100 44 131 43 159 Q42 164 47 166 Q51 166 53 160 L59 132 64 108 69 84 69 64 74 52 86 43 Z"/>
      <path d="M112 31 C115 35 116 41 120 43 L134 49 C142 52 146 57 149 65 L154 100 156 131 157 159 Q158 164 153 166 Q149 166 147 160 L141 132 136 108 131 84 131 64 126 52 114 43 Z"/>
      <path d="M86 29 Q80 41 70 46 Q63 49 67 64 C63 72 63 81 70 91 Q80 106 79 116 C79 128 65 139 65 153 Q64 171 72 184 L79 220 Q81 239 79 255 L77 283 Q76 289 68 292 L66 296 Q74 299 84 296 L88 287 91 261 Q98 242 98 220 L100 184 102 220 Q102 242 109 261 L112 287 116 296 Q126 299 134 296 L132 292 Q124 289 123 283 L121 255 Q119 239 121 220 L128 184 Q136 171 135 153 C135 139 121 128 121 116 Q120 106 130 91 C137 81 137 72 133 64 Q137 49 130 46 Q120 41 114 29 Z"/>
      <path d="M100 4 C86 4 82 13 84 25 Q85 40 100 43 Q115 40 116 25 C118 13 114 4 100 4Z"/>
    </g>
    <g fill="none" stroke="#e0bfa0" strokeWidth=".8" opacity=".58">
      <path d="M70 53 Q81 49 87 56 Q94 61 100 61 Q106 61 113 56 Q119 49 130 53"/>
      <path d="M70 89 Q80 94 91 89 M130 89 Q120 94 109 89 M100 63 L100 89 M86 117 Q100 122 114 117 M71 146 Q100 154 129 146"/>
    </g>
    <g fill="#292529" opacity=".62" stroke="#a48a6f" strokeWidth=".5">
      <path d="M72 48 L80 47 Q88 62 100 66 Q112 62 120 47 L128 48 Q134 66 132 79 Q128 90 119 92 L114 103 Q109 108 100 108 Q91 108 86 103 L81 92 Q72 90 68 79 Q66 66 72 48Z"/>
      <path d="M70 139 Q100 146 130 139 L135 154 Q132 176 122 185 Q113 165 100 166 Q87 165 78 185 Q68 176 65 154Z"/>
    </g>
    {!full&&(()=>{
      const y=kind==='bust'?76:kind==='waist'?116:153;
      const left=kind==='bust'?65:kind==='waist'?78:64;
      const right=200-left;
      const sag=kind==='hips'?6:4;
      return <g>
        <path d={'M '+left+' '+y+' Q 100 '+(y-12)+' '+right+' '+y} fill="none" stroke="#dab77a" strokeWidth="1.5" strokeDasharray="3 2" opacity=".5"/>
        <path d={'M '+left+' '+(y-3)+' Q 100 '+(y+sag-3)+' '+right+' '+(y-3)+' L '+right+' '+(y+4)+' Q 100 '+(y+sag+4)+' '+left+' '+(y+4)+'Z'} fill={tape} stroke="#f1d59d" strokeWidth=".55"/>
        {Array.from({length:Math.floor((right-left)/4)},(_,i)=>{
          const x=left+3+i*4,t=(x-left)/(right-left),dy=4*t*(1-t)*sag;
          return <path key={i} d={'M '+x+' '+(y-2+dy)+' v '+(i%5===0?5:3)} stroke="#62421c" strokeWidth=".65"/>;
        })}
      </g>;
    })()}
    {full&&<g fill="none" stroke="#e6c482" strokeWidth="1.6">
      <path d="M116 5 H148 M134 296 H148" strokeDasharray="3 3" opacity=".85"/>
      <path d="M144 5 V296"/>
      <path d="M140 12 L144 5 148 12 M140 289 L144 296 148 289"/>
    </g>}
  </svg>;
}
