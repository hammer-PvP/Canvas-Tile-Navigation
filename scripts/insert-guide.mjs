/** Guided insertion: choose the type and its options, click the map, open the destination, click the arrival. */
import {
  MODULE_ID, TRIGGER_AFTER, TRIGGER_CONDITIONS, TRIGGER_INITIAL_VISIBILITY, TRIGGER_PAUSE,
  TRIGGER_PERMISSION, TRIGGER_REVEAL, TRIGGER_SAVE_STATES, VISIBILITY, TRANSITION_ACTIVATIONS, TRANSITION_STATUS
} from "./constants.mjs";
import { createArrivalPoint } from "./arrival-service.mjs";
import { placeOnCanvas } from "./canvas-placement.mjs";
import { destinationUsage } from "./destination-filter.mjs";
import { createNavigationTile } from "./drop-service.mjs";
import { disableTips, tipIcon, tipsEnabled } from "./field-tips.mjs";
import { allArrivals, allLinks, isArrivalPoint, navData, pairLinks, withoutReconciliation } from "./route-service.mjs";
import { LINK_FLAG, connectionCode, saveSceneTag, sceneTag, singleCode } from "./scene-tags.mjs";
import { createTargetPanel, groupEntries, pointEntry, pointLabel } from "./target-picker.mjs";
import { allTransitionTiles, createTransitionTile, pairTransitions, transitionData, transitionStatus } from "./transition-service.mjs";
import { createTriggerTile, triggerData } from "./trigger-service.mjs";
import { abilityChoices, damageTypeChoices, supportsTriggerRules } from "./trigger-adapter.mjs";

const icon = (name) => `modules/${MODULE_ID}/assets/icons/${name}.svg`;
const t = (key, data) => data ? game.i18n.format(`CTN.Guide.${key}`, data) : game.i18n.localize(`CTN.Guide.${key}`);
const escapeHTML = (value) => foundry.utils.escapeHTML(String(value ?? ""));

const TYPES = Object.freeze({
  travel: { key: "Travel", image: "scene-transition" },
  passage: { key: "Passage", image: "portal" },
  trap: { key: "Trap", image: "trap-warning" },
  arrival: { key: "Arrival", image: "enter-door" }
});

const BASE = Object.freeze({
  direction: "both", who: "gm", activation: "enter", hidden: false, reveal: true, lock: false, effect: false,
  save: false, ability: "dex", dc: 13, onSave: "none", cross: "pass",
  damage: false, formula: "2d6", damageType: "piercing", leads: false, transfer: "automatic", after: "rearm", model: ""
});
const STARTING = Object.freeze({
  travel: {},
  passage: { activation: "double" },
  trap: { leads: true, hidden: true, model: "fall" },
  arrival: {}
});
const MODELS = Object.freeze({
  fall: { key: "ModelFall", options: { leads: true, hidden: true } },
  fallDamage: { key: "ModelFallDamage", rules: true, options: { leads: true, hidden: true, damage: true, save: true } },
  spikes: { key: "ModelSpikes", rules: true, options: { hidden: true, damage: true, save: true, onSave: "half", after: "stay" } },
  toggle: { key: "ModelToggle", options: { activation: "toggle" } }
});

const oneWayPassage = (type, o) => type === "passage" && o.direction !== "both";
const usesTrigger = (type, o) => type === "trap" || oneWayPassage(type, o);
export const needsDestination = (type, o) => type !== "arrival" && (type !== "trap" || o.leads);
const arrivesHere = (type, o) => type === "arrival" || (type !== "trap" && o.direction === "back");
const arrowOf = (type, o) => type === "trap" ? "out" : o.direction;

/** Keep only combinations the mechanics support. */
export function normalizeOptions(type, options) {
  const o = { ...BASE, ...options };
  const rules = supportsTriggerRules();
  if (type === "travel") { if (o.who === "everyone") o.hidden = false; return o; }
  if (type !== "trap") {
    o.damage = o.leads = false; o.model = "";
    if (o.activation === "toggle") o.activation = "double";
  }
  if (!rules) o.save = o.damage = false;
  if (o.activation !== "enter") o.lock = false;
  if (!o.damage && o.onSave === "half") o.onSave = "none";
  o.dc = Math.max(1, Math.round(Number(o.dc) || 10));
  return o;
}

