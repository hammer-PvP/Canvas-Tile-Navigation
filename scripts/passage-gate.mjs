/** GM card for two-way Passages that ask for a Save, pause the Token or need confirmation. */
import { MODULE_ID, TRANSITION_ACTIVATIONS, TRIGGER_CONDITIONS, TRIGGER_PAUSE } from "./constants.mjs";
import { resolveTile } from "./route-service.mjs";
import { performAuthorityTransition, tokenWithinTransitionRange, transitionData, transitionStatus } from "./transition-service.mjs";
import { clearTokenLock, emitReleaseToUser, setTokenLock, triggerLockData } from "./trigger-service.mjs";
import { supportsTriggerRules } from "./trigger-adapter.mjs";

const FLAG = "passageRequest";
const open = new Map(); // tokenUuid -> message id
const busy = new Set();
const escapeHTML = (value) => foundry.utils.escapeHTML(String(value ?? ""));
const t = (key) => escapeHTML(game.i18n.localize(key));

function resolveToken(uuid) {
  try {
    const token = fromUuidSync(uuid);
    return token?.documentName === "Token" ? token : null;
  } catch (_error) {
    return null;
  }
}

function primaryGM() {
  return [...game.users].filter((user) => user.active && user.isGM)
    .sort((a, b) => a.id.localeCompare(b.id))[0] ?? null;
}

const needsSave = (data) => Boolean(data?.saveEnabled && supportsTriggerRules());

// As on Triggers, only a Token that walks in can be held.
const pausesToken = (data) => data?.pauseMode === TRIGGER_PAUSE.ON_TRIGGER && data.activation === TRANSITION_ACTIVATIONS.ENTER;

export function passageNeedsGM(data) {
  return needsSave(data) || data?.transitionMode === "gm" || pausesToken(data);
}

/** Does this request still have to be confirmed once its Save allows crossing? */
function needsConfirmation(request) {
  return request.mode === "gm" || !request.saveRequired;
}

export function saveAllows(request) {
  if (!request.saveRequired) return true;
  if (request.saveResult === null) return false;
  return request.condition === TRIGGER_CONDITIONS.SUCCESSFUL_SAVE ? request.saveResult : !request.saveResult;
}

function cardHTML(request) {
  const button = (action, key, icon) =>
    `<button type="button" data-ctn-passage-action="${action}"><i class="fa-solid ${icon}"></i> ${t(key)}</button>`;
  const buttons = [];
  if (request.saveRequired && request.saveResult === null) {
    buttons.push(button("pass", "CTN.Trigger.Pass", "fa-check"), button("fail", "CTN.Trigger.NotPass", "fa-xmark"));
  } else if (saveAllows(request)) buttons.push(button("move", "CTN.Trigger.MoveToken", "fa-person-walking-arrow-right"));
  buttons.push(button("release", request.locked ? "CTN.Trigger.ReleaseToken" : "CTN.Passage.Dismiss", "fa-lock-open"));
  const result = request.saveResult === null ? "" : ` — <strong>${t(request.saveResult ? "CTN.Trigger.Success" : "CTN.Trigger.Failure")}</strong>`;
  return `<section class="ctn-trigger-card">
    <h3><i class="fa-solid fa-right-left"></i> ${escapeHTML(request.title)}</h3>
    <p><strong>${escapeHTML(request.tokenName)}</strong> ${t("CTN.Passage.WantsToCross")}</p>
    ${request.locked && !request.outcome ? `<p class="ctn-trigger-card__paused"><i class="fa-solid fa-lock"></i> ${t("CTN.Passage.Paused")}</p>` : ""}
    ${request.saveRequired ? `<div class="ctn-trigger-card__section"><strong>${t("CTN.Trigger.Save")}:</strong> ${escapeHTML(String(request.ability).toUpperCase())} ${t("CTN.Trigger.DC")} ${Number(request.dc)}${result}</div>` : ""}
    ${request.outcome
      ? `<p class="ctn-trigger-card__resolved">${t(`CTN.Passage.${request.outcome}`)}</p>`
      : `<div class="ctn-trigger-card__actions">${buttons.join("")}</div>`}
  </section>`;
}

async function save(message, request) {
  await message.update({ content: cardHTML(request), [`flags.${MODULE_ID}.${FLAG}`]: request });
}

/**
 * Post the GM card when the Passage needs one.
 * @returns {Promise<string|null>} A localization key telling the player to wait, or null to cross now.
 */
