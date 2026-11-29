import { Flow, FlowState, LancerFlowState, Step, LancerActor } from "foundryvtt-lancer/lancer-system.js";
import {
  guard,
  pushEmbedButton,
  _runHaseCheck,
  countOnes,
  voidState,
  rollFormula,
  la,
  isValidTarget,
  LocalizeKeys, isLegendaryNpc, localize,
} from "./extensions.js";
import { flows, flowSteps } from "./globals.js";

type State = FlowState<LancerFlowState.PrimaryStructureRollData>;

/**
 * We must replace the oringal roll because the original immediately destroyes on snake eyes.
 */
export const rollStructureTable = async (state: State) => {
  if (!state.data) throw new TypeError(`Structure roll flow data missing!`);
  const actor = state.actor;
  if (!actor.is_mech() && !actor.is_npc()) {
    ui.notifications.warn("Only npcs and mechs can roll structure.");
    return false;
  }
  let remStruct = state.data?.reroll_data?.structure ?? actor.system.structure.value;
  if (remStruct >= actor.system.structure.max) {
    ui.notifications.info("The mech is at full Structure, no structure check to roll.");
    return false;
  }

  let damage = actor.system.structure.max - remStruct;
  let roll: Roll = await rollFormula(actor, damage, "3").evaluate();
  if (roll.total === undefined) return false;
  const result = {
    roll: roll,
    tt: await roll.getTooltip(),
    total: (roll.total ?? 0).toString(),
  };
  const {title, desc} = lookupStructureCard(result, actor);
  state.data = {
    type: "structure",
    title: localize(title),
    desc: localize(desc),
    remStruct: remStruct,
    val: actor.system.structure.value,
    max: actor.system.structure.max,
    roll_str: roll.formula,
    result,
  };
};


type StructureEntry = { title: LocalizeKeys; desc: LocalizeKeys };

const pcEntries: StructureEntry[] = [
  // 0 — Crushing Hit (also Direct Hit)
  {
    title: "nww-mech.structure.crushingHit.description",
    desc: "nww-mech.structure.crushingHit.description",
  },
  // 1–2 — Direct Hit
  {
    title: "nww-mech.structure.directHit.title",
    desc: "nww-mech.structure.directHit.description",
  },
  {
    title: "nww-mech.structure.directHit.title",
    desc: "nww-mech.structure.directHit.description",
  },
  // 3–4 — System Trauma
  {
    title: "nww-mech.structure.systemTrauma.title",
    desc: "nww-mech.structure.systemTrauma.description",
  },
  {
    title: "nww-mech.structure.systemTrauma.title",
    desc: "nww-mech.structure.systemTrauma.description",
  },
  // 5–6 — Glancing Blow
  {
    title: "nww-mech.structure.glancingBlow.title",
    desc: "nww-mech.structure.glancingBlow.description",
  },
  {
    title: "nww-mech.structure.glancingBlow.title",
    desc: "nww-mech.structure.glancingBlow.description",
  },
];

const npcEntries: StructureEntry[] = [
  // 0 — Target Destroyed
  {
    title: "rebake-npc.structure.target_destroyed.title",
    desc: "rebake-npc.structure.target_destroyed.description",
  },
  // 1 — Staggering Hit
  {
    title: "rebake-npc.structure.staggering_hit.title",
    desc: "rebake-npc.structure.staggering_hit.description",
  },
  // 2–4 — System Failure
  {
    title: "rebake-npc.structure.system_failure.title",
    desc: "rebake-npc.structure.system_failure.description",
  },
  {
    title: "rebake-npc.structure.system_failure.title",
    desc: "rebake-npc.structure.system_failure.description",
  },
  {
    title: "rebake-npc.structure.system_failure.title",
    desc: "rebake-npc.structure.system_failure.description",
  },
  // 5–6 — Glancing Blow
  {
    title: "rebake-npc.structure.glancing_blow.title",
    desc: "rebake-npc.structure.glancing_blow.description",
  },
  {
    title: "rebake-npc.structure.glancing_blow.title",
    desc: "rebake-npc.structure.glancing_blow.description",
  },
];