/** A held Token without a Save has nothing else to wait for: the GM moves or releases it. */
const transferOf = (o) => o.lock && !o.save ? "gm" : o.transfer;

/** Trigger flags for a trap, a mechanism or a one-way Passage. */
export function triggerOverrides(type, options, arrival = null) {
  const o = normalizeOptions(type, options);
  const passage = type === "passage";
  const condition = !o.save ? TRIGGER_CONDITIONS.ALWAYS
    : passage ? (o.cross === "pass" ? TRIGGER_CONDITIONS.SUCCESSFUL_SAVE : TRIGGER_CONDITIONS.FAILED_SAVE)
      : o.onSave === "same" ? TRIGGER_CONDITIONS.ALWAYS : TRIGGER_CONDITIONS.FAILED_SAVE;
  const after = {
    rearm: TRIGGER_AFTER.REMAIN_ACTIVE_TRAP, empty: TRIGGER_AFTER.REARM_WHEN_EMPTY,
    stay: TRIGGER_AFTER.REMAIN_VISIBLE, disable: TRIGGER_AFTER.DISABLE
  }[passage ? "rearm" : o.after];
  return {
    initialVisibility: o.hidden ? TRIGGER_INITIAL_VISIBILITY.HIDDEN : TRIGGER_INITIAL_VISIBILITY.VISIBLE,
    pauseMode: o.lock ? TRIGGER_PAUSE.ON_TRIGGER : TRIGGER_PAUSE.NEVER,
    activationMode: o.activation === "enter" ? "enter" : "double",
    toggleEnabled: o.activation === "toggle",
    saveEnabled: o.save,
    saveState: o.save ? TRIGGER_SAVE_STATES.ON : TRIGGER_SAVE_STATES.OFF,
    saveAbility: o.ability,
    saveDC: o.dc,
    damageEnabled: o.damage,
    damageComponents: JSON.stringify(o.damage ? [{ formula: o.formula.trim(), type: o.damageType }] : []),
    damageCondition: o.save && o.onSave === "half" ? TRIGGER_CONDITIONS.HALF_ON_SUCCESS : condition,
    transitionEnabled: passage || o.leads,
    transitionMode: transferOf(o),
    transitionSceneUuid: arrival?.parent?.uuid ?? "",
    transitionArrivalUuid: arrival?.uuid ?? "",
    transitionCondition: condition,
    revealEnabled: o.hidden && o.reveal,
    revealCondition: TRIGGER_REVEAL.ON_TRIGGER,
    afterTrigger: after
  };
}

/** Flags for each end of a two-way Passage. */
export function passageOverrides(options) {
  const o = normalizeOptions("passage", options);
  return {
    activation: o.activation === "enter" ? TRANSITION_ACTIVATIONS.ENTER : TRANSITION_ACTIVATIONS.DOUBLE,
    effectEnabled: o.effect,
    saveEnabled: o.save,
    saveAbility: o.ability,
    saveDC: o.dc,
    saveCondition: o.cross === "pass" ? TRIGGER_CONDITIONS.SUCCESSFUL_SAVE : TRIGGER_CONDITIONS.FAILED_SAVE,
    pauseMode: o.lock ? TRIGGER_PAUSE.ON_TRIGGER : TRIGGER_PAUSE.NEVER,
    transitionMode: transferOf(o),
    revealEnabled: o.hidden && o.reveal
  };
}

function triggerImage(type, o) {
  if (type === "passage") return icon("portal");
  if (o.activation === "toggle") return icon("lever-off");
  if (o.leads) return icon("pit-fall");
  return icon(o.damage ? "spikes" : "trap-warning");
}

/** Names follow "code side · nickname" on every Tile type. */
const fullName = (code, side, nickname) => [[code, side].filter(Boolean).join(" "), nickname].filter(Boolean).join(" · ");

