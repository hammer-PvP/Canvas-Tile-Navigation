/** Which points already have a use. UI only. Never changes route flags or eligibility. */
import { ROUTE_STATUS, TRANSITION_STATUS } from './constants.mjs';
import { allLinks, getRouteStatus, navData, resolveTile, resolveScene } from './route-service.mjs';
import { transitionStatus } from './transition-service.mjs';
import { triggerData } from './trigger-service.mjs';

export function destinationUsage() {
  const linked = new Set();
  const broken = new Set();
  for (const tile of allLinks()) {
    const status = getRouteStatus(tile);
    if (status === ROUTE_STATUS.BROKEN) broken.add(tile.uuid);
    if (status === ROUTE_STATUS.LINKED || status === ROUTE_STATUS.ONE_WAY) linked.add(tile.uuid);
    if (status === ROUTE_STATUS.ONE_WAY) linked.add(navData(tile).oneWayArrivalUuid);
  }
  for (const scene of game.scenes) for (const tile of scene.tiles) {
    const status = transitionStatus(tile);
    if (status === TRANSITION_STATUS.CONNECTED) linked.add(tile.uuid);
    if (status === TRANSITION_STATUS.BROKEN) broken.add(tile.uuid);
    const data = triggerData(tile);
    if (!data?.enabled || !data.transitionEnabled) continue;
    const target = resolveTile(data.transitionArrivalUuid);
    const sceneTarget = resolveScene(data.transitionSceneUuid);
    if (target && sceneTarget && target.parent?.id === sceneTarget.id) linked.add(target.uuid);
  }
  for (const uuid of broken) linked.delete(uuid);
  return linked;
}

export function ensureCurrentOption(select, value) {
  if (!select || !value || [...select.options].some(o => o.value === value)) return;
  const opt = document.createElement('option');
  opt.value = value; opt.textContent = `${game.i18n.localize('CTN.Picker.Missing')} (${value})`;
  select.append(opt); select.value = value;
}
