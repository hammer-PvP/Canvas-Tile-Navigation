import {
  MODULE_ID,
  DISPLAY_MODES,
  VISIBILITY,
  ICON_PATHS,
  MISSING_SCENE_ICON,
  POINT_TYPES,
  ROUTE_MODES
} from "./constants.mjs";
import { centerTileOn } from "./canvas-placement.mjs";
import { getCreationDefaults } from "./settings.mjs";
import { getNextRouteIndex, scheduleRouteReconciliation } from "./route-service.mjs";

let bound = false;
let dropHandler = null;

function isCanvasTarget(event) {
  const path = event.composedPath?.() ?? [];
  const rendererCanvas = canvas?.app?.canvas ?? canvas?.app?.view ?? null;

  if (rendererCanvas && path.includes(rendererCanvas)) return true;
  return path.some((node) => node instanceof HTMLElement && node.id === "board");
}

function getDragData(event) {
  try {
    return foundry.applications.ux.TextEditor.implementation.getDragEventData(event) ?? {};
  } catch (error) {
    console.warn(`${MODULE_ID} | Could not parse drag data`, error);
    return {};
  }
}

function isSceneDrag(data) {
  return data?.type === "Scene"
    || data?.documentName === "Scene"
    || (typeof data?.uuid === "string" && data.uuid.startsWith("Scene."));
}

async function resolveDroppedScene(data) {
  try {
    const document = await Scene.implementation.fromDropData(data);
    if (document?.documentName === "Scene") return document;
  } catch (_error) {
    // Fall through to simple world-Scene resolution.
  }

  const uuid = data?.uuid;
  if (typeof uuid === "string" && uuid.startsWith("Scene.")) {
    const id = uuid.slice("Scene.".length).split(".")[0];
    return game.scenes.get(id) ?? null;
  }

  const id = data?.id ?? data?._id;
  return id ? game.scenes.get(id) ?? null : null;
}

function getTexture(scene, displayMode, icon) {
  if (displayMode === DISPLAY_MODES.ICON) {
    return ICON_PATHS[icon] ?? ICON_PATHS.arrow;
  }

  return scene.thumbnail
    ?? scene.thumb
    ?? scene.background?.src
    ?? MISSING_SCENE_ICON;
}

function getNavigationTileSize(scene) {
  const size = Number(scene?.grid?.size);
  return Number.isFinite(size) && size > 0 ? Math.round(size) : 100;
}

async function applyDefaultIconTint(tileDocument, tint) {
  if (!tileDocument || !tint) return;

  const candidatePaths = ["texture.tint", "tint"];
  const tintPath = candidatePaths.find((path) => tileDocument.getFieldForProperty?.(path));
  if (!tintPath) {
    console.warn(`${MODULE_ID} | Native Tile tint field was not found; leaving icon untinted.`);
    return;
  }

  const update = {};
  foundry.utils.setProperty(update, tintPath, tint);

  try {
    await tileDocument.update(update);
  } catch (error) {
    console.warn(`${MODULE_ID} | Could not apply default icon tint`, error);
  }
}

async function createDroppedTile(data, event) {
  const targetScene = await resolveDroppedScene(data);
  if (!targetScene) {
    ui.notifications.warn(game.i18n.localize("CTN.Notifications.SceneResolveFailed"));
    return;
  }
  if (!canvas?.ready) return;
  const point = canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY });
  const created = await createNavigationTile(canvas.scene, targetScene, point);
  if (created) ui.notifications.info(game.i18n.format("CTN.Notifications.Created", { scene: targetScene.name }));
}

/** Create a Group Travel Tile from `scene` to `targetScene`. With an Arrival Point it is one-way. */
export async function createNavigationTile(scene, targetScene, point, { arrival = null, name = "", overrides = {}, flags = {} } = {}) {
  if (!scene || !game.user?.isGM) return null;

  const defaults = { ...getCreationDefaults(), ...overrides };
  const size = getNavigationTileSize(scene);
  const x = Math.round(point.x - size / 2);
  const y = Math.round(point.y - size / 2);
  const routeIndex = getNextRouteIndex(scene, targetScene.uuid);

  const navigation = {
    enabled: true,
    pointType: POINT_TYPES.LINK,
    routeId: foundry.utils.randomID(),
    routeIndex,
    routeMode: arrival ? ROUTE_MODES.ONE_WAY : ROUTE_MODES.PAIRED,
    pairedReturnLinkUuid: "",
    oneWayArrivalUuid: arrival?.uuid ?? "",
    targetSceneUuid: targetScene.uuid,
    displayMode: defaults.displayMode,
    icon: defaults.icon,
    gesture: defaults.gesture,
    visibility: defaults.visibility,
    triggerPermission: defaults.triggerPermission,
    navigationMode: "everyone",
    label: "",
    labelDisplay: defaults.labelDisplay
  };

  const tileData = {
    name: name || `CTN: ${targetScene.name}`,
    x,
    y,
    width: size,
    height: size,
    hidden: defaults.visibility === VISIBILITY.GM,
    texture: {
      src: getTexture(targetScene, defaults.displayMode, defaults.icon)
    },
    flags: {
      [MODULE_ID]: {
        ...flags,
        navigation
      }
    }
  };

  try {
    const [created] = await scene.createEmbeddedDocuments("Tile", [tileData]);
    if (created) {
      if (name) await centerTileOn(created, point);
      if (defaults.displayMode === DISPLAY_MODES.ICON) {
        await applyDefaultIconTint(created, defaults.iconTint);
      }

      scheduleRouteReconciliation();
    }
    return created ?? null;
  } catch (error) {
    console.error(`${MODULE_ID} | Failed to create navigation Tile`, error);
    ui.notifications.error(game.i18n.localize("CTN.Notifications.CreateFailed"));
    return null;
  }
}

function onDropCapture(event) {
  if (!game.user?.isGM) return;
  if (event.shiftKey) return;
  if (!canvas?.ready || !isCanvasTarget(event)) return;

  const data = getDragData(event);
  if (!isSceneDrag(data)) return;

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  void createDroppedTile(data, event);
}

export function bindSceneDropCapture() {
  if (bound) return;
  bound = true;
  dropHandler = onDropCapture;
  window.addEventListener("drop", dropHandler, { capture: true });
}

export function unbindSceneDropCapture() {
  if (!bound || !dropHandler) return;
  window.removeEventListener("drop", dropHandler, { capture: true });
  bound = false;
  dropHandler = null;
}
