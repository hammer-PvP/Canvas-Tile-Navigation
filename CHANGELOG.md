# Changelog

## v1.2.1 — Insertion window fix (2027-01-02)

### Fixed
- **Insert CTN Tile** opens its window again. In v1.2.0 the window overwrote the configuration that Foundry reads when rendering it and failed with "Cannot read properties of undefined (reading 'frame')".

### Compatibility
- No flags, settings or saved data changed.

## v1.2.0 — Guided insertion, Scene tags and target picker (2027-01-02)

### Added
- **Insert CTN Tile** replaces the three creation buttons. The GM chooses the type, direction and behavior, clicks the map, and clicks the arrival in the destination Scene. CTN creates, connects and names both sides. A cancelled or failed insertion leaves no Tiles.
- Scene tags built from folder and Scene initials, editable and stored on the Scene on first use. Both sides of a connection share a numbered code, with an optional nickname.
- Target picker for every destination field: Scenes grouped by folder, search by Scene, folder, tag or point, a numbered minimap and a filter for free points. It replaces the long lists and the Hide Linked Destinations control.
- Two-way Passages can ask for a Saving Throw, hold the Token, wait for GM confirmation and reveal themselves after use. All are off by default and set per side.
- Route Manager search, pending filter and paging. Disconnected Passages and mechanisms without a valid destination are listed.
- Help bubbles in the insertion window and in the CTN tab, with a per-browser setting.

### Changed
- Interface names: Navigation Link is now Group Travel, Transition Tile is Passage, Trigger Tile is Trap or Mechanism, and One-Way Arrival is Arrival Point.
- The Arrival Point description states that it serves traps, with or without damage, and ordinary one-way trips.

### Fixed
- The damage button on a Trigger card keeps working after an automatic transfer moves the Token to another Scene.
- A Trigger that leads to an Arrival Point in the same Scene no longer deletes the Token it just moved.

### Compatibility
- Existing Tiles keep their names, flags and behavior; no migration is needed. New flags are optional: `tag` on Scenes, `link` on Tiles created by the guide, and the Passage options. Earlier versions ignore them, so a Passage set to ask for a Saving Throw would cross directly after a downgrade.
- Scene drag-and-drop and the Shift bypass are unchanged.

## v1.1.22 — Thumbnails in the CTN Library (2027-01-01)

### Changed
- The CTN Library shows a thumbnail and name for every bundled image, in a grid grouped by icons, hazards, holes and traps. It opens inside the Tile Image section, so the window does not cut it off. The closed control shows the current image, including custom ones.

### Compatibility
- Interface only: no flags, settings or mechanics changed, and no migration is needed.

## v1.1.21 — Outlined icons and bundled image library (2027-01-01)

### Added
- Fourteen SVG icons for Trigger and Transition Tiles: one-way fall, Scene transition, portal, energy bridge on/off, lever on/off, pressure plate, spikes, fire, saving throw, reveal, linked activation and generic trap.
- CTN Library list in the Tile Image section of Trigger and Transition Tiles. It fills the native Tile image with a bundled icon, hazard, hole or trap; custom images and the File Picker work as before.
- The hole, trap and hazard images removed in 1.1.8 return at their original paths, resized to 768 px, with cleaned transparency and no hard-cut edges.

### Changed
- The six navigation icons are redrawn as SVG with a dark outline, so they stay readable on light maps. New Tiles use the SVG files. The PNG files keep their paths and carry the same outlined artwork, so existing Tiles show it too.

### Documentation / compatibility
- README describes the library and restores the asset and AI-assistance notices.
- No flags, settings or mechanics changed, and no migration is needed. Images do not switch automatically between Trigger states.

## v1.1.20 — Visual FX panel layout and wider CTN tab (2026-12-31)

### Fixed
- The Visual FX section no longer grows past the Tile Configuration window when a layer has a long effect name. Long layer titles end in an ellipsis and every control stays reachable at narrow widths.

### Changed
- Opening the Canvas Tile Navigation tab widens the native Tile Configuration window to 720 px (limited to the available screen width), once per opening. A width already chosen by the GM, detached windows and Tiles without CTN data are left unchanged.

### Compatibility
- Interface only: no flags, settings or mechanics changed, and no migration is needed.

## v1.1.19 — Native Region Transfer Manager and destination filters (QA, 2026-12-09)

