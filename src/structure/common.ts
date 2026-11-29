import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { isValidTarget } from "../extensions.js";

/** A weapon mount entry: the mount object and the weapons loaded in it. */
interface WeaponMountEntry {
  index: number;
  mount: any; // the mount object from loadout.weapon_mounts (or synthetic for NPC)
  weapons: Item[];
  name: string;
}


/** A choice row in the dialog — either a mount or a system. */
interface DestructionChoiceRow {
  id: string;
  type: "mount" | "system";
  mountData?: WeaponMountEntry; // present when type === "mount"
  systemData?: Item; // present when type === "system"
  img: string;
  labelHtml: string;
  sublabel: string;
  selectable: boolean;
}

export type SystemTraumaFilter = "all" | "mounts" | "systems";


/** Check if an item is indestructible */
function isIndestructible(item: Item): boolean {
  return !!(item.system?.all_tags ?? item.system?.tags)?.some(
    (tag: any) => tag.lid === "tg_indestructible",
  );
}


/**
 * Destroys the picked mount's weapons or the picked system.
 * @returns Array of destroyed item names.
 */
export async function destroyItem(choice: DestructionChoice): Promise<string[]> {
  const destroyed: string[] = [];
  if (choice.type === "mount") {
    for (const weapon of choice.mount.weapons) {
      if (isIndestructible(weapon)) continue;
      // @ts-ignore
      await weapon.update({ "system.destroyed": true });
      destroyed.push(weapon.name);
    }
  } else if (choice.type === "system") {
    // @ts-ignore
    await choice.system.update({ "system.destroyed": true });
    destroyed.push(choice.system.name);
  }
  return destroyed;
}


/**
 * Gather all weapon mounts for destruction.
 * For PCs: real mounts from loadout.weapon_mounts.
 * For NPCs: each weapon item is wrapped in a synthetic mount (matching lancer-automations pattern).
 */
function getValidWeaponMounts(actor: LancerActor, includeDestroyed = false): WeaponMountEntry[] {
  // NPCs: wrap each weapon item in a synthetic mount
  if (actor.is_npc?.()) {
    const weapons = actor.items.filter(
      (item) => item.type === "npc_feature" && item.system?.type === "Weapon",
    );
    const validMounts: WeaponMountEntry[] = [];
    for (let i = 0; i < weapons.length; i++) {
      const weaponItem = weapons[i];
      if (includeDestroyed || isValidDestructionChoice(weaponItem)) {
        validMounts.push({
          index: i,
          mount: { type: "Weapon", slots: [] },
          weapons: [weaponItem],
          name: weaponItem.name,
        });
      }
    }
    return validMounts;
  }

  // PCs: use real weapon mounts from loadout
  if (!actor.system?.loadout?.weapon_mounts) return [];
  const validMounts: WeaponMountEntry[] = [];
  const mounts = actor.system.loadout.weapon_mounts;
  for (let i = 0; i < mounts.length; i++) {
    const mount = mounts[i];
    const weapons: Item[] = [];
    for (const slot of mount.slots || []) {
      if (slot.weapon && slot.weapon.status === "resolved" && slot.weapon.value) {
        const weaponItem = slot.weapon.value;
        if (includeDestroyed || isValidDestructionChoice(weaponItem)) {
          weapons.push(weaponItem);
        }
      }
    }
    if (weapons.length > 0) {
      validMounts.push({
        index: i,
        mount,
        weapons,
        name: `${mount.type} Mount`,
      });
    }
  }
  return validMounts;
}

/**
 * Gather all systems for destruction.
 * For PCs: from loadout.systems.
 * For NPCs: npc_feature items with type "System".
 */
function getValidSystems(actor: LancerActor, includeDestroyed = false): Item[] {
  if (actor.is_npc?.()) {
    const features = actor.items.filter(
      (item) => item.type === "npc_feature" && item.system?.type === "System",
    );
    return features.filter((f) => includeDestroyed || isValidDestructionChoice(f));
  }

  if (!actor.system?.loadout?.systems) return [];
  const validSystems: Item[] = [];
  for (const systemRef of actor.system.loadout.systems) {
    if (systemRef && systemRef.status === "resolved" && systemRef.value) {
      const systemItem = systemRef.value;
      if (includeDestroyed || isValidDestructionChoice(systemItem)) {
        validSystems.push(systemItem);
      }
    }
  }
  return validSystems;
}


/** The resolved choice from the dialog, passed to destroyItem. */
type DestructionChoice =
  | { type: "mount"; mount: WeaponMountEntry }
  | { type: "system"; system: Item };

