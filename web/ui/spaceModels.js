import manifest from '../model/space-models.json';
import { spatialPath } from './locations.js';

export const spaceModels=manifest;

export function modelForSpace(byId,selection,floor) {
  return spatialPath(byId,selection).find(item=>spaceModels[item.key]?.floor===floor)?.key??'';
}