### Added
- GM-only Region Transfer Manager scans the viewed Scene, Scene folders (including descendants) or all World Scenes. Lists each native Teleport Token behavior and its destinations, reciprocal links and missing targets; search and select one or many directions.
- Stage and review individual or bulk edits to native Allow Choice (Free Flow / Ask), enabled state, snap and schema-supported placement. Original values are saved on the behavior for per-field restoration; stale edits and failed writes are reported. Multi-destination Free Flow may choose randomly. No Region conversion or replacement transfer engine.
- Default-on Hide Linked Destinations and text search for CTN route, transition and trigger arrival selectors, including Route Manager. Current selections and broken endpoints remain visible; unchecking restores compatible options without changing route rules.

### Documentation / compatibility
- README explains the GM workflow, review/restore and filtering. Manifest declares Foundry 14 as minimum and verified generation (no build pin); V13 is no longer supported. Actual V14 runtime QA remains required.
- Existing FX, navigation, damage, save, transfer and linked activation mechanics are unchanged. No premium module content distributed.

## v1.1.18 — FX playback timeline and GM guide (QA, 2026-12-09)

### Added
- Independent playback ranks for additional FX layers; the primary effect launches first regardless of Z-index. Together, After Previous and After Delay support mixed concurrent/sequential playback. Existing layers default to Together; original visual stack and mechanical primary geometry are retained.
- After Previous waits for natural playback completion. Non-natural group lifetimes use the saved explicit delay instead, with an explanatory UI hint and preservation of the natural-mode preference. Delays are measured from the preceding layer launch. Fixed Duration is the total group window; late layers are clipped or skipped, not extended beyond the window.
- Preview Stack samples each layer for two seconds while respecting playback order and delays; individual preview and Canvas editing remain local.

### Fixed / refined
- Cancellable occurrence-scoped playback scheduling; Stop, Reset, Toggle OFF and Effect Area closure cancel pending launches as well as active effects. Remote-end messages cancel the runner before effect cleanup. Late callbacks and remote cancellation are guarded by occurrence identity; natural Effect Area safety deadlines account for sequence delays/stages.
- Compact Trigger and FX form spacing, collapsed playback summaries, independent playback-rank controls and translated hints (EN / pt-BR).

### Documentation / compatibility
- README reorganized as a GM user guide: setup, routes, arrivals, traps, portals, Toggle, linked activation, FX, timelines, recipes and troubleshooting. Technical release notes remain here.
- Existing navigation, saving throw, damage, party, linked activation, transition and one-way arrival mechanics retained. Foundry V13.351 remains the declared experimental minimum; V14 remains the established baseline. No JB2A media is included. Existing flags need no manual migration.
- Runtime Foundry V13/V14, real JB2A playback timing and multi-client QA remain required. Local tests exercise scheduling and simulated playback, not actual media rendering.

## v1.1.17 — Visual FX layers (QA candidate)

- Added one Visual FX group with up to 16 independently configurable JB2A layers.
- Each collapsible layer has its own JB2A selection, local preview, Canvas editor, position, size and rotation.
- Move Up / Down controls determine Sequencer Z-index. Expand All / Collapse All are interface-only.
- All configured layers start in parallel on the existing event and share the original lifetime, fade and repeat policy.
- The original first effect remains mechanically authoritative: existing Effect Area, damage, saving throws and teleporting are unchanged. Extra layers are visual-only.
- Older single-FX Tiles retain their original configuration without migration. Additional layers are stored in a separate JSON flag.
- Corrected the playback angle sign so the Sequencer visual matches the GM's PixiJS editor orientation (requires Foundry QA).
- Kept experimental Foundry V13 support and established V14 integration intact; no JB2A media distributed.

**QA:** source-level regression and simulated Sequencer tests only. Not verified in a live Foundry world.

## [1.1.16] — Trigger Toggle FX, GM Remote Control, FX Rotation, Foundry V13 (experimental) (2026-10-26)

- Fix: Toggle OFF now explicitly terminates the Trigger's Visual FX even when no mechanical Effect Area, Save, Damage or Scene Transition is configured. Existing completed consequences are not reversed.
- Trigger double-click: optional GM-only permissions to activate with no Token and/or ignore selected Token distance. Both default OFF for backwards compatibility. No-Token activation is primary-GM-local only and never uses the ordinary player request socket.
- No-Token clicks control activation/linked mechanisms/Visual FX, without inventing an actor or applying Token-specific Save, Damage or Transfer.
- Visual FX editor: rotation field, dedicated rotation handle, animated GM-local Pixi preview while moving, scaling and rotating, Shift for aspect-ratio resize and 15-degree angle snap, Apply/Cancel. Rotation changes presentation only, not the Trigger, Tile or Effect Area hitbox.
- Runtime Sequencer FX applies the saved visual rotation. Existing Tiles default to 0 degrees.
- Compatibility declaration: minimum Foundry V13.351, verified V14. V13 is **experimental/pending user QA**; v1.1.15 remains the approved V14 baseline.
- No changes to navigation, One-Way Arrival, Trigger Save/Damage, Transition, Linked Activation, FX browser filtering or pagination.

