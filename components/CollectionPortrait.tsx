import {getImageProps} from 'next/image';
import type {CSSProperties} from 'react';
import {collectionPortraitSources} from '@/config/collectionPortraitSources';

export type CollectionPortraitKind = keyof typeof collectionPortraitSources;
type MobileSource = { media: string; srcSet: string; sizes: string; type?: string };

const standardSizes = '(max-width: 899px) 58vw, 27vw';
const mobileSizes = '(max-width: 480px) 62vw, 57vw';
const carnivalBase = process.env.NEXT_PUBLIC_FEYA_CARNIVAL_MOBILE_BASE;
const raveBase = '/editorial/mobile-portraits/rave-tops-6993816945-z145-v1';

export function isApprovedRaveTopsFrame(src: string, zoom?: number, position?: string) {
  return src === collectionPortraitSources.raveTops && zoom === 1.45 && position === '50% 16%';
}

function portraitSources(kind: CollectionPortraitKind) {
  const image = {src: collectionPortraitSources[kind], alt: '', fill: true};
  const original = getImageProps({
    ...image,
    sizes: kind === 'raveTops' ? '(max-width: 899px) 90vw, 40vw' : standardSizes,
    unoptimized: kind === 'cyberpunk',
    loading: 'eager',
    fetchPriority: 'high',
  }).props;

  let mobile: MobileSource;
  if (kind === 'raveTops') {
    // These phone variants encode the same 1.45× cover crop and focal point.
    mobile = {
      media: '(max-width: 600px)',
      srcSet: raveBase + '-640.webp 640w, ' + raveBase + '-1024.webp 1024w',
      sizes: '(max-width: 480px) 295px, (max-width: 550px) 300px, 57vw',
    };
  } else if (kind === 'carnival' && carnivalBase) {
    mobile = {
      media: '(max-width: 899px)', type: 'image/avif',
      srcSet: carnivalBase + '-480.avif 480w, ' + carnivalBase + '-731.avif 731w',
      // This 731:960 cutout uses contain inside the 295/300px-high mobile figure.
      sizes: '(max-width: 480px) min(225px, calc(62vw - 12.4px)), 229px',
    };
  } else {
    const responsive = getImageProps({...image, sizes: mobileSizes}).props;
    mobile = {media: '(max-width: 899px)', srcSet: responsive.srcSet!, sizes: mobileSizes};
  }
  return {original, mobile};
}

export function templatePortraitSizes(zoom?: number, layout?: 'centered' | 'compact' | 'festivalPortrait') {
  if (layout === 'festivalPortrait') return '(max-width: 899px) 71vw, 41vw';
  return zoom && zoom > 1 ? '(max-width: 899px) 90vw, 40vw' : standardSizes;
}

export function MobileTemplatePortraitPreload({src, zoom}: {src: string; zoom?: number}) {
  const {props} = getImageProps({src, alt: '', fill: true, sizes: templatePortraitSizes(zoom)});
  return <link rel="preload" as="image" media="(max-width: 899px)" fetchPriority="high"
    href={props.srcSet ? undefined : props.src} imageSrcSet={props.srcSet} imageSizes={props.sizes}/>;
}

export function CollectionPortraitPreload({kind}: {kind: CollectionPortraitKind}) {
  const {original, mobile} = portraitSources(kind);
  const desktopMedia = kind === 'raveTops' ? '(width > 600px)' : '(width > 899px)';
  return <>
    <link rel="preload" as="image" media={mobile.media} type={mobile.type}
      imageSrcSet={mobile.srcSet} imageSizes={mobile.sizes} fetchPriority="high"/>
    <link rel="preload" as="image" media={desktopMedia} href={original.srcSet ? undefined : original.src}
      imageSrcSet={original.srcSet} imageSizes={original.sizes} fetchPriority="high"/>
  </>;
}

type PortraitProps = {kind: CollectionPortraitKind; className: string; style?: CSSProperties; testId?: string};

export function CollectionPortrait({kind, className, style, testId}: PortraitProps) {
  const {original, mobile} = portraitSources(kind);
  return <picture style={{display: 'contents'}}>
    <source {...mobile}/>
    <img {...original} alt="" className={className} style={{...original.style, ...style}}
      data-collection-portrait="" data-testid={testId}/>
  </picture>;
}
