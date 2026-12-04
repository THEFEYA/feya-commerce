import { COLLECTION_DISCOVERY_PATHS } from '@/config/collectionDiscoveryPaths';

export interface CollectionTile {
  id: string;
  label: string;
  lines: string[];
  href: string;
  cutout: string;
  tone: string;
}

export const HOME_COLLECTION_START = 'go-go-dancer';

export const HOME_COLLECTIONS: CollectionTile[] = [
  {
    id: 'futuristic-outfits',
    label: 'Futuristic Outfits',
    lines: ['Futuristic', 'Outfits'],
    href: '/shop?style=Futuristic',
    cutout: '/editorial/home-couture/futuristic-card-cutout-v1.webp',
    tone: '#7d8893',
  },
  {
    id: 'go-go-dancer',
    label: 'Go-Go Dancer',
    lines: ['Go-Go', 'Dancer'],
    href: COLLECTION_DISCOVERY_PATHS.goGo,
    cutout: '/editorial/home-couture/go-go-dancer-card-cutout-v1.webp',
    tone: '#b48a52',
  },
  {
    id: 'drag-queen',
    label: 'Drag Queen',
    lines: ['Drag', 'Queen'],
    href: '/shop?performance=Drag%20Queen',
    cutout: '/editorial/home-couture/drag-queen-card-cutout-v1.webp',
    tone: '#b2477d',
  },
  {
    id: 'stage-fashion',
    label: 'Stage & Fashion',
    lines: ['Stage &', 'Fashion'],
    href: '/collections/performance-costumes',
    cutout: '/editorial/home-couture/stage-fashion-card-cutout-v2.webp',
    tone: '#7d7a7c',
  },
  {
    id: 'festival-outfits',
    label: 'Festival Outfits',
    lines: ['Festival', 'Outfits'],
    href: '/collections/festival-outfits',
    cutout: '/editorial/home-couture/festival-card-cutout-v2.webp',
    tone: '#c08d4e',
  },
  {
    id: 'rave-outfits',
    label: 'Rave Outfits',
    lines: ['Rave', 'Outfits'],
    href: '/collections/rave-outfits',
    cutout: '/editorial/home-couture/rave-card-cutout-v1.webp',
    tone: '#8d86a3',
  },
  {
    id: 'cyberpunk-outfits',
    label: 'Cyberpunk Outfits',
    lines: ['Cyberpunk', 'Outfits'],
    href: '/collections/cyberpunk-outfits',
    cutout: '/editorial/home-couture/cyberpunk-card-cutout-v1.webp',
    tone: '#4f6f8c',
  },
  {
    id: 'burning-man-outfits',
    label: 'Burning Man Outfits',
    lines: ['Burning Man', 'Outfits'],
    href: '/collections/burning-man-outfits',
    cutout: '/editorial/home-couture/burning-man-card-cutout-v2.webp',
    tone: '#a98a64',
  },
  {
    id: 'carnival-costumes',
    label: 'Carnival Costumes',
    lines: ['Carnival', 'Costumes'],
    href: '/collections/carnival-costumes',
    cutout: '/editorial/home-couture/carnival-card-cutout-v1.webp',
    tone: '#79607e',
  },
  {
    id: 'cosplay-costumes',
    label: 'Cosplay Costumes',
    lines: ['Cosplay', 'Costumes'],
    href: '/collections/cosplay-costumes',
    cutout: '/editorial/home-couture/cosplay-owner-cutout-v1.webp',
    tone: '#b48a52',
  },
];