## 1.1.15 — Toggle Activation (QA)

### Added

- Optional **Toggle Activation On / Off** on Trigger Tiles, for Enter or Double-click activation.
- Each consecutive valid activation alternates the source mechanism ON/OFF. State changes are serialized per Tile to prevent concurrent clients from double-opening.
- A closing activation disables a dependent remote Effect Area and direct Linked Activation receivers without reversing any previously resolved Saving Throw, Damage, Teleport or one-shot Visual FX.
- ON activation preserves all existing source-area consequences; pure lever/plate switches do not emit an empty GM resolution card.
- Existing After Trigger preference is retained and temporarily not executed in Toggle mode.
- Reset closes the dependent Effect Area and linked receivers before rearming.

### Compatibility / QA

- Toggle is OFF by default on all existing and newly created Trigger Tiles, preserving v1.1.14 mechanics.
- Existing Scene navigation, One-Way Arrival, damage, saves, FX lifetimes and GM confirmation / automatic transitions remain unchanged outside the opt-in path.
- This is a QA candidate; runtime Foundry V14 validation remains required.

## v1.1.14 — Effect Area lifetime and safe portal closure (QA, 2026-10-24)

- The interactive Effect Area follows the Visual FX lifetime configured for `On Activation` rather than remaining mechanically ACTIVE after the animation has ended.
- Fixed Seconds: closes the portal on its deadline; Natural Animation Duration: closes on normal playback completion (60-second fail-safe if playback completion is lost); While Activating Token Is Inside: follows the activating Token in the original Trigger area; While Area Is Occupied: follows occupancy in the remote FX footprint (waits for first visitor, then closes when the last occupant departs after a short movement-commit grace); Persistent: remains active until GM closes/resets.
- Each opening has a persisted session ID; stale video callbacks and older chat cards can never reauthorize a new portal or close a newer opening.
- Closing a portal (including Stop Active FX) stops only its Tile's FX and blocks late manual/automatic transfers. Missing/failed FX launch closes visually governed portals rather than leaving invisible active portals.
- Existing pre-1.1.14 Effect Areas without a lifecycle session fail closed after upgrade; the GM must reopen/retrigger them.
- Preserves independent Trigger rearming, original activation Tile, remote Effect Area, On Effect Area Save/Damage/Transition, one-way arrivals and navigation.
- QA release candidate only; interactive GM/player Foundry V14 + Sequencer/JB2A validation remains necessary.

## v1.1.13d — Trigger and FX Area separation (QA)

- Trigger activation always belongs to the original Tile, by Token entry or optional double-click; when linked to another Trigger, the existing cross-Tile activation feature remains available at the top of the Trigger configuration.
- Saving Throw, Damage and Scene Transition now each offer an independent **On Effect Area** option. The original area opens the effect zone; it no longer gets replaced by the Visual FX rectangle.
- Effect Area has an independent active state, which can be opened/closed by the GM; normal Trigger rearm does not close an open portal. Reset closes it.
- Saving Throw on the Effect Area resolves for the Token entering that area, not the character who opened it.
- Scene Transition supports GM confirmation or automatic actor transfer, using the pre-existing Destination Scene/Arrival and one-way route machinery.
- Distinct movement detection for original and FX area, including overlap protection; preserve earlier effects and route mechanics by default.
- Linked Activation moved to the top of Trigger Tile settings; previous options remain for independent target Tiles.
- Compact Trigger checkboxes and filter fields for Destination Scene and Arrival selections.


## 1.1.13c — Interactive Visual FX area and Linked Activation (QA, 2026-10-24)

- Optional checkbox on Trigger/Transition Tiles: use the Visual FX rectangle as the **single** interaction area instead of the original Tile bounds. Existing Save, Damage, Transition, pairing and activation gestures remain authoritative.
- Same-scene Linked Activation: an existing Trigger can awaken a dormant Trigger or Transition Tile, without introducing a new macro system or duplicating mechanics. GM can toggle active state manually.
- New optional Visual FX event `On Linked Activation`, suitable for persistent portal/hazard FX. Sequencer remains optional for the mechanics.
- Old Tiles remain configured for their original Tile area with Linked Activation OFF.
- QA only: validate on real Foundry V14 with GM/player clients, collisions, hidden Tiles, Scene changes and Sequencer lifetime.

