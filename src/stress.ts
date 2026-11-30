import { Step, Flow } from "foundryvtt-lancer/lancer-system.js";
import {
  guard,
  voidStep,
  rollFormula,
  countOnes,
} from "./extensions.js";
import { lookupOverheatEntry, runOverheatAutomation, State } from "./stress/index.js";
import { flows, flowSteps } from "./globals.js";
import { MODULE_ID } from "./const.js";
import { getSetting } from "./settings.js";

/**
 * The role will only ever perform the role, then lookup the appropriate overheat table entries.
 * Automation is handled later.
 * @param state
 */
async function rollOverheatTable(state: State): Promise<boolean> {
  if (!state.data) throw new TypeError(`Overheat roll flow data missing!`);
  const actor = state.actor;
  if (!actor.is_mech() && !actor.is_npc()) {
    ui.notifications.warn("Only npcs and mechs can roll overheat.");
    return false;
  }
  // Skip the role for 1 stress NPCs, they get exposed.
  // So far, this has always been true for onse stress NPC's and no table changes it.
  if (actor.is_npc() && actor.system.stress.max === 1) {
    // Always exposed for a one stress npc.
    state.data = {
      type: "overheat",
      ...lookupOverheatEntry(3, actor),
      remStress: 1,
      val: actor.system.stress.value,
      max: actor.system.stress.max,
      roll_str: "3",
      result: undefined,
    };
    return true;
  }
  let remStress = state.data?.reroll_data?.stress ?? actor.system.stress.value;
  const damage = actor.system.stress.max - remStress;
  let roll: Roll = await rollFormula(actor, damage).evaluate();
  if (roll.total === undefined) return false;
  const result = {
    roll: roll,
    tt: await roll.getTooltip(),
    total: (roll.total ?? 0).toString(),
  };
  let one_count = countOnes(roll);
  let rollLook = one_count > 1 ? 0 : roll.total;
  let { title, desc } = lookupOverheatEntry(rollLook, actor);
  state.data = {
    type: "overheat",
    title,
    desc,
    remStress,
    val: actor.system.stress.value,
    max: actor.system.stress.max,
    roll_str: roll.formula,
    result,
  };
  return true;
}

export async function applyStressEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  if(!getSetting("enable-automations")) return true;
  await runOverheatAutomation(state.data.title, actor, state);
  return true;
}

/**
 * 0	lancer-automations:onPreStress
 * 1	preOverheatRollChecks
 * 2	rollOverheatTable
 * 3	lancer-automations:onStress
 * 4	lancer-automations:onRoll:stressRoll
 * 5	noStressRemaining
 * 6	checkOverheatMultipleOnes
 * 7	overheatInsertEngCheckButton
 * 8	structureInsertCascadeRollButton
 * 9	baseApplyStressEffects
 * 10	printOverheatCard
 */
Hooks.once(
  "lancer.registerFlows",
  (flowSteps: Map<string, Step<any, any> | Flow<any>>, flows: Map<string, typeof Flow<any>>) => {
    // We can always replace the core roll steps.
    flowSteps.set("rollOverheatTable", rollOverheatTable);

    const stressFlow = flows.get("OverheatFlow");
    let applyKey = `${MODULE_ID}:applyStressEffects`;
    flowSteps.set(applyKey, applyStressEffects);
    stressFlow.insertStepBefore("printOverheatCard", applyKey);
  },
);
/**
 * LA steps are replaced after.
 */
Hooks.once("ready", async () => {
  voidStep("baseApplyStressEffects");
  voidStep("overheatInsertEngCheckButton");
  voidStep("checkOverheatMultipleOnes");
  if (getSetting("debug_logging")) {
    console.table(
      flows()
        .get("OverheatFlow")
        .steps.map((s) => {
          return [s, flowSteps().get(s)];
        }),
    );
  }
});
