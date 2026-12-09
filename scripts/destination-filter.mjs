/** UI-only destination filtering. Never changes route flags or eligibility. */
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

export function shouldShowDestination({ value, text }, current, hideLinked, linked, query = '') {
  if (!value || value === current) return true;
  if (hideLinked && linked.has(value)) return false;
  return !query || String(text).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}

const localize = key => game.i18n.localize(`CTN.DestinationFilter.${key}`);

/** Keep a complete option catalog so the toggle can restore every valid native option.
 * Selected and empty entries are retained regardless of search/filter. Disabled options
 * retain their existing eligibility constraints. refreshCatalog handles dynamic Scene lists.
 */
export function wireDestinationFilter(select, { linked = destinationUsage, searchInput = null, hide = true } = {}) {
  if (!select || select.dataset.ctnFilterBound) return null;
  select.dataset.ctnFilterBound = 'true';
  const controls = document.createElement('div');
  controls.className = 'ctn-destination-filter';
  const search = searchInput ?? document.createElement('input');
  if (!searchInput) {
    search.type = 'search'; search.autocomplete = 'off';
    search.placeholder = localize('Search');
    search.setAttribute('aria-label', localize('Search'));
    controls.append(search);
  }
  let checkbox = null;
  if (hide) {
    const label = document.createElement('label');
    checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = true;
    label.append(checkbox, document.createTextNode(localize('HideLinked')));
    label.title = localize('Hint'); controls.append(label);
  }
  select.before(controls);
  let catalog = [...select.options].map(o => o.cloneNode(true));
  const refresh = () => {
    const current = select.value;
    const used = hide ? linked() : new Set();
    const matches = catalog.filter(o => shouldShowDestination({value:o.value,text:o.textContent}, current, checkbox?.checked ?? false, used, search.value));
    select.replaceChildren(...matches.map(o => o.cloneNode(true)));
    select.value = current;
  };
  const refreshCatalog = () => { catalog = [...select.options].map(o => o.cloneNode(true)); refresh(); };
  search.addEventListener('input', refresh);
  checkbox?.addEventListener('change', refresh);
  select.addEventListener('change', refresh);
  refresh();
  return { refresh, refreshCatalog };
}

export function ensureCurrentOption(select, value) {
  if (!select || !value || [...select.options].some(o => o.value === value)) return;
  const opt = document.createElement('option');
  opt.value = value; opt.textContent = `${localize('Missing')} — ${value}`;
  select.append(opt); select.value = value;
}
