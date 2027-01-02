# Canvas Tile Navigation — GM User Guide

Canvas Tile Navigation (CTN) lets a GM prepare Scene navigation, arrivals, passages, traps, hazards, portals and visual storytelling directly on Foundry's Canvas. It uses native Scene, Tile and Token documents; D&D5e receives additional party and typed-damage integration. Sequencer and JB2A are optional.

## 1. Install and configure

1. In Foundry Setup, open **Add-on Modules → Install Module** and install CTN using the published manifest URL: `https://github.com/hammer-PvP/Canvas-Tile-Navigation/releases/latest/download/module.json`. For a manual installation, extract the installable `canvas-tile-navigation.zip` into a `canvas-tile-navigation` folder under Foundry's `Data/modules` directory so that `module.json` is at the module root.
2. Launch your World and enable **Canvas Tile Navigation** in **Manage Modules**.
3. Open **Game Settings → Configure Settings → Module Settings** and set your default navigation gesture, icon, permissions, labels and preferred asset folder. These are defaults for new Tiles; configure existing Tiles individually.
4. For Visual FX, install and enable a compatible version of **Sequencer** and either the free or Patreon JB2A library. CTN does not include any JB2A media. Check that the installed library is available in Sequencer before configuring an effect.

**Compatibility:** Foundry V14 is the supported generation. Use compatible optional dependencies and test on a copy of your World. The navigation core is system-agnostic; D&D5e-specific party membership and native damage depend on the game system. No other automation module is required.

## 2. Choose the right Tile

| Tile type | Former name | Use it for |
| --- | --- | --- |
| Group Travel | Navigation Link | The GM clicks and takes the whole party to another Scene. Players can optionally travel alone. |
| Passage | Transition Tile | Each player crosses with their own Token: stairs, doors, portals, within one Scene or between two. |
| Trap or Mechanism | Trigger Tile | Something happens when someone steps on it or uses it. It can deal damage, lead to an Arrival Point, or both. |
| Arrival Point | One-Way Arrival | Only marks where Tokens appear. It serves traps, with or without damage, and ordinary one-way trips. |

Tiles created in earlier versions keep their data, their names and their behavior. Only the names shown by the interface changed.

All CTN Tiles use the native Tile Configuration window with a contextual **Canvas Tile Navigation** tab. Normal Foundry Tiles are not modified. The Tile image is native; the Visual FX editor controls a separate animated presentation.

## 3. Insert a Tile

Select the **Tiles** controls and choose **Insert CTN Tile**.

1. **Choose the type.** Each card says when to use it.
2. **Choose how it works.** Only the options that the type supports are shown, and a sentence at the bottom describes the result. CTN remembers your last choices for each type in this browser.
3. **Click the map** to place this side.
4. **Choose the destination Scene.** Search by Scene, folder, tag or point. To reuse a point that already exists there, select it in the list or on the minimap.
5. **Click the spot in the destination Scene.** CTN opens it for you only; players stay where they are.

CTN then creates both sides, connects them and names them. You can add a nickname, return to the first Scene or insert another Tile.

Nothing is created before the last click, so pressing Esc or **Cancel** leaves no Tiles behind. **Decide later** creates only the first side and lists it as pending in the Route Manager; it is not offered for Group Travel, which needs a destination.

### Options at insertion

| Type | Direction | Options |
| --- | --- | --- |
| Group Travel | Two-way, one-way out, return only | Who can use it, hidden from players |
| Passage | Two-way, one-way out, return only | Stepping on it or double-click, hidden, appears after use, hold the Token, Saving Throw, automatic move or GM confirmation, crossing animation (two-way) |
| Trap or Mechanism | One-way, when it leads somewhere | Models (Fall, Fall with damage, Spikes, On and off), the options above, damage, what happens after triggering |
| Arrival Point | None | Only a click |

Saving Throws and typed damage need D&D5e. A one-way Passage is created as a Trap or Mechanism without damage plus an Arrival Point, so its CTN tab shows those controls.

If you hold the Token without asking for a Saving Throw, the GM always confirms the move in chat.

### Scene tags and names

Each Scene gets a short tag from the initials of its folder and its name. A single word gives its first three letters, and numbers are kept: *Cripta Real* in *Cidade* becomes `CID-CR`, *Catacumbas 2* in *Subterrâneo* becomes `SUB-CAT2`. If two Scenes would share a tag, the second one receives `.2`.

Both sides of a connection share one code:

- `CID-CR ⇄ SUB-CAT2 01` two-way
- `CID-CR → SUB-CAT2 02` one-way out, or a trap
- `CID-CR ← SUB-CAT2 03` return only

The sides end in **A** and **B**, so finding one finds the other. You can edit the tags while choosing the destination. A tag is stored on the Scene the first time it is used, so renaming the Scene does not change it. Changing a tag affects new names only. On Group Travel Tiles, which show a label to players, the code is kept in the Tile name and in the GM lists; players see the destination or your nickname.

### Help bubbles

The **?** marks explain an option without leaving the window. Choose **Hide tips** in the insertion window, or turn off **Show usage tips** in the module settings. The choice applies to that browser only.

## Table of contents