export async function requestPassage({ sourceTile, sourceToken, requester, method }) {
  const data = transitionData(sourceTile);
  if (!passageNeedsGM(data)) return null;

  const previous = game.messages.get(open.get(sourceToken.uuid));
  const pending = previous?.getFlag(MODULE_ID, FLAG);
  if (pending && !pending.outcome) {
    if (pending.tileUuid === sourceTile.uuid) return "CTN.Passage.Waiting";
    await close(previous, { ...pending }, "Stayed");
  }

  const request = {
    id: foundry.utils.randomID(),
    title: data.name,
    tokenName: sourceToken.name ?? "Token",
    tileUuid: sourceTile.uuid,
    tokenUuid: sourceToken.uuid,
    requesterId: requester.id,
    method,
    mode: data.transitionMode,
    saveRequired: needsSave(data),
    saveResult: null,
    ability: data.saveAbility,
    dc: data.saveDC,
    condition: data.saveCondition,
    // A pause owned by another Tile stays with that Tile.
    locked: pausesToken(data) && !triggerLockData(sourceToken),
    outcome: ""
  };
  if (request.locked) {
    await setTokenLock(sourceToken, { triggerUuid: sourceTile.uuid, resolutionId: request.id, userId: requester.id });
  }
  const message = await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ token: sourceToken }),
    whisper: [...game.users].filter((user) => user.isGM).map((user) => user.id),
    content: cardHTML(request),
    flags: { [MODULE_ID]: { [FLAG]: request } }
  });
  if (message) open.set(sourceToken.uuid, message.id);
  return "CTN.Passage.Waiting";
}

async function unlock(request) {
  const token = resolveToken(request.tokenUuid);
  // Never release a pause that belongs to another Tile.
  if (!token || triggerLockData(token)?.resolutionId !== request.id) return;
  await clearTokenLock(token);
  emitReleaseToUser(request.requesterId, token.uuid);
}

async function close(message, request, outcome) {
  await unlock(request);
  open.delete(request.tokenUuid);
  request.outcome = outcome;
  await save(message, request);
}

async function cross(message, request) {
  const sourceTile = resolveTile(request.tileUuid);
  const sourceToken = resolveToken(request.tokenUuid);
  const near = sourceTile && sourceToken && tokenWithinTransitionRange(sourceToken, sourceTile);
  if (!near || transitionStatus(sourceTile) !== "connected") {
    ui.notifications.warn(game.i18n.localize("CTN.Passage.NoLongerPossible"));
    return close(message, request, "Stayed");
  }
  await unlock(request);
  const asked = game.users.get(request.requesterId);
  const moved = await performAuthorityTransition({
    sourceTile, sourceToken, requester: asked?.active ? asked : game.user, method: request.method
  });
  if (!moved) {
    if (request.locked) {
      await setTokenLock(sourceToken, { triggerUuid: request.tileUuid, resolutionId: request.id, userId: request.requesterId });
    }
    return save(message, request);
  }
  return close(message, request, "Crossed");
}

export async function handlePassageAction(message, action) {
  if (!game.user?.isGM || busy.has(message.id)) return;
  // Arrival confirmation is owned by the primary GM's client.
  if (primaryGM()?.id !== game.user.id) {
    ui.notifications.warn(game.i18n.format("CTN.Passage.PrimaryOnly", { name: primaryGM()?.name ?? "GM" }));
    return;
  }
  const request = foundry.utils.deepClone(message.getFlag(MODULE_ID, FLAG) ?? null);
  if (!request || request.outcome) return;
  busy.add(message.id);
  try {
    if (action === "release") return await close(message, request, "Stayed");
    if (action === "move" && saveAllows(request)) return await cross(message, request);
    if ((action === "pass" || action === "fail") && request.saveRequired && request.saveResult === null) {
      request.saveResult = action === "pass";
      if (!saveAllows(request)) return await close(message, request, "Stayed");
      if (needsConfirmation(request)) return await save(message, request);
      return await cross(message, request);
    }
  } finally {
    busy.delete(message.id);
  }
}

export function registerPassageGateHooks() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!game.user?.isGM || !message.getFlag(MODULE_ID, FLAG)) return;
    for (const button of html.querySelectorAll("[data-ctn-passage-action]")) {
      button.addEventListener("click", () => void handlePassageAction(message, button.dataset.ctnPassageAction));
    }
  });
}
