export const instant = true;

import type {Metadata} from 'next';
import {CollectionsDirectoryV13} from '@/components/CollectionsDirectoryV13';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';

export async function generateMetadata():Promise<Metadata>{
  return{
    title:'TheFEYA Collections',
    description:'Browse the main TheFEYA product, festival and performance collections from one curated directory.',
    alternates:{canonical:'/collections'},
    robots:await releaseRobotsForPath('/collections'),
  };
}

export default function CollectionsHubPage() {
  return <CollectionsDirectoryV13/>;
}