## 1.1.13b — JB2A browser filters and paging (QA, 2026-10-24)

- Search is performed over the entire installed JB2A Sequencer Database, with 100 results rendered per page rather than a hard 180-item cap.
- Compact First, Previous, direct page number/Go, Next and Last navigation.
- Optional Category, Color, Shape, Variation and Distance filters, each with an All setting. Filter options are inferred from installed database paths; unclassified effects remain accessible with All.
- Local animated preview and explicit effect confirmation are preserved. No change to the FX runner, Tile mechanics, Scene transitions or canvas editor.
- QA build: requires real Foundry V14 + Sequencer/JB2A testing before approval.


All notable changes to Canvas Tile Navigation are documented here, with the newest version first.

## 1.1.13a — PixiJS 7 canvas editor fix (2026-10-24)

- Fix FX footprint editor drawing and resize handles in Foundry V14 (PixiJS 7).
- Draw the editor in the canvas interface layer and clean up the overlay on close/error.
- No change to Tile hitboxes, movement behavior, or other feature configuration.

## 1.1.13 — Visual FX refinements (2026-10-23)

- Carries forward the Trigger Tile progressive-option checkboxes and dependency protections approved in the v1.1.12 QA build.
- Conditional Visual FX: explicit unlimited looping for persistent occupancy, movement grace and occupancy polling, including paused/crossing Token movements.
- Remote Visual FX: start acknowledgment and timeout cleanup to avoid stale "one active effect" locks when a player has the Scene loaded and the GM does not.
- JB2A browser: live animated GM-only media preview while browsing; explicit selection/confirmation without changing the Tile until confirmation.
- FX canvas editor: move + resize four corners across multiple interactions, Apply/Cancel, width/height independent of CTN Tile hitbox.
- Sequencer/JB2A remain optional. No third-party visual media included.

## 1.1.12

### Added

- Optional Sequencer + JB2A Visual FX for CTN Navigation, Arrival, Trigger, and Transition Tiles.
- A single Enable Visual FX checkbox reveals the contextual FX editor only when enabled.
- Installed JB2A effect search, per-Tile event selection, a local preview, independently sized and positioned FX, and canvas placement with movable/resizable bounds.
- Duration modes: natural playback, fixed seconds, activating Token inside area, any Token occupying area, and persistent until reset/state change.
- Configurable entry fade, instant or faded ending, and one effect per Tile versus independent activations.
- GM-authoritative event dispatch and selective cleanup by Tile UUID; no bundled JB2A assets or new mandatory dependencies.

### Preserved

- Transition pairing, movement, Trigger state/save/damage, Navigation, Arrivals, party/group, and Route Manager mechanics are unchanged.

## 1.1.11

### Fixed

- Hidden **Transition Tiles** configured with **Enter Area** once again trigger correctly for player-controlled Tokens.
- Hidden visibility still blocks player **Single Click** and **Double Click** activation, but no longer blocks movement-based activation.

## 1.1.10

### Added

- Dedicated **Canvas Tile Navigation** tab in native Tile Configuration for CTN Tiles.
- World-level Default CTN Asset Folder configuration using Foundry's native File Picker.
- Tile image picker inside Trigger and Transition CTN tabs, opening from the configured default folder when available.

### Fixed

- Transition Effect now animates the Token placeable container instead of native TokenMesh texture scaling, preventing Token size growth after repeated trips.

### Preserved

- Navigation, Arrival, Trigger, Save, Damage, Group, Route Manager, and Transition travel rules are unchanged.

## 1.1.9

### Added

- Transition Tiles as explicit exclusive 1 ↔ 1 passage pairs.
- Transition creation tool under Foundry's native Tiles controls.
- Same-Scene and cross-Scene individual Token transitions.
- Single Click, Double Click, and Enter Area activation modes.
- Manual visibility and optional Token shrink/grow transition effect.
- Connected / Disconnected / Broken status and reciprocal Disconnect behavior.
- Transition names unique per Scene and `Name (Scene)` pairing labels.

### Preserved

- Existing Navigation Link, One-Way Arrival, Trigger, Damage, Save, Group, and Route Manager behavior is unchanged.

