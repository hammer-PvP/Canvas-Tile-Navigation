import { MODULE_ID } from './constants.mjs';

const TYPE = 'teleportToken';
const BACKUP = 'regionTransferOriginal';
export const TRANSFER_FIELDS = Object.freeze(['choice', 'disabled', 'snap', 'placement']);
const allowed = { choice: v => typeof v === 'boolean', disabled: v => typeof v === 'boolean', snap: v => typeof v === 'boolean', placement: v => typeof v === 'string' && v.length > 0 };
const path = field => field === 'disabled' ? 'disabled' : `system.${field}`;
const value = (behavior, field) => field === 'disabled' ? behavior.disabled : behavior.system?.[field];
const original = (behavior, field) => behavior.getFlag(MODULE_ID, BACKUP)?.[field];
const list = collection => [...(collection ?? [])];
const regionByUuid = (uuid) => {
  const match = /^Scene\.([^.]+)\.Region\.([^.]+)$/.exec(uuid ?? '');
  return match ? game.scenes.get(match[1])?.regions?.get(match[2]) ?? null : null;
};
export function scopedScenes(scope, id) {
  if (scope === 'current') return canvas.scene ? [canvas.scene] : [];
  if (scope === 'world') return list(game.scenes);
  if (scope !== 'folder' || !id) return [];
  return list(game.scenes).filter(scene => {
    let folder = scene.folder; const visited = new Set();
    while (folder && !visited.has(folder.id)) {
      if (folder.id === id) return true;
      visited.add(folder.id); folder = folder.folder;
    }
    return false;
  });
}
function destinationsOf(behavior) {
  const raw = behavior.system?.destinations;
  if (!raw || typeof raw === 'string' || !raw[Symbol.iterator]) return [];
  return [...raw].filter(v => typeof v === 'string');
}
function nativePlacements(behavior) {
  // V14 choices are read from the live model, never written as assumed values.
  const field = behavior.system?.schema?.get?.('placement') ?? behavior.system?.schema?.fields?.placement;
  let choices = field?.choices;
  if (typeof choices === 'function') { try { choices = choices.call(behavior.system); } catch { choices = null; } }
  if (choices instanceof Map) return [...choices.keys()].filter(v => typeof v === 'string');
  if (Array.isArray(choices)) return choices.filter(v => typeof v === 'string');
  if (choices && typeof choices === 'object') return Object.keys(choices);
  return [];
}
export function scanRegionTransfers(scenes) {
  if (!game.user?.isGM) return [];
  const rows = [];
  for (const scene of scenes) for (const region of list(scene.regions)) for (const behavior of list(region.behaviors)) {
    if (behavior.type !== TYPE) continue;
    const uuids = destinationsOf(behavior);
    const targets = uuids.map(uuid => {
      const target = regionByUuid(uuid);
      const reciprocal = !!target && list(target.behaviors).some(b => b.type === TYPE && !b.disabled && destinationsOf(b).includes(region.uuid));
      return { uuid, label: target ? `${target.parent.name} / ${target.name}` : uuid, missing: !target, reciprocal };
    });
    const values = Object.fromEntries(TRANSFER_FIELDS.filter(f => allowed[f](value(behavior,f))).map(f => [f,value(behavior,f)]));
    const backups = Object.fromEntries(TRANSFER_FIELDS.filter(f => allowed[f](original(behavior,f))).map(f => [f,original(behavior,f)]));
    rows.push({ uuid: behavior.uuid, scene: scene.name, region: region.name, name: behavior.name, regionUuid: region.uuid, targets, values, backups, placements: nativePlacements(behavior) });
  }
  return rows.sort((a,b) => a.scene.localeCompare(b.scene) || a.region.localeCompare(b.region) || a.uuid.localeCompare(b.uuid));
}
function resolveBehavior(uuid) {
  const match = /^(Scene\.[^.]+\.Region\.[^.]+)\.RegionBehavior\.([^.]+)$/.exec(uuid ?? '');
  return match ? regionByUuid(match[1])?.behaviors?.get(match[2]) : null;
}
/** One update per behavior, with original values recorded atomically. No transfer hooks. */
export async function applyRegionTransferChanges(entries) {
  if (!game.user?.isGM) throw new Error('GM only');
  const result = { applied: [], failed: [] };
  for (const { row, changes, restore = [] } of entries) {
    try {
      const behavior = resolveBehavior(row.uuid);
      if (!behavior || behavior.type !== TYPE) throw new Error('Missing teleport behavior');
      const destinations = destinationsOf(behavior).sort();
      const scannedDestinations = row.targets.map(target => target.uuid).sort();
      if (JSON.stringify(destinations) !== JSON.stringify(scannedDestinations)) throw new Error('Destinations changed since scan');
      const update = {};
      for (const field of TRANSFER_FIELDS) {
        if (!Object.hasOwn(changes,field)) continue;
        const now = value(behavior,field), next = changes[field], backup = original(behavior,field);
        if (!allowed[field](now) || !allowed[field](next)) throw new Error(`Unsupported field: ${field}`);
        if (now !== row.values[field] || (backup ?? null) !== (row.backups[field] ?? null)) throw new Error(`Changed since scan: ${field}`);
        if (field === 'placement' && next !== now && !nativePlacements(behavior).includes(next)) throw new Error('Unsupported native placement');
        const flag = `flags.${MODULE_ID}.${BACKUP}.${field}`;
        if (restore.includes(field)) {
          if (!allowed[field](backup) || backup !== next) throw new Error(`Missing original: ${field}`);
          update[flag] = null;
        } else if (next !== now && !allowed[field](backup)) update[flag] = now;
        if (next !== now) update[path(field)] = next;
      }
      if (Object.keys(update).length) await behavior.update(update);
      // Validate persisted fields, including backup or restore status.
      for (const field of Object.keys(changes)) {
        if (value(behavior,field) !== changes[field]) throw new Error(`Update not persisted: ${field}`);
        if (restore.includes(field) && allowed[field](original(behavior,field))) throw new Error(`Restore backup not cleared: ${field}`);
        if (!restore.includes(field) && changes[field] !== row.values[field] && !allowed[field](original(behavior,field))) throw new Error(`Backup not persisted: ${field}`);
      }
      result.applied.push(row.uuid);
    } catch (error) { result.failed.push({ uuid: row.uuid, error: String(error.message ?? error) }); }
  }
  return result;
}