// From core lancer
// Table of structure table titles
const structTableTitles = [
  "lancer.tables.structure.title.crushing",
  "lancer.tables.structure.title.direct",
  "lancer.tables.structure.title.trauma",
  "lancer.tables.structure.title.trauma",
  "lancer.tables.structure.title.trauma",
  "lancer.tables.structure.title.glancing",
  "lancer.tables.structure.title.glancing",
];
// Table of structure table descriptions
function structTableDescriptions(roll: number, remStruct: number): string {
  switch (roll) {
    // Used for multiple ones
    case 0:
      return "lancer.tables.structure.description.crushing";
    case 1:
      switch (remStruct) {
        case 2:
          return "lancer.tables.structure.description.direct.2";
        case 1:
        case 0:
          return "lancer.tables.structure.description.direct.1";
        default:
          return "lancer.tables.structure.description.direct.3plus";
      }
    case 2:
    case 3:
    case 4:
      return "lancer.tables.structure.description.trauma";
    case 5:
    case 6:
      return "lancer.tables.structure.description.glancing";
  }
  return "";
}

export function lookupStructureCard(
  result: State["data"]["result"],
  actor: LancerActor
): Pick<State["data"], "title" | "desc"> {
  const structRoll = parseInt(result.total);
  if(isLegendaryNpc(actor)) {
    return {
      title: structTableTitles[structRoll],
      desc: structTableDescriptions(structRoll, actor.system.structure.value)
    }
  }
  const entries = actor.is_mech() ? pcEntries :
      actor.is_npc() ? npcEntries :
        [];
  return entries[structRoll] ?? { title: "Missing data", desc: "Missing data!" }
}

export async function structCheckMultipleOnes(state: State) {
  let [actor, data, roll] = guard(state);
  if (!actor || !data || !roll) return true;
  // Crushing hits
  const structure = state.data.remStruct;
  const difficulty = 4 - structure;
  let one_count = countOnes(roll);
  if (one_count > 1) {
    pushEmbedButton(state, {
      label: `Hull Check. ${difficulty} difficulty`,
      actorUuid: actor.uuid,
    });
    _runHaseCheck(actor, "hull", difficulty, async function (actor, outcome: Record<string, any>) {
      const title = state.data.title;
      if (outcome.passed) {
        return { title, description: "Not Destroyed" };
      }
      await actor.update({
        "system.structure.value": 0,
        "system.hp.value": actor.system.hp.value - actor.system.hp.max,
      });
      return true; //{ title, description: game.i18n?.localize('LA.altStruct.result.hullFailedDestroyed') };
    });
  }
  return true;
}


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
  systemData?: Item;            // present when type === "system"
  img: string;
  labelHtml: string;
  sublabel: string;
  selectable: boolean;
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

/** Check if an item is indestructible */
function isIndestructible(item: Item): boolean {
  return !!(item.system?.all_tags ?? item.system?.tags)?.some(
    (tag: any) => tag.lid === "tg_indestructible",
  );
}

/**
 * Gather all weapon mounts for destruction.
 * For PCs: real mounts from loadout.weapon_mounts.
 * For NPCs: each weapon item is wrapped in a synthetic mount (matching lancer-automations pattern).
 */
