/** Scene-grouped target picker. Interface only: a native select keeps and submits the value. */
import { resolveScene, resolveTile, getDisplayLabel, isArrivalPoint, navData } from "./route-service.mjs";
import { transitionData } from "./transition-service.mjs";
import { triggerData } from "./trigger-service.mjs";
import { tileBounds } from "./token-service.mjs";
import { destinationUsage } from "./destination-filter.mjs";
import { linkInfo, sceneTags } from "./scene-tags.mjs";

const PAGE = 60;
const VIDEO = /\.(webm|mp4|m4v|ogv)(\?|$)/i;
const localize = (key, data) => data
  ? game.i18n.format(`CTN.Picker.${key}`, data)
  : game.i18n.localize(`CTN.Picker.${key}`);

/** Accent and case insensitive, so "alcapao" finds "Alçapão". */
export function normalizeText(value) {
  return String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim();
}

/** The name the GM gave to a point, whatever its CTN type. */
export function pointLabel(tile) {
  const transition = transitionData(tile);
  if (transition) return transition.name;
  const trigger = triggerData(tile);
  if (trigger) return String(trigger.label ?? "").trim() || tile.name || tile.id;
  const nav = navData(tile);
  if (nav?.enabled) {
    const link = linkInfo(tile);
    // Group Travel keeps its public label free of codes, so the code is added here.
    return link && !isArrivalPoint(tile)
      ? [`${link.code} ${link.side}`.trim(), String(nav.label ?? "").trim()].filter(Boolean).join(" · ")
      : getDisplayLabel(tile);
  }
  return tile?.name || tile?.id || "";
}

export function pointEntry(tile, { used = false, disabled = false, label = pointLabel(tile) } = {}) {
  return { value: tile.uuid, label, tile, used, disabled };
}

function folderPath(scene) {
  const names = [];
  for (let folder = scene?.folder; folder && names.length < 5; folder = folder.folder) names.unshift(folder.name);
  return names.join(" / ");
}

const sceneMatch = (group, needle) => !needle
  || normalizeText(`${group.folder} ${group.scene.name} ${group.tag}`).includes(needle);

/** Group entries by Scene. `scenes` also lists Scenes that have no point yet. */
export function groupEntries(entries, scenes = []) {
  const groups = new Map(scenes.map((scene) => [scene.uuid, { scene, entries: [] }]));
  for (const entry of entries) {
    const scene = entry.tile?.parent;
    if (!scene) continue;
    if (!groups.has(scene.uuid)) groups.set(scene.uuid, { scene, entries: [] });
    groups.get(scene.uuid).entries.push(entry);
  }
  for (const group of groups.values()) {
    group.entries.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }
  const tags = sceneTags();
  for (const group of groups.values()) {
    group.folder = folderPath(group.scene);
    group.tag = tags.get(group.scene.uuid) ?? "";
  }
  const compare = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  return [...groups.values()].sort((a, b) => Number(!a.folder) - Number(!b.folder)
    || compare(a.folder, b.folder) || compare(a.scene.name, b.scene.name));
}

/** Entries that survive the search and the "only free" filter. The current value always does. */
export function visibleEntries(group, { query = "", onlyFree = false, current = "" } = {}) {
  const needle = normalizeText(query);
  const sceneMatches = sceneMatch(group, needle);
  return group.entries.filter((entry) => {
    if (entry.value === current && !needle) return true;
    if (onlyFree && entry.value !== current && (entry.used || entry.disabled)) return false;
    return sceneMatches || normalizeText(entry.label).includes(needle);
  });
}

/** Tile centre as a 0..1 fraction of the Scene image, or null when unknown. */
export function pointPosition(tile) {
  const scene = tile?.parent;
  const d = scene?.dimensions ?? {};
  const width = Number(d.sceneWidth ?? scene?.width);
  const height = Number(d.sceneHeight ?? scene?.height);
  const bounds = tileBounds(tile);
  const center = tile?.shape?.center ?? { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  const x = (Number(center.x) - (Number(d.sceneX) || 0)) / width;
  const y = (Number(center.y) - (Number(d.sceneY) || 0)) / height;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
}

/** V14 keeps the map image on the Scene's initial Level. */
function sceneImage(scene) {
  const level = scene?.initialLevel;
  const src = level ? level.background?.src : scene?.background?.src;
  return src && !VIDEO.test(src) ? src : null;
}

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  if (tag === "button") node.type = "button";
  return node;
}