async function nameTile(tile, { code, side = "", nickname = "" }) {
  const name = fullName(code, side, nickname);
  const data = { name, [`flags.${MODULE_ID}.${LINK_FLAG}`]: { code, side, nickname } };
  if (transitionData(tile)) data[`flags.${MODULE_ID}.transition.name`] = name;
  else if (triggerData(tile)) data[`flags.${MODULE_ID}.trigger.label`] = name;
  else if (isArrivalPoint(tile)) data[`flags.${MODULE_ID}.navigation.label`] = name;
  else data[`flags.${MODULE_ID}.navigation.label`] = nickname;
  // Naming must not run the Passage name check, which also renames the Tile.
  await tile.update(data, { ctnTransitionPairing: true });
}

/**
 * Create every Tile of one insertion, or none.
 * @param {object} plan
 * @param {string} plan.type
 * @param {object} plan.options
 * @param {Scene} plan.home              Scene of the first click.
 * @param {{x:number,y:number}} plan.point
 * @param {Scene} [plan.target]          Destination Scene. Without it, the destination stays pending.
 * @param {{x:number,y:number}} [plan.targetPoint]
 * @param {TileDocument} [plan.existing] Point reused instead of `targetPoint`.
 */
export function createInsertion(plan) {
  return withoutReconciliation(() => createTiles(plan));
}

async function createTiles({ type, options, home, point, target = null, targetPoint = null, existing = null }) {
  const o = normalizeOptions(type, options);
  const made = [];
  const keep = (tile) => {
    if (!tile) throw new Error("A Tile could not be created");
    made.push(tile);
    return tile;
  };
  const connected = Boolean(target && (targetPoint || existing));
  try {
    await saveSceneTag(home);
    if (target) await saveSceneTag(target);
    const word = type === "trap" && MODELS[o.model] ? t(MODELS[o.model].key) : t(`Word${TYPES[type].key}`);
    const code = connected ? connectionCode(home, target, arrowOf(type, o)) : singleCode(home, word);
    const sideA = connected ? "A" : "";
    const nameA = fullName(code, sideA);
    const nameB = fullName(code, "B");
    const arrivalAt = (scene, at, name) => createArrivalPoint(scene, at, { name, label: name }).then(keep);
    const triggerAt = (scene, at, name, arrival) => createTriggerTile(scene, at, {
      overrides: { label: name, ...triggerOverrides(type, o, arrival) }, name, image: triggerImage(type, o)
    }).then(keep);
    const travelAt = (scene, to, at, name, arrival) => createNavigationTile(scene, to, at, {
      arrival, name, overrides: {
        visibility: o.hidden ? VISIBILITY.GM : VISIBILITY.EVERYONE,
        triggerPermission: o.who === "everyone" ? TRIGGER_PERMISSION.EVERYONE : TRIGGER_PERMISSION.GM
      }
    }).then(keep);
    const passageAt = (scene, at, name) => createTransitionTile(scene, at, {
      overrides: { name, ...passageOverrides(o) }, hidden: o.hidden, image: icon("portal")
    }).then(keep);

    let a = null;
    let b = existing;
    if (arrivesHere(type, o)) {
      a = await arrivalAt(home, point, nameA);
      if (connected) {
        b = existing ?? (type === "travel"
          ? await travelAt(target, home, targetPoint, nameB, a)
          : await triggerAt(target, targetPoint, nameB, a));
      }
    } else if (type === "travel" && o.direction === "both") {
      a = await travelAt(home, target, point, nameA, null);
      b = existing ?? await travelAt(target, home, targetPoint, nameB, null);
      if (!await pairLinks(a, b)) throw new Error("The two links could not be paired");
    } else if (type === "passage" && o.direction === "both") {
      a = await passageAt(home, point, nameA);
      if (connected) {
        b = existing ?? await passageAt(target, targetPoint, nameB);
        if (!await pairTransitions(a, b)) throw new Error("The two Passages could not be connected");
      }
    } else {
      // The arrival comes first, so its source is never saved pointing to nothing.
      if (connected) b = existing ?? await arrivalAt(target, targetPoint, nameB);
      a = type === "travel"
        ? await travelAt(home, target, point, nameA, b)
        : await triggerAt(home, point, nameA, b);
    }
    await nameTile(a, { code, side: sideA });
    if (connected && !existing) await nameTile(b, { code, side: "B" });
    return { code, a, b: connected ? b : null, reused: Boolean(existing), pending: needsDestination(type, o) && !connected };
  } catch (error) {
    for (const tile of made.reverse()) await tile.delete().catch(() => {});
    throw error;
  }
}

