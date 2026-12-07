/** Dedicated, full-resolution photographic illustrations, not crops from a
 * rendered web-page mockup. Local WebP assets are served without upscaling.
 * The neighboring semantic instructions describe each measurement.
 */
import Image from 'next/image';
import s from './sizeGuide.module.css';

export type Measure = 'bust'|'waist'|'hips'|'height';

const photos = {
  bust: {src:'/editorial/size-guide/bust-v3.webp',width:626,height:415},
  waist: {src:'/editorial/size-guide/waist-v3.webp',width:625,height:415},
  hips: {src:'/editorial/size-guide/hips-v3.webp',width:626,height:419},
  height: {src:'/editorial/size-guide/height-v3.webp',width:625,height:419},
} as const;

export function MeasureFigure({kind}:{kind:Measure}) {
  const photo=photos[kind];
  return <span className={s.measureArt} data-measure-art={kind} aria-hidden="true">
    <Image src={photo.src} alt="" width={photo.width} height={photo.height} unoptimized loading="eager"/>
  </span>;
}
