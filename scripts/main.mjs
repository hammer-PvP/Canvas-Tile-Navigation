import { MODULE_ID } from "./constants.mjs";
import { registerSettings } from "./settings.mjs";
import { bindSceneDropCapture } from "./drop-service.mjs";
import { initializeNavigationSocket } from "./navigation-service.mjs";
import { registerTileInteractionHooks } from "./tile-interaction.mjs";
import { registerTileConfigHooks } from "./tile-config.mjs";
import { registerPassageGateHooks } from "./passage-gate.mjs";
import { registerSceneControls } from "./scene-controls.mjs";
import { initializeRoutes, registerRouteHooks } from "./route-service.mjs";
import { registerLabelHooks } from "./label-service.mjs";
import { initializePartyProvider, registerPartyHooks } from "./party-service.mjs";
import { initializeTriggerSocket, registerTriggerHooks } from "./trigger-service.mjs";
import { initializeTransitionSocket, registerTransitionHooks } from "./transition-service.mjs";
import { registerVisualFXHooks } from "./seqfx.mjs";
import { registerEffectAreaLifetimeHooks } from "./effect-area-state.mjs";

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing`);
  registerSettings();
  registerTileInteractionHooks();
  registerTileConfigHooks();
  registerSceneControls();
  registerRouteHooks();
  registerLabelHooks();
  registerPartyHooks();
  registerTriggerHooks();
  registerTransitionHooks();
  registerPassageGateHooks();
  registerVisualFXHooks();
  registerEffectAreaLifetimeHooks();
});

Hooks.once("ready", async () => {
  initializeNavigationSocket();
  initializeTriggerSocket();
  initializeTransitionSocket();
  bindSceneDropCapture();
  await initializePartyProvider();
  await initializeRoutes();
  console.log(`${MODULE_ID} | Ready`);
});