/** Existing points of other Scenes that this insertion could reuse. */
function reusableTiles(type, o, home) {
  if (type === "travel") {
    if (o.direction === "out") return allArrivals().filter((tile) => tile.parent?.id !== home.id);
    if (o.direction === "back") return [];
    return allLinks().filter((tile) => tile.parent?.id !== home.id && navData(tile).targetSceneUuid === home.uuid);
  }
  if (type === "passage" && o.direction === "back") return [];
  if (type === "passage" && o.direction === "both") {
    return allTransitionTiles().filter((tile) => transitionStatus(tile) === TRANSITION_STATUS.DISCONNECTED);
  }
  return allArrivals();
}

function readChoices() {
  try { return foundry.utils.deepClone(game.settings.get(MODULE_ID, "guideChoices") ?? {}); } catch (_error) { return {}; }
}

/** One sentence describing what the chosen options do. */
export function describe(type, options, homeName) {
  const o = normalizeOptions(type, options);
  if (type === "arrival") return t("SayArrival");
  if (type === "travel") {
    return t({ both: "SayTravelBoth", out: "SayTravelOut", back: "SayTravelBack" }[o.direction],
      { who: t(o.who === "gm" ? "SayGM" : "SayEveryone"), home: homeName });
  }
  const start = t({ enter: "SayEnter", double: "SayDouble", toggle: "SayToggle" }[o.activation]);
  const ability = abilityChoices().find((entry) => entry.id === o.ability)?.label ?? o.ability;
  const damageType = damageTypeChoices().find((entry) => entry.id === o.damageType)?.label ?? o.damageType;
  const effects = [];
  if (type === "trap" && o.damage) effects.push(t("SayDamage", { formula: o.formula.trim() || "…", type: damageType.toLocaleLowerCase() }));
  if (needsDestination(type, o)) {
    effects.push(type === "trap" ? t("SayFall") : o.direction === "back" ? t("SayArrivesAt", { home: homeName }) : t("SayCross"));
  }
  const joined = effects.join(` ${t("SayAnd")} `);
  const parts = [];
  if (!o.save) {
    parts.push(joined ? `${start} ${joined}` : t(o.activation === "toggle" ? "SayToggleOnly" : "SayNothing", { start }));
  } else {
    parts.push(`${start} ${t("SaySave", { ability, dc: o.dc })}`);
    if (!joined) parts.push(t("SaySaveOnly"));
    else if (type === "trap" && o.onSave === "same") parts.push(t("SaySame", { effects: joined }));
    else parts.push(`${t(type === "passage" && o.cross === "pass" ? "SayWhoPasses" : "SayWhoFails")} ${joined}`);
    if (type === "trap" && o.damage && o.onSave === "half") parts.push(t("SayHalf"));
  }
  if (o.lock) parts.push(t("SayLock"));
  else if (o.transfer === "gm" && needsDestination(type, o)) parts.push(t("SayConfirm"));
  return `${parts.join(". ")}.`;
}

let activeGuide = null;

