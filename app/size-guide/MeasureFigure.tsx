/** Photographic crops from the owner's approved Size Guide concept.
 * A single verified, 6 KB WebP atlas contains four 192 × 144 tiles.
 * The text beside the illustration conveys the measurement instructions.
 */
import Image from 'next/image';
import s from './sizeGuide.module.css';

export type Measure = 'bust'|'waist'|'hips'|'height';

export function MeasureFigure({kind}:{kind:Measure}) {
  return <span className={s.measureArt} data-measure-art={kind} aria-hidden="true">
    <Image src="/editorial/size-guide/measurements.webp" alt="" width={384} height={288} unoptimized loading="eager"/>
  </span>;
}