/**
 * Build the picker surface.
 * @param {object} options
 * @param {() => object[]} options.groups   Groups from groupEntries, read on every refresh.
 * @param {(entry: object|null, scene: object) => void} options.onPick
 * @param {(scene: object|null) => void} [options.onScene]
 * @param {boolean} [options.scenesOnly]    The Scene itself is the target.
 * @param {boolean} [options.keepEmpty]     List Scenes that have no point.
 * @param {boolean} [options.optional]      A Scene alone is a valid answer; picking a point again clears it.
 * @param {boolean} [options.filterUsed]    Offer the "only free" filter.
 */
export function createTargetPanel({ groups, onPick, onScene, current = "", scenesOnly = false, filterUsed = true, sceneUuid = "", keepEmpty = false, optional = false }) {
  const state = { query: "", onlyFree: filterUsed, current, sceneUuid, limit: PAGE };
  const root = el("div", "ctn-picker");
  const tools = el("div", "ctn-picker__tools");
  const search = el("input");
  search.type = "search";
  search.autocomplete = "off";
  search.placeholder = localize(scenesOnly ? "SearchScene" : "Search");
  search.setAttribute("aria-label", search.placeholder);
  tools.append(search);
  if (filterUsed && !scenesOnly) {
    const label = el("label");
    const free = el("input");
    free.type = "checkbox";
    free.checked = true;
    label.append(free, document.createTextNode(localize("OnlyFree")));
    free.addEventListener("change", () => { state.onlyFree = free.checked; state.limit = PAGE; refresh(); });
    tools.append(label);
  }
  const body = el("div", "ctn-picker__body");
  const sceneList = el("div", "ctn-picker__list ctn-picker__scenes");
  const detail = el("div", "ctn-picker__detail");
  body.append(sceneList, detail);
  root.append(tools, body);

  // The panel lives inside native forms: its controls must neither submit nor preview them.
  for (const type of ["input", "change"]) root.addEventListener(type, (event) => event.stopPropagation());
  root.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target === search) event.preventDefault();
  });
  search.addEventListener("input", () => { state.query = search.value; state.limit = PAGE; refresh(); });

  const pick = (entry, scene) => {
    if (optional && entry?.value === state.current) entry = null;
    state.current = entry?.value ?? (optional ? "" : scene.uuid);
    refresh();
    onPick?.(entry, scene);
  };

  function item(label, { note = "", pressed = false, disabled = false, image = "" } = {}) {
    const button = el("button", "ctn-picker__item");
    button.setAttribute("aria-pressed", String(pressed));
    button.disabled = disabled;
    if (image) {
      const img = el("img");
      img.src = image; img.alt = ""; img.loading = "lazy"; img.draggable = false;
      img.addEventListener("error", () => img.remove());
      button.append(img);
    }
    button.append(el("span", "", label));
    if (note) button.append(el("small", "", note));
    return button;
  }

  /** Rows arrive sorted by folder: name each folder once, above its first Scene. */
  function withFolders(rows, build) {
    let last = "";
    return rows.flatMap((group) => {
      const title = group.folder !== last && group.folder ? [el("p", "ctn-picker__folder", group.folder)]
        : group.folder !== last ? [el("p", "ctn-picker__folder", localize("NoFolder"))] : [];
      last = group.folder;
      return [...title, build(group)];
    });
  }

  function refresh() {
    const all = groups();
    const needle = normalizeText(state.query);
    const rows = all.map((group) => ({ ...group, shown: scenesOnly ? [] : visibleEntries(group, state) }))
      .filter((group) => scenesOnly
        ? sceneMatch(group, needle)
        : group.shown.length || (keepEmpty && sceneMatch(group, needle)));

    if (scenesOnly) {
      root.classList.add("is-single");
      sceneList.replaceChildren(...withFolders(rows, ({ scene, tag }) => {
        const button = item(scene.name, { note: tag, pressed: scene.uuid === state.current, image: scene.thumbnail ?? scene.thumb ?? "" });
        button.addEventListener("click", () => pick(null, scene));
        return button;
      }));
      if (!rows.length) sceneList.append(el("p", "hint", localize("Nothing")));
      detail.hidden = true;
      return;
    }

    if (!rows.some((group) => group.scene.uuid === state.sceneUuid)) {
      const holder = rows.find((group) => group.entries.some((entry) => entry.value === state.current));
      state.sceneUuid = (holder ?? rows.find((group) => group.shown.length) ?? rows[0])?.scene.uuid ?? "";
    }
    const active = rows.find((group) => group.scene.uuid === state.sceneUuid) ?? null;
    onScene?.(active?.scene ?? null);

    const single = all.length < 2;
    root.classList.toggle("is-single", single);
    sceneList.hidden = single;
    const scroll = sceneList.scrollTop;
    sceneList.replaceChildren(...withFolders(rows, (group) => {
      const button = item(group.scene.name, { note: optional ? group.tag : `${group.tag} · ${group.shown.length}`, pressed: group === active });
      button.addEventListener("click", () => {
        if (optional && state.current && group !== active) { state.current = ""; onPick?.(null, group.scene); }
        state.sceneUuid = group.scene.uuid; state.limit = PAGE; refresh(); });
      return button;
    }));
    if (!rows.length) sceneList.append(el("p", "hint", localize("Nothing")));
    sceneList.scrollTop = scroll;

    detail.hidden = false;
    detail.replaceChildren(...(active ? sceneDetail(active) : single ? [el("p", "hint", localize(all.length ? "Nothing" : "Empty"))] : []));
  }

  function sceneDetail(active) {
    const { scene, shown } = active;
    const page = shown.slice(0, state.limit);
    const parts = [];
    if (optional && page.length) parts.push(el("p", "hint", localize("Reuse")));
    if (page.length) parts.push(minimap(scene, page));
    const list = el("div", "ctn-picker__list");
    page.forEach((entry, index) => {
      const note = entry.value === state.current ? "Current" : entry.used || entry.disabled ? "Used" : filterUsed ? "Free" : "";
      const button = item(`${index + 1}. ${entry.label}`, {
        note: note && localize(note),
        pressed: entry.value === state.current,
        disabled: entry.disabled
      });
      button.addEventListener("click", () => pick(entry, scene));
      list.append(button);
    });
    const hidden = state.onlyFree
      ? visibleEntries(active, { ...state, onlyFree: false }).length - shown.length
      : 0;
    if (!page.length) list.append(el("p", "hint", localize(hidden ? "AllUsed" : optional ? "EmptyOptional" : "EmptyScene")));
    if (shown.length > page.length) {
      const more = item(localize("More", { count: shown.length - page.length }));
      more.addEventListener("click", () => { state.limit += PAGE; refresh(); });
      list.append(more);
    }
    parts.push(list);
    if (hidden) parts.push(el("p", "hint", localize("HiddenUsed", { count: hidden })));
    return parts;
  }

  function minimap(scene, page) {
    const map = el("div", "ctn-picker__map");
    const d = scene.dimensions ?? {};
    const width = Number(d.sceneWidth ?? scene.width) || 1;
    const height = Number(d.sceneHeight ?? scene.height) || 1;
    map.style.aspectRatio = `${width} / ${height}`;
    map.style.setProperty("--ctn-ratio", String(width / height));
    const src = sceneImage(scene);
    if (src) {
      const img = el("img");
      img.alt = ""; img.draggable = false; img.decoding = "async"; img.src = src;
      img.addEventListener("error", () => img.remove());
      map.append(img);
    }
    page.forEach((entry, index) => {
      const position = pointPosition(entry.tile);
      if (!position) return;
      const marker = el("button", "ctn-picker__marker", String(index + 1));
      marker.title = entry.label;
      marker.tabIndex = -1; // The list below offers the same choice to the keyboard.
      marker.disabled = entry.disabled;
      marker.setAttribute("aria-hidden", "true");
      marker.classList.toggle("is-current", entry.value === state.current);
      marker.style.left = `${position.x * 100}%`;
      marker.style.top = `${position.y * 100}%`;
      marker.addEventListener("click", () => pick(entry, scene));
      map.append(marker);
    });
    return map;
  }

  refresh();
  return {
    element: root,
    refresh,
    setCurrent(value) { state.current = value; state.sceneUuid = ""; refresh(); },
    focus() {
      search.focus();
      for (const list of root.querySelectorAll(".ctn-picker__list")) {
        const selected = list.querySelector('[aria-pressed="true"]');
        if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2;
      }
    }
  };
}

