import {
  ROUTE_STATUS,
  TRANSITION_STATUS
} from "./constants.mjs";
import {
  clearRouteResolution,
  getRouteManagerRows,
  locateTile,
  navData,
  openTileConfig,
  pairLinks,
  resolveTile,
  setOneWay
} from "./route-service.mjs";

import { destinationUsage } from "./destination-filter.mjs";
import { attachTargetPicker, normalizeText, pointLabel } from "./target-picker.mjs";
import { allTransitionTiles, transitionStatus, transitionStatusLabel } from "./transition-service.mjs";
import { triggerData, triggerTiles, validTriggerDestination } from "./trigger-service.mjs";

const PAGE = 50;

const escapeHTML = (value) => foundry.utils.escapeHTML(String(value ?? ""));

let activeManager = null;

function optionHTML(item) {
  return `<option value="${escapeHTML(item.uuid)}"${item.selected ? " selected" : ""}>${escapeHTML(item.label)}</option>`;
}

function isResolved(status) {
  return [ROUTE_STATUS.LINKED, ROUTE_STATUS.ONE_WAY].includes(status);
}

/** Passages and Triggers only appear while they still miss a destination. */
function pendingRows() {
  const passages = allTransitionTiles()
    .map((tile) => ({ tile, status: transitionStatus(tile) }))
    .filter(({ status }) => status !== TRANSITION_STATUS.CONNECTED)
    .map(({ tile, status }) => ({ tile, type: "Passage", broken: status === TRANSITION_STATUS.BROKEN, statusLabel: transitionStatusLabel(status) }));
  const triggers = [...game.scenes].flatMap((scene) => triggerTiles(scene))
    .filter((tile) => triggerData(tile).transitionEnabled && !validTriggerDestination(triggerData(tile)))
    .map((tile) => ({
      tile, type: "Trap", broken: Boolean(triggerData(tile).transitionArrivalUuid),
      statusLabel: game.i18n.localize("CTN.RouteManager.NoDestination")
    }));
  return [...passages, ...triggers].map(({ tile, type, broken, statusLabel }) => ({
    uuid: tile.uuid, label: pointLabel(tile), source: tile.parent?.name ?? "",
    type: game.i18n.localize(`CTN.Guide.Type${type}`), broken, statusLabel, pending: true, simple: true
  }));
}

function allRows() {
  const links = getRouteManagerRows().map((row) => {
    const tile = resolveTile(row.uuid);
    const nav = navData(tile);
    const end = resolveTile(nav?.pairedReturnLinkUuid) ?? resolveTile(nav?.oneWayArrivalUuid);
    return { ...row, label: pointLabel(tile) || row.label, resolution: end ? pointLabel(end) : row.resolution, pending: !isResolved(row.status) };
  });
  return [...pendingRows(), ...links];
}

const actionButton = (action, key, icon) =>
  `<button type="button" data-action="${action}"><i class="fa-solid ${icon}"></i> ${escapeHTML(game.i18n.localize(`CTN.RouteManager.${key}`))}</button>`;

function simpleRowHTML(row) {
  return `<article class="ctn-route-row needs-resolution" data-tile-uuid="${escapeHTML(row.uuid)}">
    <div class="ctn-route-row__main">
      <div class="ctn-route-row__title">${escapeHTML(row.label)}</div>
      <div class="ctn-route-row__path">${escapeHTML(row.source)} · ${escapeHTML(row.type)}</div>
      <div class="ctn-route-row__status ${row.broken ? "broken" : "warning"}">${escapeHTML(row.statusLabel)}</div>
    </div>
    <div class="ctn-route-row__actions">${actionButton("locate", "Locate", "fa-crosshairs")}${actionButton("configure", "Configure", "fa-gear")}</div>
  </article>`;
}

function rowHTML(row) {
  if (row.simple) return simpleRowHTML(row);
  const statusClass = row.status === ROUTE_STATUS.BROKEN
    ? "broken"
    : [ROUTE_STATUS.UNLINKED, ROUTE_STATUS.AMBIGUOUS].includes(row.status)
      ? "warning"
      : "ok";

  const pairOptions = [
    `<option value="">${escapeHTML(game.i18n.localize("CTN.RouteManager.SelectReturn"))}</option>`,
    ...row.reverseCandidates.map(optionHTML)
  ].join("");

  const arrivalOptions = [
    `<option value="">${escapeHTML(game.i18n.localize("CTN.RouteManager.SelectArrival"))}</option>`,
    ...row.arrivals.map(optionHTML)
  ].join("");

  const resolved = isResolved(row.status);

  return `
    <article class="ctn-route-row ${resolved ? "is-resolved" : "needs-resolution"}" data-tile-uuid="${escapeHTML(row.uuid)}">
      <div class="ctn-route-row__main">
        <div class="ctn-route-row__title">${escapeHTML(row.label)}</div>
        <div class="ctn-route-row__path">${escapeHTML(row.source)} → ${escapeHTML(row.target)}</div>
        <div class="ctn-route-row__status ${statusClass}">${escapeHTML(row.statusLabel)} · ${escapeHTML(row.resolution)}</div>
      </div>

      <div class="ctn-route-row__actions">
        ${actionButton("locate", "Locate", "fa-crosshairs")}
        ${actionButton("configure", "Configure", "fa-gear")}
        ${resolved
          ? `<button type="button" data-action="edit-route"><i class="fa-solid fa-pen"></i> ${escapeHTML(game.i18n.localize("CTN.RouteManager.Change"))}</button>`
          : ""}
      </div>

      <div class="ctn-route-row__resolve"${resolved ? " hidden" : ""}>
        <div class="ctn-route-destination"><select data-role="pair-select">${pairOptions}</select></div>
        <button type="button" data-action="pair">${escapeHTML(game.i18n.localize("CTN.RouteManager.LinkReturn"))}</button>
        <div class="ctn-route-destination"><select data-role="arrival-select">${arrivalOptions}</select></div>
        <button type="button" data-action="one-way">${escapeHTML(game.i18n.localize("CTN.RouteManager.MarkOneWay"))}</button>
        <button type="button" data-action="clear">${escapeHTML(game.i18n.localize("CTN.RouteManager.Clear"))}</button>
      </div>
    </article>
  `;
}