/** Check if an item is a valid destruction choice (not already destroyed, not limited with 0 uses) */
function isValidDestructionChoice(item: Item): boolean {
  if (!item) return false;
  if (item.system?.destroyed === true) return false;
  const isLimited = item.system?.tags?.some(
    (tag: any) => tag.lid === "tg_limited" || tag.is_limited,
  );
  if (isLimited) {
    return (item.system?.uses?.value ?? 0) > 0;
  }
  return true;
}

/**
 * Show a dialog listing weapon mounts and systems for the actor to choose one to destroy.
 * For PCs, weapon mounts are presented as mount slots (destroying the mount destroys all weapons in it).
 * For NPCs, each weapon is wrapped in a synthetic mount so the same mount-centric model applies.
 * @returns The chosen mount or system, or null if cancelled.
 */
export async function showSystemTraumaDialog(
  actor: LancerActor,
  initialFilter: SystemTraumaFilter = "all",
): Promise<DestructionChoice | null> {
  if (!isValidTarget(actor)) {
    ui.notifications!.warn("Only mechs and NPCs can suffer system trauma.");
    return null;
  }

  const validMounts = getValidWeaponMounts(actor);
  const validSystems = getValidSystems(actor);
  const allMounts = getValidWeaponMounts(actor, true);
  const allSystems = getValidSystems(actor, true);

  if (validMounts.length === 0 && validSystems.length === 0) {
    if (allMounts.length === 0 && allSystems.length === 0) {
      ui.notifications!.warn("No weapons or systems found on this actor.");
    } else {
      ui.notifications!.warn("All weapons and systems are already destroyed or indestructible.");
    }
    return null;
  }

  // Build choice rows from mounts
  const choices: DestructionChoiceRow[] = allMounts.map((mountEntry) => {
    const allIndestructible =
      mountEntry.weapons.length > 0 && mountEntry.weapons.every((w) => isIndestructible(w));
    const hasValidWeapon = mountEntry.weapons.some((w) => isValidDestructionChoice(w));

    // Build label HTML showing each weapon in the mount
    const labelHtml = mountEntry.weapons
      .map((weapon) => {
        const destroyed = weapon.system?.destroyed === true;
        const indestructible = !destroyed && isIndestructible(weapon);
        const badge = destroyed
          ? '<span style="font-size:0.7em;background:#b71c1c;color:#fff;padding:1px 4px;border-radius:3px;margin-left:5px;">DESTROYED</span>'
          : indestructible
            ? '<span style="font-size:0.7em;background:#1a3a5c;color:#7ec8e3;padding:1px 4px;border-radius:3px;margin-left:5px;">INDESTRUCTIBLE</span>'
            : "";
        return `<div style="display:block;margin-bottom:2px;"><span style="font-weight:bold;">${weapon.name}${badge}</span></div>`;
      })
      .join("");

    return {
      id: `mount_${mountEntry.index}`,
      type: "mount" as const,
      mountData: mountEntry,
      img: mountEntry.weapons[0]?.img || "icons/svg/item-bag.svg",
      labelHtml,
      sublabel: mountEntry.name,
      selectable: !allIndestructible && hasValidWeapon,
    };
  });

  // Build choice rows from systems
  const systemChoices: DestructionChoiceRow[] = allSystems.map((systemItem) => {
    const destroyed = systemItem.system?.destroyed === true;
    const indestructible = !destroyed && isIndestructible(systemItem);
    const badge = destroyed
      ? '<span style="font-size:0.7em;background:#b71c1c;color:#fff;padding:1px 4px;border-radius:3px;margin-left:5px;">DESTROYED</span>'
      : indestructible
        ? '<span style="font-size:0.7em;background:#1a3a5c;color:#7ec8e3;padding:1px 4px;border-radius:3px;margin-left:5px;">INDESTRUCTIBLE</span>'
        : "";
    return {
      id: `system_${systemItem.id}`,
      type: "system" as const,
      systemData: systemItem,
      img: systemItem.img || "systems/lancer/assets/icons/mech_system.svg",
      labelHtml: `<div style="display:block;margin-bottom:2px;"><span style="font-weight:bold;">${systemItem.name}${badge}</span></div>`,
      sublabel: systemItem.system?.type || "SYSTEM",
      selectable: isValidDestructionChoice(systemItem) && !indestructible,
    };
  });

  const allChoices = [...choices, ...systemChoices];

  return new Promise((resolve) => {
    const matchesFilter = (
      choice: DestructionChoiceRow,
      filter: SystemTraumaFilter,
    ) =>
      filter === "all" ||
      (filter === "mounts" ? choice.type === "mount" : choice.type === "system");
    let selectedFilter = initialFilter;
    let selectedId = allChoices.find(
      (choice) => matchesFilter(choice, selectedFilter) && choice.selectable,
    )?.id;

    const content = `
      <div style="padding:10px;">
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          Show
          <select id="trauma-filter">
            <option value="all" ${initialFilter === "all" ? "selected" : ""}>ALL</option>
            <option value="mounts" ${initialFilter === "mounts" ? "selected" : ""}>Mounts</option>
            <option value="systems" ${initialFilter === "systems" ? "selected" : ""}>Systems</option>
          </select>
        </label>
        <div style="font-size:0.72em;color:#777;font-style:italic;margin-bottom:6px;">
          <i class="fas fa-info-circle"></i> Select a weapon mount or system to destroy.
        </div>
        <div style="max-height:350px;overflow-y:auto;padding-right:5px;">
          ${allChoices
      .map(
        (item) => `
            <div class="trauma-choice-item ${item.selectable ? "" : "unselectable"}"
                 data-item-id="${item.id}"
                 style="display:flex;align-items:center;padding:5px 8px;
                        border:1px solid ${item.selectable && item.id === selectedId ? "#ff6400" : "#444"};
                        margin-bottom:3px;cursor:${item.selectable ? "pointer" : "not-allowed"};
                        border-radius:3px;
                        background:${item.selectable && item.id === selectedId ? "rgba(255,100,0,0.05)" : "rgba(255,255,255,0.03)"};
                        opacity:${item.selectable ? "1" : "0.6"};">
              <img src="${item.img}" style="width:28px;height:28px;object-fit:contain;margin-right:8px;border:1px solid #333;flex-shrink:0;">
              <div style="flex:1;min-width:0;">
                <div style="margin-bottom:1px;">${item.labelHtml}</div>
                <span style="font-size:0.68em;opacity:0.45;text-transform:uppercase;font-weight:bold;letter-spacing:0.5px;">${item.sublabel}</span>
              </div>
              <i class="fas fa-check" style="color:#ff6400;margin-left:6px;font-size:0.85em;visibility:${item.id === selectedId && item.selectable ? "visible" : "hidden"};"></i>
            </div>
          `,
      )
      .join("")}
        </div>
      </div>
      <div class="trauma-empty" style="display:none;color:#777;font-style:italic;padding:8px;">
        No choices in this category.
      </div>
    `;

    new Dialog({
      title: "System Trauma",
      content,
      buttons: {
        destroy: {
          icon: '<i class="fas fa-trash"></i>',
          label: "Destroy",
          callback: () => {
            const item = allChoices.find((c) => c.id === selectedId);
            if (!item || !item.selectable) {
              ui.notifications!.warn("Selected item cannot be destroyed.");
              resolve(null);
              return;
            }
            if (item.type === "mount") {
              resolve({ type: "mount", mount: item.mountData! });
            } else {
              resolve({ type: "system", system: item.systemData! });
            }
          },
        },
        cancel: {
          icon: '<i class="fas fa-times"></i>',
          label: "Cancel",
          callback: () => resolve(null),
        },
      },
      default: "destroy",
      render(element) {
        const $html = $(element);
        const updateVisibleChoices = () => {
          selectedFilter = $html.find("#trauma-filter").val() as SystemTraumaFilter;
          const visibleChoices = allChoices.filter((choice) => matchesFilter(choice, selectedFilter));
          if (!visibleChoices.some((choice) => choice.id === selectedId && choice.selectable)) {
            selectedId = visibleChoices.find((choice) => choice.selectable)?.id;
          }

          $html.find(".trauma-choice-item").each(function () {
            const $item = $(this);
            const itemId = String($item.data("item-id"));
            const choice = allChoices.find((item) => item.id === itemId);
            const visible = !!choice && matchesFilter(choice, selectedFilter);
            const selected = visible && choice?.selectable && itemId === selectedId;
            $item.toggle(visible).css({
              border: selected ? "1px solid #ff6400" : "1px solid #444",
              background: selected ? "rgba(255,100,0,0.05)" : "rgba(255,255,255,0.03)",
            });
            $item.find(".fa-check").css("visibility", selected ? "visible" : "hidden");
          });
          $html.find(".trauma-empty").toggle(visibleChoices.length === 0);
        };

        $html.find("#trauma-filter").on("change", updateVisibleChoices);
        updateVisibleChoices();
        $html.find(".trauma-choice-item:not(.unselectable)").on("click", function () {
          $html
            .find(".trauma-choice-item")
            .css({ border: "1px solid #444", background: "rgba(255,255,255,0.03)" })
            .find(".fa-check")
            .css("visibility", "hidden");
          $(this)
            .css({ border: "1px solid #ff6400", background: "rgba(255,100,0,0.05)" })
            .find(".fa-check")
            .css("visibility", "visible");
          selectedId = $(this).data("item-id");
        });
      },
    }).render(true);
  });
}

/**
 * Kill the crab
 * @param actor
 */
export async function shindeKudasai(actor: LancerActor) {
  await actor.update({
    "system.hp.value": actor.system.hp.value - actor.system.hp.max,
    "system.structure.value": 0,
  });
}
