import {
  MODULE_ID,
  DISPLAY_MODES,
  GESTURES,
  ICONS,
  VISIBILITY,
  TRIGGER_PERMISSION,
  LABEL_DISPLAY
} from "./constants.mjs";
import { RegionTransferManager } from "./region-transfer-manager.mjs";
import { RouteManagerApplication } from "./route-manager.mjs";
import { AssetFolderSettingsApplication } from "./asset-folder.mjs";

const choice = (key) => `CTN.Settings.Choices.${key}`;

export function registerSettings() {
  game.settings.register(MODULE_ID, "defaultAssetSource", {
    name: "CTN.AssetFolder.Source",
    hint: "CTN.AssetFolder.Hint",
    scope: "world",
    config: false,
    restricted: true,
    type: String,
    default: "data"
  });

  game.settings.register(MODULE_ID, "defaultAssetFolder", {
    name: "CTN.AssetFolder.Folder",
    hint: "CTN.AssetFolder.Hint",
    scope: "world",
    config: false,
    restricted: true,
    type: String,
    default: ""
  });

  game.settings.registerMenu(MODULE_ID, "assetFolder", {
    name: "CTN.AssetFolder.MenuName",
    label: "CTN.AssetFolder.MenuLabel",
    hint: "CTN.AssetFolder.MenuHint",
    icon: "fa-solid fa-folder-open",
    type: AssetFolderSettingsApplication,
    restricted: true
  });

  game.settings.register(MODULE_ID, "defaultGesture", {
    name: "CTN.Settings.DefaultGesture.Name",
    hint: "CTN.Settings.DefaultGesture.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [GESTURES.SINGLE]: choice("Single"),
      [GESTURES.DOUBLE]: choice("Double"),
      [GESTURES.MIDDLE]: choice("Middle"),
      [GESTURES.ALT]: choice("Alt"),
      [GESTURES.CTRL]: choice("Ctrl")
    },
    default: GESTURES.DOUBLE
  });

  game.settings.register(MODULE_ID, "defaultDisplayMode", {
    name: "CTN.Settings.DefaultDisplayMode.Name",
    hint: "CTN.Settings.DefaultDisplayMode.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [DISPLAY_MODES.THUMBNAIL]: choice("Thumbnail"),
      [DISPLAY_MODES.ICON]: choice("Icon")
    },
    default: DISPLAY_MODES.THUMBNAIL
  });

  game.settings.register(MODULE_ID, "defaultIcon", {
    name: "CTN.Settings.DefaultIcon.Name",
    hint: "CTN.Settings.DefaultIcon.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [ICONS.ARROW]: choice("Arrow"),
      [ICONS.ENTER_DOOR]: choice("EnterDoor"),
      [ICONS.EXIT_DOOR]: choice("ExitDoor"),
      [ICONS.STAIRS_UP]: choice("StairsUp"),
      [ICONS.STAIRS_DOWN]: choice("StairsDown"),
      [ICONS.BACK]: choice("Back")
    },
    default: ICONS.ARROW
  });

  const ColorField = foundry?.data?.fields?.ColorField;
  const iconTintType = ColorField
    ? new ColorField({ nullable: false })
    : String;

  game.settings.register(MODULE_ID, "defaultIconTint", {
    name: "CTN.Settings.DefaultIconTint.Name",
    hint: "CTN.Settings.DefaultIconTint.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: iconTintType,
    default: "#ffffff"
  });

  game.settings.register(MODULE_ID, "defaultVisibility", {
    name: "CTN.Settings.DefaultVisibility.Name",
    hint: "CTN.Settings.DefaultVisibility.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [VISIBILITY.GM]: choice("GMOnly"),
      [VISIBILITY.EVERYONE]: choice("Everyone")
    },
    default: VISIBILITY.GM
  });

  game.settings.register(MODULE_ID, "defaultTriggerPermission", {
    name: "CTN.Settings.DefaultTriggerPermission.Name",
    hint: "CTN.Settings.DefaultTriggerPermission.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [TRIGGER_PERMISSION.GM]: choice("GMOnly"),
      [TRIGGER_PERMISSION.EVERYONE]: choice("Everyone")
    },
    default: TRIGGER_PERMISSION.GM
  });


  game.settings.register(MODULE_ID, "defaultLabelDisplay", {
    name: "CTN.Settings.DefaultLabelDisplay.Name",
    hint: "CTN.Settings.DefaultLabelDisplay.Hint",
    scope: "world",
    config: true,
    restricted: true,
    type: String,
    choices: {
      [LABEL_DISPLAY.OFF]: choice("LabelOff"),
      [LABEL_DISPLAY.HOVER]: choice("LabelHover"),
      [LABEL_DISPLAY.ALWAYS]: choice("LabelAlways")
    },
    default: LABEL_DISPLAY.HOVER
  });

  game.settings.register(MODULE_ID, "showTips", {
    name: "CTN.Settings.ShowTips.Name",
    hint: "CTN.Settings.ShowTips.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  // Last options used for each type in the insertion guide.
  game.settings.register(MODULE_ID, "guideChoices", {
    scope: "client",
    config: false,
    type: Object,
    default: {}
  });

  game.settings.registerMenu(MODULE_ID, "regionTransferManager", {
    name: "CTN.RegionTransfer.Title", label: "CTN.RegionTransfer.MenuLabel", hint: "CTN.RegionTransfer.MenuHint",
    icon: "fa-solid fa-arrows-turn-right", type: RegionTransferManager, restricted: true
  });

  game.settings.registerMenu(MODULE_ID, "routeManager", {
    name: "CTN.RouteManager.MenuName",
    label: "CTN.RouteManager.MenuLabel",
    hint: "CTN.RouteManager.MenuHint",
    icon: "fa-solid fa-route",
    type: RouteManagerApplication,
    restricted: true
  });
}

export function getCreationDefaults() {
  return {
    gesture: game.settings.get(MODULE_ID, "defaultGesture"),
    displayMode: game.settings.get(MODULE_ID, "defaultDisplayMode"),
    icon: game.settings.get(MODULE_ID, "defaultIcon"),
    iconTint: game.settings.get(MODULE_ID, "defaultIconTint"),
    visibility: game.settings.get(MODULE_ID, "defaultVisibility"),
    triggerPermission: game.settings.get(MODULE_ID, "defaultTriggerPermission"),
    labelDisplay: game.settings.get(MODULE_ID, "defaultLabelDisplay")
  };
}
