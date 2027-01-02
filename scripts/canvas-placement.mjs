/** One-click Canvas placement with a persistent banner, shared by every CTN Tile type. */
let cancelActive = null;

function getCanvasElement() {
  return canvas?.app?.canvas ?? canvas?.app?.view ?? null;
}

/** Abort the placement in progress, if any. Its promise resolves to null. */
export function cancelPlacement() {
  cancelActive?.();
}

/** Ask the GM for one point. Resolves to Canvas coordinates, or null when cancelled. */
export function placeOnCanvas(message) {
  cancelPlacement();
  const element = getCanvasElement();
  if (!game.user?.isGM || !canvas?.ready || !(element instanceof HTMLCanvasElement)) return Promise.resolve(null);

  return new Promise((resolve) => {
    const banner = document.createElement("div");
    banner.className = "ctn-placement";
    banner.setAttribute("role", "status");
    const text = document.createElement("span");
    text.textContent = message;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = game.i18n.localize("CTN.Guide.CancelPlacement");
    banner.append(text, button);

    const finish = (point) => {
      if (cancelActive !== cancel) return;
      cancelActive = null;
      element.removeEventListener("pointerup", onPointer, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      element.classList.remove("ctn-placing");
      banner.remove();
      resolve(point);
    };
    const cancel = () => finish(null);
    const onPointer = (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      finish(canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY }));
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    };

    cancelActive = cancel;
    button.addEventListener("click", cancel);
    element.addEventListener("pointerup", onPointer, { capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    element.classList.add("ctn-placing");
    document.body.append(banner);
  });
}

/** Keep the new Tile centred on the clicked point whatever anchor the core applied. */
export async function centerTileOn(tile, point) {
  const center = tile?.shape?.center;
  const dx = Math.round(point.x - Number(center?.x));
  const dy = Math.round(point.y - Number(center?.y));
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || (Math.abs(dx) < 2 && Math.abs(dy) < 2)) return;
  await tile.update({ x: Math.round(tile.x + dx), y: Math.round(tile.y + dy) });
}
