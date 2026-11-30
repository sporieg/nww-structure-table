import {
  Flow,
  Step,
} from "foundryvtt-lancer/lancer-system.js";
import {
  guard,
  countOnes,
  voidStep,
  rollFormula,
} from "./extensions.js";
import { flows, flowSteps } from "./globals.js";
import { runStructureAutomation, State, lookupStructureCard } from "./structure/index.js";
import { MODULE_ID } from "./const.js";
import "./settings.js";
import { getSetting } from "./settings.js";

/**
 * Only perform the role, then lookup the appropriate structure table entries.
 * Automation is handled later.
 * @param state
 */
export async function rollStructureTable(state: State) {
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
  let roll: Roll = await rollFormula(actor, damage).evaluate();
  if (roll.total === undefined) return false;
  const result = {
    roll: roll,
    tt: await roll.getTooltip(),
    total: (roll.total ?? 0).toString(),
  };
  let one_count = countOnes(roll);
  let rollLook = one_count > 1 ? 0 : roll.total;
  let { title, desc } = lookupStructureCard(rollLook, actor);
  state.data = {
    type: "structure",
    title,
    desc,
    remStruct,
    val: actor.system.structure.value,
    max: actor.system.structure.max,
    roll_str: roll.formula,
    result,
  };
  return true;
}

export async function applyStructureEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  if(!getSetting("enable-automations")) return true;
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
    /**
     * We have to replace the roll with a nearly identical one, to prevent the structure from being updated.
     * After that, reword the card normally.
     */
    flowSteps.set("rollStructureTable", rollStructureTable);
    const structureFlow = flows.get("StructureFlow");
    let applyKey = `${MODULE_ID}:applyStructureEffects`;
    flowSteps.set(applyKey, applyStructureEffects);
    structureFlow.insertStepAfter("printStructureCard", applyKey);
  },
);

/**
 * LA steps are replaced after register flows, so I guess we do this now.
 * Good thing we alphanumerically sort later.
 */
Hooks.once("ready", async () => {
  // Remove because it will bypass and check for snake-eyes in the default rules.
  voidStep("checkStructureMultipleOnes");
  // From LA, will do its own thing to automate CORE/Marias and ignore us.
  voidStep("baseApplyStructureEffects");
  // The secondary flow is handled inline.  Though, right now we don't make the right button to do this flow.
  voidStep("structureInsertSecondaryRollButton");
  // Hull check buttons are also handled in the automation step.
  voidStep("structureInsertHullCheckButton");
  if(getSetting("debug_logging")){
    console.table(
      flows()
        .get("StructureFlow")
        .steps.map((s) => {
        return [s, flowSteps().get(s)];
      }),
    );
  }
});