export class RouteManagerApplication extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "ctn-route-manager",
    classes: ["ctn-route-manager-app"],
    position: { width: 900, height: 680 },
    window: {
      title: "CTN.RouteManager.Title",
      icon: "fa-solid fa-route",
      resizable: true
    }
  };

  // Kept between renders, so resolving one route does not reset the list.
  query = "";
  onlyPending = false;
  limit = PAGE;

  async _renderHTML() {
    this.rows = allRows();
    const root = document.createElement("div");
    root.className = "ctn-route-manager";
    const pending = this.rows.filter((row) => row.pending).length;
    root.innerHTML = this.rows.length
      ? `<div class="ctn-route-manager__tools">
          <input type="search" data-route-search autocomplete="off" value="${escapeHTML(this.query)}" aria-label="${escapeHTML(game.i18n.localize("CTN.RouteManager.Search"))}" placeholder="${escapeHTML(game.i18n.localize("CTN.RouteManager.Search"))}">
          <label><input type="checkbox" data-route-pending ${this.onlyPending ? "checked" : ""}> ${escapeHTML(game.i18n.format("CTN.RouteManager.OnlyPending", { count: pending }))}</label>
        </div><div class="ctn-route-manager__rows" data-route-rows></div>`
      : `<p class="hint">${escapeHTML(game.i18n.localize("CTN.RouteManager.Empty"))}</p>`;
    return root;
  }

  drawRows() {
    const list = this.element.querySelector("[data-route-rows]");
    if (!list) return;
    const needle = normalizeText(this.query);
    const rows = this.rows.filter((row) => (!this.onlyPending || row.pending)
      && (!needle || normalizeText([row.label, row.source, row.target, row.type, row.resolution].join(" ")).includes(needle)));
    const rest = rows.length - this.limit;
    list.innerHTML = rows.slice(0, this.limit).map(rowHTML).join("")
      || `<p class="hint">${escapeHTML(game.i18n.localize("CTN.RouteManager.Nothing"))}</p>`;
    if (rest > 0) {
      const more = document.createElement("button");
      more.type = "button";
      more.textContent = game.i18n.format("CTN.RouteManager.More", { count: rest });
      more.addEventListener("click", () => { this.limit += PAGE; this.drawRows(); });
      list.append(more);
    }
    this.wireRows(list);
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    activeManager = this;
    this.element.querySelector("[data-route-search]")?.addEventListener("input", (event) => {
      this.query = event.currentTarget.value; this.limit = PAGE; this.drawRows();
    });
    this.element.querySelector("[data-route-pending]")?.addEventListener("change", (event) => {
      this.onlyPending = event.currentTarget.checked; this.limit = PAGE; this.drawRows();
    });
    this.drawRows();
  }

  wireRows(element) {
    let used = null;
    const linked = () => used ??= destinationUsage();
    for (const select of element.querySelectorAll("[data-role=pair-select], [data-role=arrival-select]")) attachTargetPicker(select, { linked });
    element.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", async (event) => {
        const action = event.currentTarget.dataset.action;
        const row = event.currentTarget.closest(".ctn-route-row");
        const link = resolveTile(row?.dataset.tileUuid);
        if (!link) return;

        if (action === "locate") {
          await locateTile(link);
          return;
        }

        if (action === "configure") {
          await openTileConfig(link);
          return;
        }

        if (action === "edit-route") {
          row.querySelector(".ctn-route-row__resolve")?.removeAttribute("hidden");
          event.currentTarget.setAttribute("hidden", "");
          return;
        }

        if (action === "pair") {
          const pair = resolveTile(row.querySelector('[data-role="pair-select"]')?.value);
          if (!pair) return;
          await pairLinks(link, pair);
          await this.render();
          return;
        }

        if (action === "one-way") {
          const arrival = resolveTile(row.querySelector('[data-role="arrival-select"]')?.value);
          if (!arrival) {
            ui.notifications.warn(game.i18n.localize("CTN.Notifications.SelectArrival"));
            return;
          }
          await setOneWay(link, arrival);
          await this.render();
          return;
        }

        if (action === "clear") {
          await clearRouteResolution(link);
          await this.render();
        }
      });
    });
  }

  async close(options = {}) {
    if (activeManager === this) activeManager = null;
    return super.close(options);
  }
}

export function openRouteManager() {
  if (activeManager?.rendered) {
    void activeManager.render({ force: true });
    return activeManager;
  }

  activeManager = new RouteManagerApplication();
  void activeManager.render({ force: true });
  return activeManager;
}
