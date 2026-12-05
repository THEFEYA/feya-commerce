import {getImageProps, type ImageProps} from 'next/image';

type Props = Pick<ImageProps, 'alt' | 'width' | 'height' | 'fill' | 'className' | 'draggable'> & {
  src: string;
  mobileMaxWidth: number;
  mobileSizes: string;
  preload?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
};

export function EditorialPicturePreload({src, mobileSizes, mobileMaxWidth}: Pick<Props, 'src' | 'mobileSizes' | 'mobileMaxWidth'>) {
  const image = {src, alt: '', fill: true};
  const mobile = getImageProps({...image, sizes: mobileSizes}).props;
  const original = getImageProps({...image, unoptimized: true}).props;
  return <>
    <link rel="preload" as="image" media={`(max-width: ${mobileMaxWidth}px)`} imageSrcSet={mobile.srcSet} imageSizes={mobile.sizes} fetchPriority="high"/>
    <link rel="preload" as="image" media={`(width > ${mobileMaxWidth}px)`} href={original.src} fetchPriority="high"/>
  </>;
}

/** Serve the approved master on wide screens and a correctly sized copy on phones. */
export function EditorialPicture({mobileMaxWidth, mobileSizes, preload = false, fetchPriority, ...image}: Props) {
  const mobile = getImageProps({...image, sizes: mobileSizes}).props;
  const priority = preload ? 'high' : fetchPriority;
  const original = getImageProps({
    ...image, unoptimized: true, loading: priority === 'high' ? 'eager' : 'lazy', fetchPriority: priority,
  }).props;
  const mobileMedia = `(max-width: ${mobileMaxWidth}px)`;

  return <>
    {preload && <EditorialPicturePreload src={image.src} mobileMaxWidth={mobileMaxWidth} mobileSizes={mobileSizes}/>}
    <picture style={{display: 'contents'}}>
      <source media={mobileMedia} srcSet={mobile.srcSet} sizes={mobile.sizes}/>
      <img {...original}/>
    </picture>
  </>;
}
