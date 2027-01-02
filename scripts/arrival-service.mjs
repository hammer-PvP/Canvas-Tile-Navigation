import {
  ARRIVAL_POINT_ICON,
  LABEL_DISPLAY,
  MODULE_ID,
  POINT_TYPES,
  ROUTE_MODES,
  VISIBILITY,
  TRIGGER_PERMISSION,
  NAVIGATION_MODE,
  GESTURES,
  DISPLAY_MODES,
  ICONS
} from "./constants.mjs";
import { centerTileOn } from "./canvas-placement.mjs";
import { scheduleRouteReconciliation } from "./route-service.mjs";

function getTileSize(scene) {
  const size = Number(scene?.grid?.size);
  return Number.isFinite(size) && size > 0 ? Math.round(size) : 100;
}

/** Create an Arrival Point centred on a point of any Scene. */
export async function createArrivalPoint(scene, point, { name = "", label = "", flags = {} } = {}) {
  if (!scene || !game.user?.isGM) return null;

  const size = getTileSize(scene);
  const x = Math.round(point.x - size / 2);
  const y = Math.round(point.y - size / 2);

  const navigation = {
    enabled: true,
    pointType: POINT_TYPES.ARRIVAL,
    arrivalId: foundry.utils.randomID(),
    routeId: "",
    routeIndex: 1,
    routeMode: ROUTE_MODES.ONE_WAY,
    pairedReturnLinkUuid: "",
    oneWayArrivalUuid: "",
    targetSceneUuid: "",
    displayMode: DISPLAY_MODES.ICON,
    icon: ICONS.ENTER_DOOR,
    gesture: GESTURES.DOUBLE,
    visibility: VISIBILITY.GM,
    triggerPermission: TRIGGER_PERMISSION.GM,
    navigationMode: NAVIGATION_MODE.SELF,
    label,
    labelDisplay: LABEL_DISPLAY.ALWAYS
  };

  const [created] = await scene.createEmbeddedDocuments("Tile", [{
    name: name || `CTN Arrival: ${scene.name}`,
    x,
    y,
    width: size,
    height: size,
    hidden: true,
    texture: { src: ARRIVAL_POINT_ICON },
    flags: {
      [MODULE_ID]: { ...flags, navigation }
    }
  }]);

  if (created) {
    await centerTileOn(created, point);
    scheduleRouteReconciliation();
  }
  return created ?? null;
}
