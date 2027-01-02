/** CTN buttons in the Tiles controls. */
import { openInsertGuide } from "./insert-guide.mjs";
import { openRegionTransferManager } from "./region-transfer-manager.mjs";
import { openRouteManager } from "./route-manager.mjs";
import { releaseAllPausedTokens } from "./trigger-service.mjs";
import { cancelPlacement } from "./canvas-placement.mjs";

export function registerSceneControls() {
  Hooks.on("getSceneControlButtons", (controls) => {
    const tools = controls.tiles?.tools;
    if (!game.user?.isGM || !tools) return;
    const order = Object.keys(tools).length;
    [
      ["ctnInsertTile", "CTN.Controls.InsertTile", "fa-solid fa-route", () => openInsertGuide()],
      ["ctnCheckRoutes", "CTN.Controls.CheckRoutes", "fa-solid fa-list-check", () => openRouteManager()],
      ["ctnReleasePaused", "CTN.Controls.ReleasePaused", "fa-solid fa-unlock-keyhole", () => void releaseAllPausedTokens()],
      ["ctnRegionTransfer", "CTN.RegionTransfer.Title", "fa-solid fa-arrows-turn-right", () => openRegionTransferManager()]
    ].forEach(([name, title, icon, onChange], index) => {
      tools[name] = { name, title, icon, order: order + index, button: true, visible: true, onChange };
    });
  });
  Hooks.on("canvasTearDown", cancelPlacement);
}
