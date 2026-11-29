import {
  Flow,
  FlowState,
  LancerFlowState,
  Step,
  LancerActor,
} from "foundryvtt-lancer/lancer-system.js";
import {
  guard,
  pushEmbedButton,
  _runHaseCheck,
  countOnes,
  voidState,
  rollFormula,
  LocalizeKeys,
  isLegendaryNpc,
} from "./extensions.js";
import { flows, flowSteps } from "./globals.js";
import { pcEntries, pcEntriesByTitle } from "./structure/nwwPc.js";
import { debug } from "./log.js";
import { rebakeEntries } from "./structure/rebake.js";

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
  const { title, desc } = lookupStructureCard(result, actor);
  state.data = {
    type: "structure",
    title,
    desc,
    remStruct: remStruct,
    val: actor.system.structure.value,
    max: actor.system.structure.max,
    roll_str: roll.formula,
    result,
  };
};
export type Automation = (actor: LancerActor) => Promise<void>|void;
export type StructureEntry = { title: LocalizeKeys; desc: LocalizeKeys, automation?: Automation };

export const runStructureAutomation = (entries: Map<string, StructureEntry>) =>  (title: string, actor: LancerActor): Promise<void> | void => {
  const automation = entries.get(title)?.automation;
  if (!automation) {
    debug(`Structure automation missing for title: ${title}`);
    return;
  }
  return automation(actor);
};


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
  actor: LancerActor,
): Pick<State["data"], "title" | "desc"> {
  const structRoll = parseInt(result.total);
  if (isLegendaryNpc(actor)) {
    return {
      title: structTableTitles[structRoll],
      desc: structTableDescriptions(structRoll, actor.system.structure.value),
    };
  }
  if(actor.is_mech()) {
    return pcEntries[structRoll];
  }
  if(actor.is_npc()) {
    return rebakeEntries[structRoll];
  }
  return { title: "Missing data", desc: "Missing data!" };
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

const nwwLookup = runStructureAutomation(pcEntriesByTitle);

export async function baseApplyStructureEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  let one_count = countOnes(roll);
  if (one_count > 1) {
    return true;
  }
  if (actor.is_mech()) nwwLookup(state.data.title, actor);
  if (actor.is_npc()) return true;
  return true;
}

/**
 * [
 *   "lancer-automations:onPreStructure",
 *   "npcOneStructStep",
 *   "preStructureRollChecks",
 *   "rollStructureTable", <HERE>
 *   "lancer-automations:onStructure",
 *   "lancer-automations:onRoll:structureRoll",
 *   "noStructureRemaining",
 *   "checkStructureMultipleOnes",
 *   "structureInsertDismembermentButton",
 *   "structureInsertHullCheckButton", <HERE>
 *   "structureInsertSecondaryRollButton",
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
    flows()
      .get("StructureFlow")
      .steps.map((s) => {
        return [s, flowSteps().get(s)];
      }),
  );
  flowSteps().set("baseApplyStructureEffects", baseApplyStructureEffects);
  flowSteps().set("structureInsertHullCheckButton", voidState);
});