function getValidWeaponMounts(
  actor: LancerActor,
  includeDestroyed = false,
): WeaponMountEntry[] {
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

/**
 * Show a dialog listing weapon mounts and systems for the actor to choose one to destroy.
 * For PCs, weapon mounts are presented as mount slots (destroying the mount destroys all weapons in it).
 * For NPCs, each weapon is wrapped in a synthetic mount so the same mount-centric model applies.
 * @returns The chosen mount or system, or null if cancelled.
 */
export async function showSystemTraumaDialog(
  actor: LancerActor,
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
      mountEntry.weapons.length > 0 &&
      mountEntry.weapons.every((w) => isIndestructible(w));
    const hasValidWeapon = mountEntry.weapons.some((w) =>
      isValidDestructionChoice(w),
    );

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
    let selectedId = allChoices.find((c) => c.selectable)?.id ?? allChoices[0]?.id;

    const content = `
      <div style="padding:10px;">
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
        $html.find(".trauma-choice-item:not(.unselectable)").on("click", function () {
          $html
            .find(".trauma-choice-item")
            .css({ border: "1px solid #444", background: "rgba(255,255,255,0.03)" })
            .find(".fa-check").css("visibility", "hidden");
          $(this)
            .css({ border: "1px solid #ff6400", background: "rgba(255,100,0,0.05)" })
            .find(".fa-check").css("visibility", "visible");
          selectedId = $(this).data("item-id");
        });
      },
    }).render(true);
  });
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

function nwwPcStructureEffect(result: number, tokens: any[], actor: LancerActor) {
  if (result <= 2) {
    // Choice of stunned or Suffer Brace Downsides.
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Stunned",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: ["Stunned"],
            });
          },
        },
        {
          text: "Brace Side Effects",
          callback() {
            // Defer for now: handle brace downsides later
          },
        },
      ],
    });
  } else if (result <= 4) {
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Jammed",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: ["jammed"],
            });
          },
        },
        {
          text: "System Trauma",
          async callback() {
            const choice = await showSystemTraumaDialog(actor);
            if (!choice) return;
            const destroyed = await destroyItem(choice);
            if (destroyed.length > 0) {
              ui.notifications!.info(`Destroyed: ${destroyed.join(", ")}`);
            } else {
              ui.notifications!.info("All weapons in this mount are indestructible.");
            }
          },
        },
      ],
    });
    //Choose Jammed or Trauma: Destroy a weapon or system of your choice.
  } else {
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Slowed",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: ["slowed"],
            });
          },
        },
        {
          text: "Impaired",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: ["impaired"],
            });
          },
        },
      ],
    });
  }
}

export async function baseApplyStructureEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  let one_count = countOnes(roll);
  if (one_count > 1) {
    return true;
  }
  const result = state.data.result?.roll.total;
  const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
  if(actor.is_mech()) nwwPcStructureEffect(result, tokens, actor);
  if(actor.is_npc()) return true;
  return true;
}

/**
 * [
 *   "lancer-automations:onPreStructure",
 *   "npcOneStructStep",
 *   "preStructureRollChecks",
 *   "rollStructureTable", <HERE>
 *   "nww-lancer-alt-structure:rewordStructureCard",
 *   "lancer-automations:onStructure",
 *   "lancer-automations:onRoll:structureRoll",
 *   "noStructureRemaining",
 *   "checkStructureMultipleOnes",
 *   "nww-lancer-alt-structure:checkStructureMultipleOnes",
 *   "structureInsertDismembermentButton",
 *   "structureInsertHullCheckButton", <HERE>
 *   "structureInsertSecondaryRollButton",
 *   "nww-lancer-alt-structure:removeSystemTraumaButton",
 *   "structureInsertCascadeRollButton",
 *   "baseApplyStructureEffects",
 *   "printStructureCard"
 * ]
 */

/**
 * Replace: baseApplyStructureEffects
 */

Hooks.once(
  "lancer.registerFlows",
  (flowSteps: Map<string, Step<any, any> | Flow<any>>, _flows: Map<string, typeof Flow<any>>) => {
    /**
     * We have to replace the roll with a nearly identical one, to prevent the structure from being updated.
     * After that, reword the card normally.
     */
    flowSteps.set("rollStructureTable", rollStructureTable);
    //flowSteps.set(`${MODULE_ID}:checkStructureMultipleOnes`, structCheckMultipleOnes);
    flowSteps.set("structureInsertHullCheckButton", voidState);
    flowSteps.set("structureInsertSecondaryRollButton", voidState);
    flowSteps.set("checkStructureMultipleOnes", structCheckMultipleOnes);
  },
);

/**
 * LA steps are replaced after.
 */
Hooks.once("ready", async () => {
  console.table(
    flows().get("StructureFlow").steps.map((s) => {
      return [s, flowSteps().get(s)];
    }),
  );
  flowSteps().set("baseApplyStructureEffects", baseApplyStructureEffects);
  flowSteps().set("structureInsertHullCheckButton", voidState);
});
