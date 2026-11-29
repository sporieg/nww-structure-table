import {
  Flow,
  Step,
} from "foundryvtt-lancer/lancer-system.js";
import {
  guard,
  countOnes,
  voidState,
  rollFormula,
} from "./extensions.js";
import { flows, flowSteps } from "./globals.js";
import { runStructureAutomation, State, lookupStructureCard } from "./structure/index.js";
import { MODULE_ID } from "./const.js";

export const rollStructureTable = async (state: State) => {
  if (!state.data) throw new TypeError(`Structure roll flow data missing!`);
  const actor = state.actor;
  if (!actor.is_mech() && !actor.is_npc()) {
    ui.notifications.warn("Only npcs and mechs can roll structure.");
    return false;
  }
  let remStruct = state.data?.reroll_data?.structure ?? actor.system.structure.value;
  if (remStruct >= actor.system.structure.max) {
    // Would you look at that, I can fix this, hmm.  Maybe add a confirm to continue rolling.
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
  let { title, desc } = lookupStructureCard(result, actor);
  if(Array.isArray(desc)) {
    desc = desc[actor.system.structure.value];
  }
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


export async function baseApplyStructureEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  let one_count = countOnes(roll);
  if (one_count > 1) {
    return true;
  }
  await runStructureAutomation(state.data.title, actor, state)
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

Hooks.once(
  "lancer.registerFlows",
  (flowSteps: Map<string, Step<any, any> | Flow<any>>, flows: Map<string, typeof Flow<any>>) => {
    const structureFlow = flows.get("StructureFlow");
    /**
     * We have to replace the roll with a nearly identical one, to prevent the structure from being updated.
     * After that, reword the card normally.
     */
    flowSteps.set("rollStructureTable", rollStructureTable);
    flowSteps.set(`${MODULE_ID}:applyStructureEffects`, baseApplyStructureEffects);
    structureFlow.insertStepBefore("printStructureCard", `${MODULE_ID}:applyStructureEffects`);
  },
);

/**
 * LA steps are replaced after register flows, so I guess we do this now.
 * Good thing we alphanumerically sort later.
 */
Hooks.once("ready", async () => {
  console.table(
    flows()
      .get("StructureFlow")
      .steps.map((s) => {
        return [s, flowSteps().get(s)];
      }),
  );
  // Null out.
  flowSteps().set("checkStructureMultipleOnes", voidState);
  flowSteps().set("baseApplyStructureEffects", voidState);
  flowSteps().set("structureInsertSecondaryRollButton", voidState);
  flowSteps().set("structureInsertHullCheckButton", voidState);
});
