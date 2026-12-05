import {getImageProps, type ImageProps} from 'next/image';

type Props = Pick<ImageProps, 'alt' | 'width' | 'height' | 'fill' | 'className' | 'draggable'> & {
  src: string;
  mobileMaxWidth: number;
  mobileSizes: string;
  preload?: boolean;
  fetchPriority?: 'low' | 'auto';
};

/** Serve the approved master on wide screens and a correctly sized copy on phones. */
export function EditorialPicture({mobileMaxWidth, mobileSizes, preload = false, fetchPriority, ...image}: Props) {
  const mobile = getImageProps({...image, sizes: mobileSizes}).props;
  const original = getImageProps({
    ...image, unoptimized: true, loading: preload ? 'eager' : 'lazy', fetchPriority: preload ? 'high' : fetchPriority,
  }).props;
  const mobileMedia = `(max-width: ${mobileMaxWidth}px)`;

  return <>
    {preload && <>
      <link rel="preload" as="image" media={mobileMedia} imageSrcSet={mobile.srcSet} imageSizes={mobile.sizes} fetchPriority="high"/>
      <link rel="preload" as="image" media={`(width > ${mobileMaxWidth}px)`} href={original.src} fetchPriority="high"/>
    </>}
    <picture style={{display: 'contents'}}>
      <source media={mobileMedia} srcSet={mobile.srcSet} sizes={mobile.sizes}/>
      <img {...original}/>
    </picture>
  </>;
}
