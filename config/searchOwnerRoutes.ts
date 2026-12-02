import type {SearchLandingCandidate} from './searchLandingCandidates.ts';

export type SearchOwnerRouteCode = Extract<
  SearchLandingCandidate['code'],
  | 'SHOULDER_ARMOR'
  | 'FESTIVAL_OUTFITS'
  | 'RAVE_OUTFITS'
  | 'BURNING_MAN_OUTFITS'
  | 'PERFORMANCE_COSTUMES'
  | 'COSTUME_BODYSUITS'
  | 'COSTUME_MASKS'
  | 'COSTUME_HEADPIECES'
  | 'FESTIVAL_SKIRTS'
  | 'COSTUME_BELTS'
  | 'MENS_CHEST_HARNESSES'
  | 'MENS_RAVE_OUTFITS'
  | 'EDC_OUTFITS'
  | 'CARNIVAL_COSTUMES'
  | 'SHOWGIRL_COSTUMES'
  | 'CYBERPUNK_OUTFITS'
  | 'RAVE_TOPS'
>;

export type SearchOwnerRoute = {
  code: SearchOwnerRouteCode;
  currentPath: `/collections/${string}`;
  preferredPath: `/collections/${string}`;
  renameDecision: 'not_required' | 'owner_pending' | 'owner_approved';
  previousPath?: `/collections/${string}`;
};

export const SEARCH_OWNER_ROUTES: readonly SearchOwnerRoute[] = [
  {code:'SHOULDER_ARMOR',currentPath:'/collections/shoulder-armor',preferredPath:'/collections/shoulder-armor',renameDecision:'not_required'},
  {code:'FESTIVAL_OUTFITS',currentPath:'/collections/festival-outfits',preferredPath:'/collections/festival-outfits',renameDecision:'not_required'},
  {code:'RAVE_OUTFITS',currentPath:'/collections/rave-outfits',preferredPath:'/collections/rave-outfits',renameDecision:'not_required'},
  {code:'BURNING_MAN_OUTFITS',currentPath:'/collections/burning-man-outfits',preferredPath:'/collections/burning-man-outfits',previousPath:'/collections/burning-man-looks',renameDecision:'owner_approved'},
  {code:'PERFORMANCE_COSTUMES',currentPath:'/collections/performance-costumes',preferredPath:'/collections/performance-costumes',previousPath:'/collections/stage-outfits',renameDecision:'owner_approved'},
  {code:'COSTUME_BODYSUITS',currentPath:'/collections/bodysuits',preferredPath:'/collections/bodysuits',renameDecision:'not_required'},
  {code:'COSTUME_MASKS',currentPath:'/collections/costume-masks',preferredPath:'/collections/costume-masks',renameDecision:'not_required'},
  {code:'COSTUME_HEADPIECES',currentPath:'/collections/costume-headpieces',preferredPath:'/collections/costume-headpieces',renameDecision:'not_required'},
  {code:'FESTIVAL_SKIRTS',currentPath:'/collections/festival-skirts',preferredPath:'/collections/festival-skirts',renameDecision:'not_required'},
  {code:'COSTUME_BELTS',currentPath:'/collections/costume-belts',preferredPath:'/collections/costume-belts',renameDecision:'not_required'},
  {code:'MENS_CHEST_HARNESSES',currentPath:'/collections/mens-chest-harnesses',preferredPath:'/collections/mens-chest-harnesses',renameDecision:'not_required'},
  {code:'MENS_RAVE_OUTFITS',currentPath:'/collections/mens-rave-outfits',preferredPath:'/collections/mens-rave-outfits',renameDecision:'not_required'},
  {code:'EDC_OUTFITS',currentPath:'/collections/edc-outfits',preferredPath:'/collections/edc-outfits',renameDecision:'not_required'},
  {code:'CARNIVAL_COSTUMES',currentPath:'/collections/carnival-costumes',preferredPath:'/collections/carnival-costumes',renameDecision:'not_required'},
  {code:'SHOWGIRL_COSTUMES',currentPath:'/collections/showgirl-costumes',preferredPath:'/collections/showgirl-costumes',renameDecision:'not_required'},
  {code:'CYBERPUNK_OUTFITS',currentPath:'/collections/cyberpunk-outfits',preferredPath:'/collections/cyberpunk-outfits',renameDecision:'not_required'},
  {code:'RAVE_TOPS',currentPath:'/collections/rave-tops',preferredPath:'/collections/rave-tops',renameDecision:'not_required'},
] as const;

export const PENDING_SEARCH_OWNER_RENAMES = SEARCH_OWNER_ROUTES.filter(
  (route)=>route.renameDecision==='owner_pending',
);

export const APPROVED_SEARCH_OWNER_RENAMES = SEARCH_OWNER_ROUTES.filter(
  (route)=>route.renameDecision==='owner_approved',
);
