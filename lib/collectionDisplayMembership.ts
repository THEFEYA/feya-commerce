import {carnivalProductIds,CARNIVAL_PATH,isCarnivalProduct} from './carnivalLook.ts';
import {isMensRaveProduct,MENS_RAVE_PATH} from './mensRaveLook.ts';
import {isStagePerformanceProduct} from './stagePerformanceLook.ts';

const eligibleByPath: Readonly<Record<string, ((id: string) => boolean) | undefined>> = {
  [CARNIVAL_PATH]: isCarnivalProduct,
  [MENS_RAVE_PATH]: isMensRaveProduct,
  '/collections/performance-costumes': isStagePerformanceProduct,
  '/collections/edc-outfits': id => id !== 'fba170e8-582d-45fa-b954-f9136e733950',
};

export function showsCollectionProduct(path: string, id: string): boolean {
  return eligibleByPath[path]?.(id) ?? true;
}

// The Carnival art direction also selects additional orderable catalog products.
export function collectionDisplayIds(path: string, snapshotIds: string[]): string[] {
  if (path === CARNIVAL_PATH) return carnivalProductIds(snapshotIds);
  const eligible = eligibleByPath[path];
  return eligible ? snapshotIds.filter(eligible) : snapshotIds;
}
