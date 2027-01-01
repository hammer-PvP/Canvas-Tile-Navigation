import { MODULE_ID } from "./constants.mjs";

const ROOT = `modules/${MODULE_ID}/assets`;

// Bundled images offered by the CTN tab. Labels use CTN.AssetLibrary.<label>.
const GROUPS = Object.freeze([
  {
    label: "Icons",
    folder: "icons",
    items: [
      ["arrow.svg", "Arrow"],
      ["back.svg", "Back"],
      ["enter-door.svg", "EnterDoor"],
      ["exit-door.svg", "ExitDoor"],
      ["stairs-up.svg", "StairsUp"],
      ["stairs-down.svg", "StairsDown"],
      ["pit-fall.svg", "PitFall"],
      ["scene-transition.svg", "SceneTransition"],
      ["portal.svg", "Portal"],
      ["energy-bridge-on.svg", "EnergyBridgeOn"],
      ["energy-bridge-off.svg", "EnergyBridgeOff"],
      ["lever-on.svg", "LeverOn"],
      ["lever-off.svg", "LeverOff"],
      ["pressure-plate.svg", "PressurePlate"],
      ["spikes.svg", "Spikes"],
      ["hazard-fire.svg", "HazardFire"],
      ["saving-throw.svg", "SavingThrow"],
      ["reveal.svg", "Reveal"],
      ["linked.svg", "Linked"],
      ["trap-warning.svg", "TrapWarning"]
    ]
  },
  {
    label: "Hazards",
    folder: "hazards",
    items: [
      ["acid.webp", "Acid"],
      ["cloud_acid_necrotic.webp", "CloudAcidNecrotic"],
      ["cloud_poison.webp", "CloudPoison"],
      ["fire1.webp", "Fire1"],
      ["fire2.webp", "Fire2"],
      ["ice.webp", "Ice"],
      ["lava.webp", "Lava"],
      ["necrotic.webp", "Necrotic"],
      ["poison.webp", "Poison"]
    ]
  },
  {
    label: "Holes",
    folder: "holes",
    items: [
      ["grass_hole.webp", "GrassHole"],
      ["mud_hole.webp", "MudHole"],
      ["stone_hole.webp", "StoneHole"],
      ["tiles_hole.webp", "TilesHole"]
    ]
  },
  {
    label: "Traps",
    folder: "traps",
    items: [
      ["spikes_floor1.webp", "SpikesFloor1"],
      ["spikes_floor2.webp", "SpikesFloor2"],
      ["spikes_mud_hole.webp", "SpikesMudHole"],
      ["stone_spikes_hole.webp", "SpikesStoneHole"]
    ]
  }
]);

/** Bundled images grouped for display: [{ label, items: [{ path, label }] }]. */
export function assetLibrary() {
  return GROUPS.map((group) => ({
    label: `CTN.AssetLibrary.${group.label}`,
    items: group.items.map(([file, label]) => ({
      path: `${ROOT}/${group.folder}/${file}`,
      label: `CTN.AssetLibrary.${label}`
    }))
  }));
}