- [Insert a Tile](#3-insert-a-tile)
- [Group Travel and Arrival Points](#core-concepts)
- [GM and player travel](#gm-navigation)
- [Passages](#passages)
- [D&D5e party integration](#dd5e-party-integration)
- [Route Manager](#route-manager)
- [Target picker](#target-picker)
- [Native Region Transfer Manager](#native-region-transfer-manager)
- [Traps and Mechanisms](#traps-and-mechanisms)
- [Saving Throw and Damage](#saving-throw-state)
- [Trigger areas, linked mechanisms and Toggle](#trigger-area-and-effect-area)
- [Visual FX and JB2A](#visual-fx-sequencer--jb2a)
- [Multiple FX and playback order](#multiple-fx-and-playback-order)
- [GM recipes](#gm-recipes)
- [Troubleshooting](#troubleshooting)

## Core Concepts

### Group Travel

A Group Travel Tile is a native Foundry Tile carrying CTN navigation data. Create it with **Insert CTN Tile**, or drag a Scene from the Scene Directory onto the Canvas. Dragging creates only this side, using the defaults from the module settings.

Move or resize it using normal Foundry Tile controls, and use the configured navigation gesture during play. Changing global defaults does not rewrite existing Tiles.

#### Shift drop bypass

CTN normally owns Scene drops used to create Group Travel Tiles.

To bypass CTN, start the drag normally and hold **Shift before releasing the drop**. Foundry or another compatible module can then handle the drop instead.

---

### Display Modes

Group Travel Tiles can use:

- **Scene Thumbnail**
- **Icon**

The built-in navigation icon set includes:

- Generic Arrow
- Enter Door
- Exit Door
- Stairs Up
- Stairs Down
- Return / Back

Icon tint can be configured globally and then adjusted using normal Tile appearance controls.

---

### Navigation Gestures

The global navigation gesture can be configured as:

- Single left click
- Double left click
- Middle click
- Alt + left click
- Ctrl + left click

The default is double left click.

---

## Routes and Arrivals

### Paired Routes

CTN can represent a normal reciprocal route:

```text
Scene A  ↔  Scene B
```

**Insert CTN Tile** with the two-way direction creates and pairs both Tiles. With Scene drag-and-drop, create one Tile in each Scene: CTN pairs them when there is only one possible match. If a pair is ambiguous, choose the return Tile in **Check Routes**.

Route names and labels follow the current destination Scene name dynamically unless a custom label is configured.

---

### Arrival Points

A **Arrival Point** is an insertion location rather than a clickable navigation link.

Typical uses include:

- a pit landing point;
- the bottom of a ladder;
- a portal destination;
- a trap destination;
- a Scene entry that should not automatically create a return route.

One-way trips, one-way Passages and traps create their Arrival Point during insertion. To prepare one in advance, choose **Arrival Point** in **Insert CTN Tile** and click the landing location; then select it as the destination of another Tile. Resize the Tile to the usable landing footprint.

One Arrival may receive multiple incoming CTN sources. For example, the same Arrival can be used by both a Group Travel Tile and a Trap or Mechanism.

---

### Arrival Areas

The physical footprint of an Arrival Tile is the authority for Token placement.

If the GM draws a long corridor-shaped Arrival, CTN fills that corridor. If the Arrival is a square, CTN fills the square.

CTN does not force a fixed square formation.

When possible, Tokens are distributed into available positions inside the Arrival footprint. If there are more Tokens than practical positions, CTN stacks the overflow **inside the allowed Arrival Area** rather than spilling Tokens outside it.

CTN does not perform Wall pathfinding for Arrival placement.

---

## GM Navigation

### Commit

The GM's normal configured navigation gesture performs a collective commit.

CTN:

1. resolves the destination and Arrival;
2. determines the travelling party;
3. prepares or reuses destination Tokens;
4. activates the destination Scene;
5. waits for the destination Canvas lifecycle;
6. removes successfully transferred source Tokens;
7. moves relevant connected users to the destination.

The transition lifecycle is intentionally coordinated with Foundry's Scene loading rather than relying on a fixed delay.

---

### Preview

**Shift + the configured navigation gesture** is GM preview.

Preview:

- changes only the GM's view;
- does not activate the destination Scene for the table;
- does not transfer Tokens;
- does not pull players.

---

## Player Navigation

When a Group Travel Tile is available to players, a player navigation action is individual.

A player never activates the Scene for the whole table and never pulls the full party.

Player interaction requires the player's relevant position to be on or adjacent to the Group Travel Tile. In D&D5e Group-token Scenes, the Group Token can represent the player's position when the player's assigned character belongs to that Group.

---

## Passages

Passages are explicit, player-facing passages between two points. They are separate from Group Travel Tiles, Arrival Points, and Traps and Mechanisms.

Create a Passage with **Insert CTN Tile**. In the two-way direction CTN creates and connects both ends. To connect two existing ends yourself, open one of them and choose the other under **Connect To**.

Two Passages form one exclusive reciprocal pair:

```text
Passage A  ⇄  Passage B
```

Each endpoint has a GM-defined name, a **Connect To** field, an activation mode, native visibility, and an optional transition effect. Connection choices are displayed as `Passage Name (Scene Name)`. A connected Passage remains visible in selection lists but is unavailable to third endpoints. Passage names must be unique within the same Scene; the same name may be reused in different Scenes.

A Passage can connect points in different Scenes or two points inside the same Scene. Same-Scene travel repositions the existing Token Document. Cross-Scene travel reuses an existing destination Token when possible or creates one from the Actor's current Prototype Token, then removes only the source Token after the destination is ready. The World Active Scene is not changed.

The paired Passage is also the arrival point. Passage travel is individual and does not use Arrival Area distribution; multiple travellers intentionally stack at the paired endpoint.

Activation modes are:

- Single Click
- Double Click
- Enter Area

Click activation requires the player's character Token to be on or directly adjacent to the Passage. Enter Area suppresses CTN's own arrival movement so an A → B transfer cannot immediately bounce B → A; after the Token leaves B, entering it normally can activate the return trip.

**Animate Crossing** is off by default. When enabled on an endpoint, the travelling Token visually shrinks to zero before transfer and grows from zero at the paired endpoint. The effect animates only the Token placeable container and restores the native rendered scale after each trip; it does not change Token Document dimensions, texture sizing, or the Prototype Token.

### Saving Throw, hold and confirmation

These options are off by default, and Passages from earlier versions keep crossing at once. Each side has its own settings, which apply to Tokens leaving from it.

- **Ask for a Saving Throw to cross** (D&D5e): choose the ability, the DC and who crosses, whoever passes or whoever fails.
- **Hold the Token until the GM releases it**: available when the Passage activates on entry.
- **Moving the Token**: automatic, or after GM confirmation.
- **Appears after use**: a hidden Passage becomes visible to players, on both ends, once someone uses it.

When one of the first three needs a decision, GMs receive a chat card with PASS / NOT PASS, **Move Token** and **Release Token** or **Do not cross**. The primary connected GM resolves it. If the Token walks away before the card is resolved, it is not pulled back. Passages do not deal damage; use a Trap or Mechanism for that.

---

## D&D5e Party Integration

CTN uses a D&D5e-specific party provider when D&D5e is the active game system.

### Group Actor Authority

When an applicable D&D5e Group Actor exists, **Group membership is the authority for collective GM travel**.

`User.character` does not decide which Actors physically travel.

This means a GM-only test world still transfers Group members even when no player Users exist.

#### Group discovery

CTN prefers:

1. a Group Token explicitly present in the source Scene;
2. a unique D&D5e Group containing the source Scene's character Actors;
3. a compatible primary party reference when available.

If more than one Group is plausible and CTN cannot resolve the party safely, it warns the GM instead of silently guessing.

#### No Group fallback

If no applicable Group exists, CTN treats D&D5e `character` Actors with Tokens in the source Scene as the travelling party.

NPCs and monsters are not pulled into that fallback roster.

#### Existing destination Tokens

For each travelling Actor:

- if a Token for that Actor already exists in the destination Scene, CTN reuses and repositions it;
- otherwise CTN creates the destination Token from the Actor's current Prototype Token.

This avoids unnecessary duplicates when a character is already present in the destination.

#### Group Token destinations

If the destination Scene intentionally represents the party with a relevant Group Token, CTN uses that representation instead of materializing all individual character Tokens.

CTN does not automatically create or delete Group Tokens.

---

## Route Manager

Open **Check Routes** from the Tiles controls or the module settings menu.

Search by name, tag or Scene, or choose **Only pending** to see what still needs a destination. Pending Passages and mechanisms appear first. The list shows 50 routes at a time.

Use **Locate** to find a Tile and **Configure** to edit it. For an unresolved Group Travel Tile, choose the return Tile or the Arrival Point in the same row. The possible states are linked, one-way, unlinked, ambiguous and broken.

An Arrival Point can display multiple **Incoming Sources**, including Group Travel Tiles and mechanisms.

---

## Target picker

Every field that asks for a destination opens the same picker, in the CTN tab and in the Route Manager. Scenes are grouped by folder and show their tag. Selecting a Scene shows its compatible points on a numbered minimap and in a list.

- The search accepts a Scene, folder, tag or point name, and ignores accents.
- **Only free points** is checked by default. Uncheck it to see points that are already in use. Several sources can share one Arrival Point; connected Passages remain exclusive.
- The current choice is always shown.

The picker changes only how you choose. Existing connections and pairing rules stay the same. Scenes whose background is a video show their points without the image.

## Native Region Transfer Manager

Use the manager when an imported adventure already has native Foundry **Scene Regions → Teleport Token** behaviors, for example stairs, dungeon entrances or level transfers. No conversion to CTN Tiles is required.

1. Open the **Tiles** controls and choose **Region Transfer Manager** (or open it from CTN module settings). Only GMs can edit transfers.
2. Choose **Current viewed Scene**, a **Scene folder** (including subfolders), or **All World Scenes**, then click **Scan / Refresh**. Only Scenes imported into the World are inspected, not compendium packs.
3. Each row represents one native teleport behavior and therefore one transfer direction. The destination column identifies its target(s) and shows a reciprocal arrow where a matching active return behavior exists. A missing destination is indicated. Search by scene, region, behavior or destination name.
4. Set an individual row to **Free Flow** (native Allow Choice off) or **Ask Before Transfer** (Allow Choice on). To edit many rows, select the desired rows, choose the property and value, and click **Set selected**. Select both directions of a reciprocal connection if you want both to behave identically. Select visible selects the current search results; hidden selected rows are still included in a bulk edit, and Clear selection resets the selection.
5. The other editable properties are Enabled/Disabled, Snap to Grid, and Placement where the installed native schema exposes placement choices. Use these deliberately; changing the confirmation alone leaves all other fields untouched.
6. Click **Review changes**. Check the before/after values, then **Apply changes**. No changes are written before Apply. If a behavior has changed since scanning, the manager reports that row as failed; rescan and review it again. Other successful rows remain applied.
7. **Restore original** or **Restore selected** stages restoration of properties previously changed by this manager. The first original value of each edited property is stored with the native behavior until restored. Review and apply the restore just like a normal change. Discard pending changes cancels uncommitted edits.

**Important:** Free Flow only disables the optional native teleport choice. It does not change permissions, Scene Levels, other dialogs, or the native token movement logic. When a behavior offers multiple destinations, the Foundry may choose a destination randomly rather than asking the player. Verify these connections before applying Free Flow. The manager does not modify Region shapes, elevation, destination UUIDs, unrelated behaviors, or compendium content. The edited native behaviors continue to work with CTN disabled.

## Traps and Mechanisms

Traps and Mechanisms are CTN's lightweight spatial interaction layer.

They are intentionally narrower than a generic automation engine.

The basic workflow is:

```text
enter the area or double-click the visible mechanism
→ optional movement pause
→ optional saving throw
→ optional damage
→ optional Scene transition
→ optional reveal/state change
```

CTN does not aim to become a general action-chain, macro, lighting, sound, NPC spawning, or scripting platform.

---

### Creating a Trap or Mechanism

Choose **Trap or Mechanism** in **Insert CTN Tile**, start from a model if one fits, and click the Canvas to place it. Everything can be adjusted later in its CTN tab.

The Trigger is a normal Foundry Tile. Use native Tile appearance controls to choose its image, size, opacity, tint, and placement.

A Trigger can begin hidden from players and later reveal according to its configuration. Double-click the Tile with the Tiles controls active to open its normal configuration; use the **Canvas Tile Navigation** tab. Set **Activation Mode** to **On Token Enter** for a pressure plate or **Double-click Tile** for a visible lever. Player click activation needs an assigned Token in range. Use **Initial Visibility** to choose whether the Tile begins hidden or visible. Save changes before testing.

Use the checkboxes for optional features. A disabled section neither applies its consequence nor needs configuration. Its saved choices are retained for later use.

---

### Trigger State

CTN currently uses these persistent Trigger states:

- `ARMED`
- `TRIGGERED`
- `REVEALED`
- `ACTIVE_HAZARD`
- `DISABLED`

State is stored on the Tile and survives normal reloads.

---

### Movement Pause

A Trigger can allow movement to continue or pause the Token when the area is entered.

When paused, the GM receives a Trigger Resolution card.

The **Release Token** button has one responsibility only:

> remove the movement lock for that Token.

Release Token does **not** reveal, hide, re-arm, disable, activate a hazard, change Save state, execute post-trigger behavior, or otherwise modify the Trap or Mechanism.

Trigger state and Token movement lock are deliberately separate concerns.

---

## Saving Throw State

Saving Throw is a stateful Trigger capability.

Enable **Saving Throw** to expose **Ability** and **DC**. The checkbox configures the initial Save state. **Current Save State** reports the operational state of the Trigger. Disable Saving Throw if the mechanism needs no save. A re-arm restores the initial state.

The configured initial state describes how the Trigger starts or re-arms. The current state can be changed by Trigger behavior.

When Save is `ON` and the game system supports the configured save, the GM-only Trigger card provides:

- **PASS**
- **NOT PASS**

CTN does not roll or interpret the player's saving throw. The player may roll from the normal sheet, physical dice, or any other preferred workflow; the GM records the result using PASS or NOT PASS.

When Save is `OFF`, PASS and NOT PASS are skipped and the Trigger proceeds directly to the configured consequence.

---

## Damage

Check **Enable Damage**, add one or more components using the damage controls, and enter a dice formula and damage type for each, for example:

```text
2d6 Piercing
1d6 Poison
```

Damage conditions include:

- Regardless of Save result
- On Failed Save
- On Successful Save
- Full on Failure / Half on Success

When Save is currently `OFF`, save-dependent damage conditions collapse into direct damage for that occurrence. This allows an activated hazard to continue dealing damage without repeatedly asking for a Save.

---

### D&D5e Native Damage

When D&D5e is active, CTN uses the D&D5e Actor damage pipeline rather than reproducing D&D damage rules itself.

The flow is:

```text
Trigger determines who is hit and when damage is eligible
→ GM presses Roll Damage on the Trigger Resolution card
→ CTN rolls the configured typed damage publicly
→ CTN passes the typed components to D&D5e
→ D&D5e applies the damage to the triggering Actor
```

Damage components remain separated by type, so D&D5e can apply its own resistance, immunity, vulnerability, damage modification, temporary HP, damage threshold, and related Actor damage rules.

The damage roll messages are public. The administrative Trigger Resolution card remains GM-only.

In D&D5e, eligible damage is **never rolled merely because a Trigger result was reached or a Token entered an active hazard**. The GM starts damage explicitly with **Roll Damage**. Once pressed, CTN rolls publicly and D&D5e applies the typed damage natively to the triggering Actor; no manual target selection is required.

---

### Generic Damage Fallback

When no dedicated game-system adapter is available, CTN keeps its generic damage controls.

The generic card can roll configured formulas and offers manual multiplier choices:

- Half ×0.5
- Normal ×1
- Double ×2

Game-system-specific concepts such as resistance and immunity are not reimplemented by CTN's generic layer.

---

## Persistent Hazards

A Trigger can be configured to **Next entries: persistent damage hazard** under **After triggering**. Enable Damage and configure at least one valid damage component first.

A common trap workflow is:

```text
Initial trap
Save State = ON
→ character enters
→ GM resolves PASS / NOT PASS
→ Trigger becomes ACTIVE_HAZARD
→ Save State changes to OFF
```

Subsequent entries then become:

```text
enter ACTIVE_HAZARD
→ optional movement pause
→ Roll Damage (GM)
→ native D&D5e application or generic CTN damage flow
→ Release Token
```

No repeated saving throw is required when Current Save State is OFF.

Under the Damage section, **Persistent Hazard Save State** controls whether activating the persistent hazard automatically turns Save OFF or preserves its current state.

Choose the hazard Save policy that fits your encounter: disable the Save after the first activation or keep it enabled.

---

## Reveal Behavior

Tile visibility is controlled by **Reveal Tile**, independently from movement release and post-trigger state.

Check **Enable Tile Reveal** to choose when the Tile appears. Leave it unchecked to disable reveal. Available conditions include:

- On Trigger
- On Failed Save
- On Successful Save

Post-trigger behavior does not use Release Token as a shortcut for visibility changes.

For example:

```text
Reveal: On Failed Save
Result: PASS
→ Tile stays hidden
→ Release Token
→ Tile stays hidden
```

---

## Re-arm When Empty

A Trigger configured to re-arm when empty checks actual Scene Token occupancy.

When the last Token leaves the area:

1. the Trigger returns to `ARMED`;
2. initial visibility is restored;
3. Current Save State is restored from Initial Save State.

Re-arming is driven by occupancy, not by the Release Token button.

---

## Trigger Scene Transitions

Check **Lead to an Arrival Point**, then select the **Destination Scene** and the **Arrival Point**. It works with damage, without damage, or only to move the Token. Choose **Transfer Mode**:

- **GM Confirmation (Move Token)**: the GM uses the Move Token action on the resolution card.
- **Automatic — Move Token**: transfers an eligible Token without a separate Move Token click; if a save determines eligibility, resolve it first.

Use **On Effect Area** if the transfer should happen at the positioned FX rectangle rather than the original Trigger. A Trigger can move the eligible Actor to another Scene and Arrival.

Trigger transitions are individual. A character falling through a pit does not automatically transfer the entire party.

CTN uses the same safe Scene-transfer lifecycle used by navigation, and a Token materialized by CTN can be evaluated against Traps and Mechanisms at its final destination.

This allows chains such as:

```text
hidden pit in Scene A
→ character falls to Scene B Arrival
→ Arrival overlaps spikes
→ spikes create a new, independent Trigger occurrence
```

CTN evaluates the final Arrival position rather than firing a Trigger partway through transfer.

---


## Global Settings

CTN currently exposes world defaults for:

- Navigation Gesture
- Display Mode
- Default Icon
- Default Icon Tint
- Navigation visibility
- Trigger permission
- Destination label display
- Default CTN Asset Folder
- Route Manager

**Show usage tips** is a per-browser preference.

The **Default CTN Asset Folder** is selected through Foundry's native File Picker. CTN stores only the preferred source and folder path; it does not create folders, upload files, copy files, or manage your files. When a Trap, Mechanism or Passage image is browsed from its CTN configuration tab, the File Picker opens at that preferred folder when available.

Creation defaults are copied into new Tiles. Existing Tiles remain individually editable.

---

## CTN Tile Configuration Tab

Tiles created by CTN expose a dedicated **Canvas Tile Navigation** tab in Foundry's native Tile Configuration window. The tab is contextual: Group Travel Tiles, Arrival Points, Traps and Mechanisms, and Passages each show only the CTN controls relevant to that Tile type. Normal non-CTN Tiles do not receive this tab.

Trigger and Passages also expose their native Tile image in this tab, with a Browse button that uses the configured Default CTN Asset Folder when available.

### CTN Library

**CTN Library**, below the Tile image, shows the current image. Click it to open a grid with thumbnails of the images bundled with CTN: icons, hazards, holes and traps. Choosing one fills the native Tile image; save the Tile to apply it. **Custom image** means the Tile uses any other file. The image does not change automatically when a Trigger changes state, so the on/off icons are chosen manually.

### Asset Notice

The bundled visual assets are generic gameplay resources intended to represent common environmental elements, hazards, navigation markers, and similar spatial features. They include concepts such as fire, acid, poison, ice, lava, holes, spikes, and related effects.

These assets are provided solely as optional visual resources for use with Canvas Tile Navigation. They are not intended to reproduce, represent, or reference any specific adventure, setting, map, character, creature, product, brand, or third-party intellectual property.

The bundled assets are not required for CTN's core functionality. GMs may use their own images and artwork for Group Travel Tiles, Traps and Mechanisms, Arrival Areas, Hazard Areas, and other supported Tile-based workflows.

### AI-Assisted Asset Disclosure

Some bundled visual assets included with Canvas Tile Navigation were created with the assistance of generative AI tools and may have received additional manual selection, cleanup, transparency preparation, conversion, or other editing before being packaged with the module.

These AI-assisted assets are used only as optional generic visual resources for gameplay elements such as hazards, holes, spikes, fire, acid, poison, ice, lava, and similar environmental effects. They are not intended to depict or reproduce any specific protected character, setting, adventure, map, product, brand, or third-party artwork.

Canvas Tile Navigation does **not** use, call, or require any generative AI service at runtime. Generative AI is only part of the creation process for some bundled visual assets.

---

## Trigger Area and Effect Area

A Trigger has an original Tile footprint where the mechanism is activated. Its optional Effect Area uses the **primary Visual FX rectangle** positioned by the GM. These are different responsibilities, even if the rectangles overlap.

1. Configure the original Trigger as a pressure plate (**On Token Enter**) or visible lever (**Double-click Tile**).
2. Configure its primary Visual FX, including its destination position and size.
3. Enable the desired consequences. Independently check **On Effect Area** inside Saving Throw, Damage or Scene Transition to assign that consequence to the remote rectangle. Leave the checkbox clear to apply it in the original Tile area.
4. Save and activate the original Trigger. The Effect Area opens and accepts subsequent entries while active. Save/damage/transfer on the Effect Area are resolved for the Token entering that area, not for the character who opened it.

A Save-dependent consequence only uses a Save configured in its own area. The primary FX's dimensions and center define the Effect Area; extra visual layers never create additional hitboxes. Rotation changes the image only, not the axis-aligned mechanical rectangle. A Passage can instead choose **Use Visual FX Area instead of Tile Area**; this replaces the interaction footprint for that Transition only.

**Effect Area State** shows whether a Trigger's area is active. The GM can use **Open Area / Close Area** and Reset. When Visual FX is enabled with an installed effect set to **On Activation**, the configured lifetime governs the area: fixed duration closes on its deadline; natural duration closes when the composition finishes; token/area conditions close according to occupancy; Persistent stays open until explicitly closed. See the lifetime table below. Re-arming the original plate does not by itself close an independently open Effect Area. A portal that closes no longer accepts new transfers; a stale chat card cannot reopen an expired session.

When the visual opening is required but cannot start (for example, no compatible viewer is present or its effect is missing), the module attempts to close the visually governed area rather than leave an invisible portal.

## Linked Activation

Use Linked Activation when **another Trigger controls this Tile**, not just when a single Trigger's FX is displaced.

1. Create a source Trigger, for example a lever.
2. Create a separate target Trap, Mechanism or Passage in the same Scene and configure its own behavior.
3. In the target's CTN configuration, enable **Activate this Tile from another mechanism** and choose the source mechanism. Save. The target is dormant until activated.
4. If the target should display an FX as it is enabled, choose **On Linked Activation**. Select Persistent for a visual that stays open until deactivated.
5. Activate the source during play. The target now responds to its own configured interactions. The GM can also use **Activate Now / Deactivate Now** on the target. A source Toggle can enable and disable linked receivers.

The linked target's state is separate from the visibility of its Tile. Linked Activation is optional; a single pressure plate can open its own displaced Effect Area without a second Tile.

## Toggle Activation and GM control

Under Trigger Activation, enable **Toggle Activation On / Off** to make the mechanism alternate on every distinct valid activation. The first action turns it on, the second off, the third on again. A plate alternates on separate entries; a lever alternates on double-click. OFF closes dependent areas, stops associated active FX (including FX-only mechanisms), and disables linked receivers. Completed damage, saves or transfers are not undone. A finite effect can finish naturally before the switch is turned off; the Toggle state and FX lifetime are separate. Use Persistent for an effect that should remain visible while the switch is on.

While Toggle is enabled, the stored After Trigger preference is not executed. Disabling Toggle restores normal post-trigger behavior. Reset switches the mechanism off and rearms it.

For direct GM control, set **Double-click Tile** and optionally enable:

- **Allow GM activation without a Token** — use the mechanism without selecting or providing a Token, including an empty Scene.
- **GM ignores Token distance** — activate with a selected Token even if it is distant.

A tokenless activation cannot apply Save, Damage or Transfer to a nonexistent actor. Player proximity and permission rules are unchanged. JB2A lighting-like effects are visual storytelling, not Foundry light sources.

## Visual FX (Sequencer + JB2A)

### Select an animation

1. Open a CTN Tile's configuration and its **Canvas Tile Navigation** tab. Check **Enable Visual FX**.
2. Open the JB2A browser beside the primary effect field (magnifying glass). It searches the installed `jb2a.*` Database keys. You may also enter a valid registered path directly.
3. Use **Category, Color, Shape, Variation and Distance** with the search box. All filters default to **All**. Classifications are derived from available Database paths; some assets lack recognizable attributes. Reset filters to All to include them.
4. Browse 100 results per page with first/previous/next/last controls or enter a page number. Select an entry to see an animated preview, then **Use Selected Effect**. Closing the browser without confirming preserves the previous choice.
5. **Preview Locally** samples the selected effect on the GM's Canvas. Browser and editor previews are local; they do not trigger damage, transfer, activation or production FX for players.

### Position, size and rotate

Choose the center of the Tile, another Tile in the Scene, or a custom Scene location. Width and height use grid units. Expand the layer and open **Edit Position / Size on Canvas**. The configuration window minimizes and the editor shows its rectangle and a local animated preview when the asset can be resolved.

- Drag inside the rectangle to move; drag a corner to resize freely.
- Hold **Shift** while resizing to preserve the current aspect ratio.
- Drag the round handle to rotate; hold **Shift** to snap to 15-degree increments.
- Click **Apply** (or Enter) to keep the edits, or **Cancel** (or Esc) to discard. Save the Tile configuration afterward.

The visual angle and extra layers do not rotate or enlarge the original Tile or independently create new mechanical regions. The primary rectangle is the reference only when a consequence explicitly uses Effect Area.

### Event and lifetime

The event choices depend on the Tile type: Trigger (Activation, PASS, NOT PASS, Hazard, Linked Activation), Transition (Before Transition, After Arrival, Linked Activation), Navigation (Activation) and Arrival (Arrival). Choose an event your configuration can actually produce. For example PASS requires a resolved Save.

| Duration / Lifetime | Behavior |
| --- | --- |
| Natural Animation Duration | Plays each layer once. The composition finishes when all scheduled layers finish. A visually governed Trigger Effect Area closes on completion; a safety deadline protects against lost completion messages. |
| Fixed Duration | Whole composition uses the configured seconds from activation. Delayed layers use the remaining window and never start at or after its end. |
| While Activating Token Is Inside | Maintains the effect while the activating Token remains inside the source interaction area. For a remote Trigger portal, this means the original Trigger footprint. |
| While Area Is Occupied | Maintains the effect while the relevant area has occupants. For an ordinary FX, this is the source interaction area. A remote Trigger Effect Area waits for its first visitor, then closes when the last visitor leaves. |
| Persistent — Until Reset / State Change | Remains active until a compatible state change, explicit stop, or Reset. |

For an open portal, use Fixed Duration, Persistent or a suitable occupancy mode. A natural timeline with gaps between layers can leave part of its lifetime without a visible animation, so use overlapping layers or a continuously visible primary effect for portals that should remain visibly open throughout. Set Fade In and Ending (Instant / Fade) with a Fade Out duration. **Overlapping Activations** chooses one active composition per Tile or independent compositions per activation. **Stop Active FX** ends the Tile's active composition and closes an active dependent Effect Area. A player viewing a Scene may originate production playback when the primary GM is on another Scene; a compatible client must remain available to start delayed layers.

## Multiple FX and playback order

Use **Add Layer** inside Visual FX to compose up to 16 animations. Each layer is collapsible and includes its own JB2A browser, preview, position, size and rotation. A new layer starts at the primary effect's current position. Move it elsewhere if desired. **Expand All / Collapse All** only change the editor display; settings are retained. The primary effect remains the mechanical reference regardless of visual or temporal order.

Two independent controls determine the composition:

- **Visual stack:** the up/down arrows reorder the Z-index. Effects later in the list are drawn above earlier layers when Sequencer uses the same render plane.
- **Playback Order:** the primary effect is always #1 and starts at activation. In every additional layer, select a position #2 or later; moving a rank shifts other ranks without changing their visual stack order. The collapsed header reports the playback rank and start mode.

| Start | Meaning |
| --- | --- |
| Together with previous (default) | Launches alongside the previous layer in playback order. All Together reproduces an ordinary simultaneous stack. |
| After Previous | Waits for the previous layer's natural playback to complete, then launches. Available with Natural Animation Duration. |
| After Delay | Waits the configured seconds from the previous layer's launch, not from its end. Useful for persistent, looping or fixed-duration compositions. |

A saved After Previous choice is preserved if you change to a non-natural group lifetime, but the editor explains that the layer uses its explicit delay instead. Returning to Natural restores the original After Previous preference. Delay ranges from 0 to 3600 seconds. Actual rendering may be affected by media loading, especially across networked clients; Together is a common launch, not guaranteed frame-locked video.

The group shares its event, lifetime, fade and overlap policy. With Fixed Duration, a layer scheduled later than the end does not launch. Closing or resetting the mechanism, using Toggle OFF or Stop Active FX cancels scheduled layers and ends active layers in that occurrence. **Preview Stack** gives a local two-second sample of each layer in the configured order with the configured delays; After Previous waits for the preceding sample rather than the full media duration. Use actual activation to test exact timing. The main Tile and other Tiles' effects are not affected by a preview.

### Example: stacked and delayed animation

1. Set the primary portal animation, choose **Persistent**, and position it on the portal area.
2. Add a particles layer. Leave its playback order at #2 and **Together with previous**. Give it its own size.
3. Add a burst layer at #3 and choose **After Delay**, 3 seconds. It will launch three seconds after the particles start. The whole group uses the configured Persistent policy, so the burst layer also persists until the group is closed; use a natural group for one-shot sequences.
4. Move the visual stack arrows to put the particles above the portal, without changing playback ranks. Preview and save. Test Toggle OFF before the third layer starts; the pending burst must not appear later.

For a one-shot explosion followed by smoke and then runes, select **Natural Animation Duration** and configure each extra layer as **After Previous**. Any installed JB2A asset may be selected.

## GM recipes

### Remote one-way portal opened by a plate

1. In the destination Scene create an **Arrival Point**, sizing it for safe arrival.
2. In the source Scene create a Trap or Mechanism at the plate. Choose On Token Enter; keep it hidden if desired. Disable Save, Damage and Pause if unnecessary.
3. Enable Visual FX, choose the portal animation, set **On Activation**, move and resize the primary rectangle to the portal location. Choose **Fixed Duration** (for example 30 seconds) or **Persistent**.
4. Enable Lead to an Arrival Point, check **On Effect Area**, choose the destination Scene and Arrival, select Automatic or GM Confirmation. Choose a suitable After Trigger policy (for example Re-arm when the area is empty). Save.
5. Walk a character onto the plate. Confirm the portal opens without moving that character immediately. Enter the portal with a character and verify the transfer. Close the area or wait for its lifetime, then verify the closed portal cannot transfer anyone. Create a separate exit in the destination if the party must find a way back.

### Lever that opens and closes a portal

Follow the portal recipe, but make the original Tile visible, choose Double-click Tile, enable Toggle and use a Persistent FX. An eligible character can activate the lever, walk to the portal and enter it. A second lever interaction closes it. For a GM-only control, enable the GM permissions as required. This uses one Trigger; Linked Activation is not required.

### Traditional trap and persistent hazard

Create a hidden Trigger with On Token Enter. Enable movement pause if you need to stop a Token while adjudicating the trap. Enable Saving Throw (for example Dexterity DC 14), Damage (for example `2d6` fire) and a condition such as Full on Failure / Half on Success. Leave On Effect Area clear to resolve consequences at the plate. Choose Reveal on Trigger if desired and the intended After Trigger behavior. When a Token enters, record PASS or NOT PASS, press Roll Damage if eligible, and release the Token. For an ongoing hazard, choose Next entries: persistent damage hazard and the appropriate hazard Save policy. To place a hazard remotely instead, configure the primary FX rectangle, assign the Save and Damage to On Effect Area, and open it with the original Trigger; later entries into the active area are resolved individually.

### Environmental visual switch (no Tokens)

Create a visible Trap or Mechanism, choose Double-click Tile and enable Toggle, Allow GM activation without a Token and GM ignores Token distance. Enable only Visual FX with On Activation and Persistent, add and position any desired layers, and leave Save, Damage and Scene Transition disabled. Double-click the mechanism to display the ambient magic, torch-like glow or particles; double-click again to stop them. This does not change mechanical lighting, vision or shadows.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| A route is unlinked or ambiguous | Open Check Routes; choose a return Tile or an existing Arrival Point. Check that the destination exists and save. |
| Player cannot use a Tile | Verify visibility, trigger permission, the selected activation method, assigned character and proximity. Double-click mechanisms must be accessible to players. |
| Portal does not transfer | Check Effect Area State, On Effect Area for Scene Transition, destination and Arrival, Save conditions and transfer mode. GM Confirmation requires Move Token. Confirm the actual interaction rectangle and its lifetime. |
| Token remains held | Use Release Token on its GM chat card; the Tiles controls also offer Release Paused Tokens. Release does not reveal or reset a Trigger. |
| Damage / transition is not eligible | Resolve the configured Save in the same consequence area, confirm required fields and use the appropriate GM action. |
| JB2A list is empty | Enable compatible Sequencer and JB2A modules, ensure the library is registered, and clear filters. Missing media can prevent playback even with an existing path. |
| Visual preview differs from live FX | Save the Tile after applying Canvas edits. Check the selected path, size, angle, stack order, and compatible Sequencer version. Preview Stack is a short sample, not the full lifetime. |
| A layer never starts | Check Playback Order and start mode. After Previous requires Natural; other lifetimes use the explicit delay. A fixed window may expire before a delayed layer is due. A closed mechanism cancels pending starts. |
| Visuals remain after a mechanism closes | Use Stop Active FX or Reset; check whether they belong to a separate Tile or a different activation. Verify with the primary GM and report reproducible behavior. |
| GM is viewing a different Scene | A connected viewer of the target Scene must be able to originate the FX. Delayed layers cannot start on an unrelated Scene. |

For a bug report include Foundry build, game system version, Sequencer/JB2A versions (if relevant), module version, Tile configuration, activation method and whether the issue occurs for GM or player. Use a copy of the World to isolate interactions with other modules.

CTN is designed for navigation, spatial triggers and visual presentation. It does not provide a general macro engine, NPC spawner or native light automation. To bypass CTN on a Scene drag, hold Shift before dropping. For version changes, consult [CHANGELOG.md](CHANGELOG.md).
