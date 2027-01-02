/** Short help bubbles for the CTN tab. Uses the core tooltip manager. */
import { MODULE_ID } from "./constants.mjs";

export function tipsEnabled() {
  return game.settings.get(MODULE_ID, "showTips") !== false;
}

export async function disableTips() {
  await game.settings.set(MODULE_ID, "showTips", false);
}

const base = `flags.${MODULE_ID}`;
// [selector of the field, CTN.Tips.<key>]
const TIPS = Object.freeze([
  ["[data-ctn-link-config] > legend", "GroupTravel"],
  ["[data-ctn-arrival-config] > legend", "ArrivalPoint"],
  ["[data-ctn-transition-config] > legend", "Passage"],
  ["[data-ctn-trigger-config] > legend", "Mechanism"],
  [`[name="${base}.navigation.routeMode"]`, "RouteMode"],
  [`[name="${base}.navigation.pairedReturnLinkUuid"]`, "ReturnLink"],
  [`[name="${base}.navigation.triggerPermission"]`, "TriggerPermission"],
  [`[name="${base}.transition.connectedTileUuid"]`, "ConnectTo"],
  [`[name="${base}.transition.activation"]`, "PassageActivation"],
  ["[data-ctn-linked-enabled]", "Linked"],
  [`[name="${base}.trigger.activationMode"]`, "ActivationMode"],
  ["[data-ctn-activation-toggle-input]", "Toggle"],
  ["[data-ctn-trigger-pause]", "Pause"],
  [`[name="${base}.trigger.transitionMode"]`, "TransferMode"],
  ["[data-ctn-trigger-arrival]", "TriggerArrival"],
  ["[data-ctn-area-toggle]", "EffectArea"],
  ["[data-ctn-trigger-after]", "AfterTrigger"]
]);

export function tipIcon(key) {
  const text = game.i18n.localize(`CTN.Tips.${key}`);
  const icon = document.createElement("span");
  icon.className = "ctn-tip";
  icon.tabIndex = 0;
  icon.setAttribute("role", "note");
  icon.setAttribute("aria-label", text);
  icon.dataset.tooltip = text; // Our own language strings, without markup.
  icon.dataset.tooltipClass = "ctn-tip-bubble";
  icon.textContent = "?";
  return icon;
}

export function addFieldTips(host) {
  if (!tipsEnabled()) return;
  for (const [selector, key] of TIPS) {
    for (const field of host.querySelectorAll(selector)) {
      if (field.matches("legend")) { field.append(tipIcon(key)); continue; }
      // Checkbox captions wrap their input: the tip goes beside them, never inside.
      const caption = field.closest("label");
      if (caption) { caption.after(tipIcon(key)); continue; }
      field.closest(".form-group")?.querySelector(":scope > label")?.append(tipIcon(key));
    }
  }
}
