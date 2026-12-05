import {Suspense, type ReactNode} from 'react';
import {MobileTemplatePortraitPreload} from '@/components/CollectionPortrait';
import {COLLECTION_EDITORIAL_ART} from '@/config/collectionEditorialArt';

export const instant = false;

type CollectionParams = Promise<{slug: string}>;

async function RaveOutfitsPortraitHint({params}: {params: CollectionParams}) {
  const {slug} = await params;
  if (slug !== 'rave-outfits') return null;

  const portrait = COLLECTION_EDITORIAL_ART[slug]?.portrait;
  return portrait?.src ? <MobileTemplatePortraitPreload src={portrait.src} zoom={portrait.zoom}/> : null;
}

export default function CollectionLayout({children, params}: {children: ReactNode; params: CollectionParams}) {
  return <>
    <Suspense fallback={null}><RaveOutfitsPortraitHint params={params}/></Suspense>
    {children}
  </>;
}