export class InsertGuideApplication extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "ctn-insert-guide",
    classes: ["ctn-guide-app"],
    position: { width: 720, height: "auto" },
    window: { title: "CTN.Guide.Title", icon: "fa-solid fa-route" }
  };

  step = "type";
  type = null;
  // Not "options": ApplicationV2 keeps its own configuration there.
  selected = { ...BASE };
  home = canvas.scene;
  point = null;
  target = null;
  existing = null;
  result = null;
  nickname = "";
  choices = readChoices();
  busy = false;

  async _renderHTML() {
    const root = document.createElement("div");
    root.className = "ctn-guide";
    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
    this.root = result;
    this.draw();
  }

  async close(options = {}) {
    if (activeGuide === this) activeGuide = null;
    return super.close(options);
  }

  go(step) {
    this.step = step;
    this.draw();
    this.root.querySelector("h2")?.focus();
  }

  hide(hidden) {
    this.element.classList.toggle("ctn-guide-hidden", hidden);
  }

  draw() {
    const root = this.root;
    if (!root) return;
    const focused = root.contains(document.activeElement) ? document.activeElement.dataset.focus : "";
    root.innerHTML = { type: () => this.typeHTML(), options: () => this.optionsHTML(), target: () => this.targetHTML(), done: () => this.doneHTML() }[this.step]();
    for (const host of root.querySelectorAll("[data-tip]")) host.append(tipIcon(`Guide${host.dataset.tip}`));
    if (this.step === "target") this.mountPicker();
    root.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => void this.act(button.dataset.go, button)));
    root.querySelectorAll("[data-pick]").forEach((button) => button.addEventListener("click", () => this.setOption(button.dataset.pick, button.dataset.value)));
    root.querySelectorAll("input[data-option], select[data-option]").forEach((field) => {
      const check = field.type === "checkbox";
      field.addEventListener(check || field.matches("select") ? "change" : "input", () => {
        this.setOption(field.dataset.option, check ? field.checked : field.value, check);
      });
    });
    if (focused) root.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus();
    if (this.rendered) this.setPosition({ height: "auto" });
  }

  setOption(key, value, redraw = this.root.querySelector(`[data-pick="${key}"]`) !== null) {
    if (key === "model") this.selected = { ...BASE, ...MODELS[value].options, model: value };
    else {
      // Values of an open field stay as typed; only the sentence follows them.
      this.selected[key] = value;
      if (redraw) this.selected = normalizeOptions(this.type, this.selected);
    }
    if (redraw || key === "model") this.draw();
    else this.root.querySelector(".ctn-guide__say").textContent = describe(this.type, this.selected, this.home.name);
  }

  heading(text) {
    return `<h2 tabindex="-1">${escapeHTML(text)}</h2>`;
  }

  typeHTML() {
    const hint = tipsEnabled()
      ? `<div class="ctn-guide__hint"><span>${escapeHTML(t("TypeHint"))}</span><button type="button" data-go="no-tips">${escapeHTML(t("HideTips"))}</button></div>` : "";
    return `${this.heading(t("WhatToPlace"))}${hint}<div class="ctn-guide__types">${Object.entries(TYPES).map(([id, { key, image }]) => `
      <button type="button" data-go="choose" data-type="${id}"><img src="${icon(image)}" alt="">
        <span><strong>${escapeHTML(t(`Type${key}`))}</strong><span>${escapeHTML(t(`Type${key}About`))}</span><small>${escapeHTML(t(`Type${key}Examples`))}</small></span></button>`).join("")}</div>`;
  }

  group(key, label, choices, tip = "") {
    return `<div class="ctn-guide__field"><div class="ctn-guide__label"${tip && tipsEnabled() ? ` data-tip="${tip}"` : ""}>${escapeHTML(t(label))}</div>
      <div class="ctn-guide__choices" role="group" aria-label="${escapeHTML(t(label))}">${choices.map(([value, text]) =>
        `<button type="button" data-pick="${key}" data-value="${value}" data-focus="${key}-${value}" aria-pressed="${this.selected[key] === value}">${escapeHTML(t(text))}</button>`).join("")}</div></div>`;
  }

  check(key, label, { tip = "", body = "" } = {}) {
    return `<div class="ctn-guide__field"><div class="ctn-guide__check"${tip && tipsEnabled() ? ` data-tip="${tip}"` : ""}>
      <label><input type="checkbox" data-option="${key}" data-focus="${key}" ${this.selected[key] ? "checked" : ""}> ${escapeHTML(t(label))}</label></div>
      ${this.selected[key] && body ? `<div class="ctn-guide__inline">${body}</div>` : ""}</div>`;
  }

  select(key, label, choices) {
    return `<label>${escapeHTML(t(label))}<select data-option="${key}">${choices.map((entry) =>
      `<option value="${escapeHTML(entry.id)}"${entry.id === this.selected[key] ? " selected" : ""}>${escapeHTML(entry.label)}</option>`).join("")}</select></label>`;
  }

  optionsHTML() {
    const { type, selected: o } = this;
    const trap = type === "trap";
    const trigger = usesTrigger(type, o);
    const rules = supportsTriggerRules() && type !== "travel";
    const left = [];
    const right = [];
    if (type === "travel") {
      left.push(this.group("who", "WhoCanUse", [["gm", "WhoGM"], ["everyone", "WhoEveryone"]], "Who"));
      if (o.who === "gm") right.push(this.check("hidden", "Hidden"));
    } else {
      left.push(this.group("activation", "Activation",
        [["enter", "ActivationEnter"], ["double", "ActivationDouble"], ...(trap ? [["toggle", "ActivationToggle"]] : [])], trap ? "Activation" : ""));
      left.push(this.check("hidden", "Hidden", { body: this.check("reveal", "Reveal", { tip: "Reveal" }) }));
      if (o.activation === "enter") left.push(this.check("lock", "Lock", { tip: "Lock" }));
      if (type === "passage" && !trigger) left.push(this.check("effect", "Effect", { tip: "Effect" }));
      if (trap && o.activation !== "toggle") {
        left.push(this.group("after", "After", [["rearm", "AfterRearm"], ["empty", "AfterEmpty"], ["stay", "AfterStay"], ["disable", "AfterDisable"]], "After"));
      }
      if (rules) {
        right.push(this.check("save", "Save", { body: `${this.select("ability", "Ability", abilityChoices())}
          <label>${escapeHTML(t("DC"))}<input type="number" min="1" step="1" data-option="dc" value="${Number(o.dc) || 10}"></label>` }));
        if (trap) right.push(this.check("damage", "Damage", { body: `<label>${escapeHTML(t("Formula"))}<input type="text" data-option="formula" value="${escapeHTML(o.formula)}"></label>
          ${this.select("damageType", "DamageType", damageTypeChoices())}` }));
      }
      if (trap) right.push(this.check("leads", "Leads", { tip: "Leads" }));
      if (o.save && trap && (o.damage || o.leads)) {
        right.push(this.group("onSave", "OnSave", [["none", "OnSaveNone"], ...(o.damage ? [["half", "OnSaveHalf"]] : []), ["same", "OnSaveSame"]]));
      }
      if (o.save && type === "passage") right.push(this.group("cross", "WhoCrosses", [["pass", "CrossPass"], ["fail", "CrossFail"]]));
      if (needsDestination(type, o) && !(o.lock && !o.save)) right.push(this.group("transfer", "Transfer", [["automatic", "TransferAutomatic"], ["gm", "TransferGM"]], "Transfer"));
    }
    const top = trap
      ? this.group("model", "Model", Object.entries(MODELS).filter(([, model]) => rules || !model.rules).map(([id, model]) => [id, model.key]))
      : this.group("direction", "Direction", [["both", "DirectionBoth"], ["out", "DirectionOut"], ["back", "DirectionBack"]], "Direction");
    return `${this.heading(t("HowItWorks", { type: t(`Type${TYPES[type].key}`) }))}${top}
      <div class="ctn-guide__columns"><div>${left.join("")}</div><div>${right.join("")}</div></div>
      <p class="ctn-guide__say" role="status">${escapeHTML(describe(type, o, this.home.name))}</p>
      <footer><button type="button" data-go="type">${escapeHTML(t("Back"))}</button>
        <button type="button" class="ctn-guide__main" data-go="place"><i class="fa-solid fa-location-dot" inert></i> ${escapeHTML(t("Place"))}</button></footer>`;
  }

  targetHTML() {
    return `${this.heading(t(arrivesHere(this.type, this.selected) ? "FromWhichScene" : "ToWhichScene"))}
      <div data-picker></div>
      <div class="ctn-guide__tags">${[["home", this.home], ["target", null]].map(([id, scene]) =>
        `<label><span data-tag-name="${id}">${escapeHTML(scene ? t("TagOf", { scene: scene.name }) : "")}</span><input type="text" maxlength="16" spellcheck="false" data-tag="${id}" value="${escapeHTML(scene ? sceneTag(scene) : "")}"></label>`).join("")}</div>
      <footer><button type="button" data-go="options">${escapeHTML(t("Back"))}</button>
        ${this.type === "travel" ? "" : `<button type="button" data-go="later">${escapeHTML(t("Later"))}</button>`}
        <button type="button" class="ctn-guide__main" data-go="open"></button></footer>`;
  }

  mountPicker() {
    const { type, selected: o, home } = this;
    const scenes = [...game.scenes].filter((scene) => type !== "travel" || scene.id !== home.id);
    let used = destinationUsage();
    const entries = () => groupEntries(reusableTiles(type, o, home)
      .map((tile) => pointEntry(tile, { used: used.has(tile.uuid), disabled: used.has(tile.uuid) && !isArrivalPoint(tile) })), scenes);
    const panel = createTargetPanel({
      groups: entries, keepEmpty: true, optional: true, sceneUuid: this.target?.uuid ?? "",
      onScene: (scene) => { this.target = scene; this.syncTarget(); },
      onPick: (entry) => { this.existing = entry?.tile ?? null; this.syncTarget(); }
    });
    this.existing = null;
    this.root.querySelector("[data-picker]").append(panel.element);
    this.syncTarget();
    for (const input of this.root.querySelectorAll("[data-tag]")) {
      input.addEventListener("change", async () => {
        const scene = input.dataset.tag === "home" ? home : this.target;
        if (!scene) return;
        if (!await saveSceneTag(scene, input.value)) ui.notifications.warn(t("TagTaken"));
        input.value = sceneTag(scene);
        used = destinationUsage();
        panel.refresh();
      });
    }
    setTimeout(() => panel.focus(), 0);
  }

  syncTarget() {
    const button = this.root?.querySelector('[data-go="open"]');
    if (!button) return;
    const scene = this.target;
    button.disabled = !scene;
    button.textContent = !scene ? t("ChooseScene")
      : this.existing ? t("UsePoint", { point: pointLabel(this.existing) })
        : t("OpenAndClick", { scene: scene.name });
    const field = this.root.querySelector('[data-tag="target"]');
    field.closest("label").hidden = !scene || scene.id === this.home.id;
    if (scene && document.activeElement !== field) field.value = sceneTag(scene);
    this.root.querySelector('[data-tag-name="target"]').textContent = scene ? t("TagOf", { scene: scene.name }) : "";
  }

  doneHTML() {
    const { a, b, code, reused, pending } = this.result;
    const line = (tile, note) => `<li><strong>${escapeHTML(pointLabel(tile))}</strong> ${escapeHTML(t(note, { scene: tile.parent.name }))}</li>`;
    return `${this.heading(t(pending ? "DonePending" : "Done"))}
      <p class="ctn-guide__code">${escapeHTML(code)}</p>
      <p class="ctn-guide__say">${escapeHTML(pending ? t("PendingAbout") : describe(this.type, this.selected, this.home.name))}</p>
      <ul>${line(a, "MadeIn")}${b ? line(b, reused ? "AlreadyIn" : "MadeIn") : ""}</ul>
      <label class="ctn-guide__nickname">${escapeHTML(t("Nickname"))}<input type="text" maxlength="60" data-nickname value="${escapeHTML(this.nickname)}" placeholder="${escapeHTML(t("NicknameExample"))}"></label>
      <footer><button type="button" data-go="finish">${escapeHTML(t("SeeMap"))}</button>
        <button type="button" data-go="another">${escapeHTML(t("Another"))}</button>
        ${canvas.scene?.id !== this.home.id ? `<button type="button" class="ctn-guide__main" data-go="return">${escapeHTML(t("ReturnTo", { scene: this.home.name }))}</button>` : ""}</footer>`;
  }

  async act(action, button) {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.#act(action, button);
    } catch (error) {
      console.error(`${MODULE_ID} | Guided insertion failed`, error);
      ui.notifications.error(t("Failed"));
      this.hide(false);
    } finally {
      this.busy = false;
    }
  }

  async #act(action, button) {
    switch (action) {
      case "no-tips": await disableTips(); return this.draw();
      case "choose": {
        this.type = button.dataset.type;
        this.selected = normalizeOptions(this.type, { ...STARTING[this.type], ...this.choices[this.type] });
        return this.type === "arrival" ? this.placeFirst() : this.go("options");
      }
      case "type": return this.go("type");
      case "options": return this.go("options");
      case "place": {
        this.selected = normalizeOptions(this.type, this.selected);
        if (this.selected.damage && !Roll.validate(this.selected.formula.trim())) {
          ui.notifications.warn(t("BadFormula"));
          return this.root.querySelector('[data-option="formula"]')?.focus();
        }
        return this.placeFirst();
      }
      case "later": return this.finish({});
      case "open": return this.placeSecond();
      case "finish": await this.saveNickname(); return this.close();
      case "another": await this.saveNickname(); return this.restart();
      case "return": await this.saveNickname(); await showScene(this.home); return this.close();
    }
  }

  restart() {
    Object.assign(this, { home: canvas.scene, point: null, target: null, existing: null, result: null, nickname: "" });
    this.go("type");
  }

  async placeFirst() {
    const where = this.type === "arrival" ? "ClickArrival"
      : arrivesHere(this.type, this.selected) ? "ClickArrive"
        : { travel: "ClickExit", passage: "ClickSide", trap: "ClickTrap" }[this.type];
    this.hide(true);
    this.home = canvas.scene;
    const point = await placeOnCanvas(t(where));
    this.hide(false);
    if (!point) return this.go(this.type === "arrival" ? "type" : "options");
    this.point = point;
    if (needsDestination(this.type, this.selected)) return this.go("target");
    return this.finish({});
  }

  async placeSecond() {
    const scene = this.target;
    if (!scene) return;
    if (this.existing) return this.finish({ target: scene, existing: this.existing });
    this.hide(true);
    await showScene(scene);
    const where = arrivesHere(this.type, this.selected) ? "ClickExit"
      : this.type === "trap" || this.selected.direction === "out" ? "ClickArrive" : "ClickOtherSide";
    const targetPoint = await placeOnCanvas(t("SceneOpened", { scene: scene.name, action: t(where) }));
    this.hide(false);
    if (!targetPoint) return this.go("target");
    return this.finish({ target: scene, targetPoint });
  }

  async finish(destination) {
    this.result = await createInsertion({ type: this.type, options: this.selected, home: this.home, point: this.point, ...destination });
    this.choices[this.type] = this.selected;
    await game.settings.set(MODULE_ID, "guideChoices", this.choices);
    this.go("done");
  }

  async saveNickname() {
    const nickname = this.root.querySelector("[data-nickname]")?.value.trim() ?? "";
    if (!nickname || nickname === this.nickname || !this.result) return;
    const { code, a, b, reused } = this.result;
    await nameTile(a, { code, side: b ? "A" : "", nickname });
    if (b && !reused) await nameTile(b, { code, side: "B", nickname });
    this.nickname = nickname;
  }
}

/** View a Scene and wait until its Canvas accepts clicks. */
async function showScene(scene) {
  const ready = () => canvas.ready && canvas.scene?.id === scene.id;
  if (ready()) return;
  await scene.view();
  if (ready()) return;
  await new Promise((resolve, reject) => {
    const hook = Hooks.on("canvasReady", () => { if (ready()) finish(resolve); });
    const timer = setTimeout(() => finish(() => reject(new Error("The Scene did not open"))), 60_000);
    const finish = (done) => { Hooks.off("canvasReady", hook); clearTimeout(timer); done(); };
  });
}

export function openInsertGuide() {
  if (!game.user?.isGM) return null;
  if (!canvas?.ready || !canvas.scene) { ui.notifications.warn(t("NeedScene")); return null; }
  if (activeGuide?.busy) return activeGuide;
  if (activeGuide?.rendered) {
    if (["type", "done"].includes(activeGuide.step)) activeGuide.restart();
    activeGuide.bringToFront?.();
    return activeGuide;
  }
  activeGuide = new InsertGuideApplication();
  void activeGuide.render({ force: true });
  return activeGuide;
}