/**
 * Replace a native select with a button that opens the picker. The select stays in
 * the form, so submission, validation and existing change listeners are untouched.
 */
export function attachTargetPicker(select, { linked = destinationUsage, filterUsed = true, scenesOnly = false } = {}) {
  if (!select || select.dataset.ctnPicker) return null;
  select.dataset.ctnPicker = "true";
  select.classList.add("ctn-picker-native");
  select.tabIndex = -1;

  const toggle = el("button", "ctn-picker__toggle");
  toggle.setAttribute("aria-expanded", "false");
  const text = el("span");
  const icon = el("i", "fa-solid fa-chevron-down");
  icon.inert = true;
  toggle.append(text, icon);
  select.after(toggle);

  const host = select.closest(".form-group") ?? select.closest(".ctn-route-row__resolve") ?? select.parentElement;
  let panel = null;
  let shell = null;

  const groups = () => {
    const options = [...select.options].filter((option) => option.value);
    if (scenesOnly) {
      return groupEntries([], options.map((option) => resolveScene(option.value)).filter(Boolean));
    }
    const used = filterUsed ? linked() : new Set();
    return groupEntries(options.map((option) => {
      const tile = resolveTile(option.value);
      return tile ? pointEntry(tile, { used: used.has(option.value), disabled: option.disabled }) : null;
    }).filter(Boolean));
  };

  const syncLabel = () => {
    const option = select.selectedOptions[0];
    const tile = scenesOnly ? null : resolveTile(select.value);
    text.textContent = tile && tile.parent ? `${pointLabel(tile)} · ${tile.parent.name}` : option?.textContent?.trim() ?? "";
    toggle.classList.toggle("is-empty", !select.value);
  };
  const close = () => {
    shell?.remove();
    shell = panel = null;
    toggle.setAttribute("aria-expanded", "false");
  };
  const choose = (value) => {
    select.value = value;
    close();
    select.dispatchEvent(new Event("change", { bubbles: true }));
    toggle.focus();
  };
  const open = () => {
    shell = el("div", "ctn-picker-shell");
    panel = createTargetPanel({
      groups, current: select.value, scenesOnly, filterUsed,
      onPick: (entry, scene) => choose(entry?.value ?? scene.uuid)
    });
    shell.append(panel.element);
    const empty = [...select.options].find((option) => !option.value && !option.disabled);
    if (empty && select.value) {
      const clear = el("button", "ctn-picker__clear", localize("Clear"));
      clear.addEventListener("click", () => choose(""));
      shell.append(clear);
    }
    shell.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
      toggle.focus();
    });
    host.append(shell);
    toggle.setAttribute("aria-expanded", "true");
    panel.focus();
  };

  toggle.addEventListener("click", () => shell ? close() : open());
  select.addEventListener("change", syncLabel);
  // Native validation focuses the select; hand the focus to the visible control.
  select.addEventListener("focus", () => toggle.focus());
  syncLabel();
  return { refresh() { close(); syncLabel(); } };
}
