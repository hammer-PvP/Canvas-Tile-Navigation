/** Short Scene tags and connection codes, such as "CID-CR ⇄ SUB-CAT2 01". */
import { MODULE_ID } from "./constants.mjs";

const TAG_FLAG = "tag";
export const LINK_FLAG = "link";
export const ARROWS = Object.freeze({ both: "⇄", out: "→", back: "←" });
const SMALL_WORDS = /^(d[aeo]s?|e|o|a|os|as|the|of|and|to)$/i;

/** "Cripta do Rei" → CR, "Farol" → FAR, "Catacumbas 2" → CAT2. */
export function initials(text) {
  const words = String(text ?? "").normalize("NFKD").replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const numbers = words.filter((word) => /^\p{N}+$/u.test(word)).join("");
  const letters = words.filter((word) => !/^\p{N}+$/u.test(word));
  const main = letters.filter((word) => !SMALL_WORDS.test(word));
  const used = main.length ? main : letters;
  const short = used.length > 1
    ? used.map((word) => [...word][0]).join("").slice(0, 3)
    : [...(used[0] ?? "")].slice(0, 3).join("");
  return (short + numbers.slice(0, 4)).toLocaleUpperCase();
}

export function cleanTag(value) {
  return String(value ?? "").trim().toLocaleUpperCase().replace(/[^\p{L}\p{N}.-]+/gu, "-")
    .replace(/^[-.]+|[-.]+$/g, "").slice(0, 16);
}

function storedTag(scene) {
  return cleanTag(scene?.getFlag?.(MODULE_ID, TAG_FLAG));
}

/** Every Scene's tag. Stored tags win; suggestions never repeat one. */
export function sceneTags() {
  const tags = new Map();
  const used = new Set();
  const scenes = [...game.scenes].sort((a, b) =>
    (Number(a._stats?.createdTime) || 0) - (Number(b._stats?.createdTime) || 0) || String(a.id).localeCompare(String(b.id)));
  for (const scene of scenes) {
    const tag = storedTag(scene);
    if (tag) { tags.set(scene.uuid, tag); used.add(tag); }
  }
  for (const scene of scenes) {
    if (tags.has(scene.uuid)) continue;
    const base = [initials(scene.folder?.name), initials(scene.name) || "MAP"].filter(Boolean).join("-");
    let tag = base;
    for (let index = 2; used.has(tag); index += 1) tag = `${base}.${index}`;
    tags.set(scene.uuid, tag);
    used.add(tag);
  }
  return tags;
}

export function sceneTag(scene) {
  return storedTag(scene) || sceneTags().get(scene?.uuid) || "";
}

/** Store a tag. Without a value, freezes the suggestion so later renames keep it. */
export async function saveSceneTag(scene, value = null) {
  const tag = value === null ? sceneTag(scene) : cleanTag(value);
  if (!scene || !tag) return false;
  for (const [uuid, other] of sceneTags()) if (uuid !== scene.uuid && other === tag) return false;
  if (storedTag(scene) !== tag) await scene.setFlag(MODULE_ID, TAG_FLAG, tag);
  return true;
}

export function linkInfo(tile) {
  const raw = tile?.getFlag?.(MODULE_ID, LINK_FLAG);
  return raw?.code ? { code: String(raw.code), side: String(raw.side ?? ""), nickname: String(raw.nickname ?? "") } : null;
}

function nextCode(make, matches) {
  let highest = 0;
  for (const scene of game.scenes) for (const tile of scene.tiles) {
    const code = linkInfo(tile)?.code;
    const found = code && /^(.*) (\d+)$/.exec(code);
    if (found && matches.includes(found[1])) highest = Math.max(highest, Number(found[2]));
  }
  return make(String(highest + 1).padStart(2, "0"));
}

/** One number series per pair of Scenes, whatever the direction. */
export function connectionCode(home, other, direction) {
  const tags = sceneTags();
  const [a, b] = [tags.get(home.uuid), tags.get(other.uuid)];
  const arrows = Object.values(ARROWS);
  const prefixes = arrows.flatMap((arrow) => [`${a} ${arrow} ${b}`, `${b} ${arrow} ${a}`]);
  return nextCode((number) => `${a} ${ARROWS[direction]} ${b} ${number}`, prefixes);
}

export function singleCode(scene, word) {
  const prefix = `${sceneTag(scene)} ${word}`;
  return nextCode((number) => `${prefix} ${number}`, [prefix]);
}