## 1.1.8

### Changed

- Distribution package normalized to retain only the module's basic navigation icons.

### Removed

- Bundled hole, trap, hazard, and internal placeholder image libraries.

## 1.1.7

### Changed

- Trigger damage is no longer rolled or applied automatically when PASS / NOT PASS makes damage eligible.
- Entering an active Persistent Hazard no longer rolls or applies damage automatically.
- The GM now explicitly starts every eligible damage occurrence with **Roll Damage**.
- In D&D5e, **Roll Damage** keeps the public roll and native typed `Actor5e.applyDamage()` application.
- Generic systems keep the existing CTN Roll / multiplier / Apply workflow.

### Fixed

- Persistent hazards can now be intentionally ignored for a specific occurrence by releasing the Token without rolling damage.

## 1.1.6

### Added

- Stateful Saving Throw capability with separate **Initial Save State** and **Current Save State** (`ON` / `OFF`).
- Persistent Hazard option to turn Save State OFF when the hazard activates.
- D&D5e native typed damage application through the Actor damage pipeline.
- Public D&D5e damage roll messages while Trigger Resolution remains GM-only.
- Root `README.md` as the maintained module guide.
- Root `CHANGELOG.md` as the maintained version history.

### Changed

- `Release Token` now performs movement unlock only and never mutates Trigger state, visibility, re-arm state, Save state, or post-trigger behavior.
- PASS / NOT PASS and Trigger configuration now drive Trigger state transitions independently from movement release.
- Persistent damage areas can skip subsequent Saving Throws through mutable Save State instead of a hard-coded mode check.
- Re-arming restores the Trigger's configured initial Save State.
- Reveal conditions now own Tile visibility; post-trigger state changes no longer reveal a Tile as a side effect.
- In D&D5e, eligible Trigger damage is rolled publicly and applied automatically to the Actor that entered the Trigger.
- Generic CTN damage controls remain available when no native game-system adapter is used.

### Fixed

- Releasing a Token no longer reveals a Tile configured to reveal only on failure.
- Releasing a Token no longer disables or resets an already active persistent hazard.
- Activated hazards no longer repeatedly request a Save when their Current Save State has been turned OFF.
- Older active persistent hazards without a saved runtime Save State migrate to the new default Save-OFF behavior when appropriate.

## 1.1.5

### Added

- First bundled runtime asset library for holes, traps, and hazards.

### Changed

- D&D5e Group Actor membership became the authority for collective GM travel.
- Group members are no longer filtered through `User.character`.
- If no applicable Group exists, D&D5e falls back to `character` Actors physically present in the source Scene.
- `User.character` is used for player-client routing rather than physical party roster membership.
- Ambiguous Group selection warns the GM instead of guessing.

### Fixed

- GM-only test worlds can transfer party members without requiring non-GM Users.
- Existing destination Tokens continue to be reused instead of duplicated.

## 1.1.4

### Added

- Incoming Sources model for Arrivals.
- PASS / NOT PASS GM adjudication for Trigger saves.
- Persistent damage state handling.
- Trigger evaluation after CTN-controlled Token arrival.
- D&D5e typed damage application with multiplier support.

### Changed

- One Arrival can receive multiple Navigation Link and Trigger sources.
- Re-arm logic uses actual Scene Token occupancy.

## 1.1.3

### Added

- Arrival Areas with Token distribution constrained to the GM-drawn Tile footprint.
- Trigger Tiles with movement pause, save, damage, reveal, transition, and post-trigger state behavior.
- Persistent Trigger states.

## 1.1.2

### Added

- D&D5e Group Actor-aware party transfer.
- Safe Scene transition lifecycle using destination readiness instead of fixed delays.
- Live Actor / Prototype Token materialization.

### Fixed

- Prevented Scene switching while the previous/current view was still loading.

## 1.1.1

### Changed

- Refined GM commit, GM preview, and player self-navigation semantics.
- Improved Route Manager UX and initial Token placement.

## 1.1.0

### Added

- Destination labels.
- Route Manager / Check Routes.
- One-Way Arrivals.
- Player proximity requirements.
- GM preview navigation.
- Token arrival handling.

## 1.0.0

### Added

- Stable Canvas-based Scene navigation core.
- Scene drag-and-drop Navigation Tile creation.
- Thumbnail and built-in icon display modes.
- Configurable navigation gestures.
- Shift-drop bypass for Foundry/other-module handling.
- Full native Tile hit area interaction.
