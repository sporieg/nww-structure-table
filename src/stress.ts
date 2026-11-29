import { Step, Flow } from "foundryvtt-lancer/lancer-system.js";
import {
  runHaseCheck,
  pushEmbedButton,
  guard,
  voidState,
  rollFormula, countOnes
} from "./extensions.js";
import { lookupOverheatEntry, runOverheatAutomation, State } from "./stress/index.js";
import { flows, flowSteps } from "./globals.js";
import { MODULE_ID } from "./const.js";

async function rollOverheatTable(state: State): Promise<boolean> {
  if (!state.data) throw new TypeError(`Overheat roll flow data missing!`);
  const actor = state.actor;
  if (!actor.is_mech() && !actor.is_npc()) {
    ui.notifications.warn("Only npcs and mechs can roll overheat.");
    return false;
  }
  // Skip this step for 1-stress NPCs.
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

export async function replaceEngineeringCheckButton(state: State) {
  let [actor, data, roll] = guard(state);
  if (!actor || !data || !roll) return true;

  const structure = state.data.remStress;
  const difficulty = 4 - structure;

  let one_count = countOnes(roll);

  if (one_count > 1) {
    pushEmbedButton(state, {
      label: `ENGINEERING with ${difficulty} Difficulty`,
      actorUuid: actor.uuid,
    });
    await runHaseCheck(
      actor,
      "eng",
      difficulty,
      async function (actor, outcome: Record<string, any>) {
        const title = state.data.title;
        if (outcome.passed) {
          return { title, description: "No Meltdown" };
        }
        return { title, description: "MeltdownTime time." };
      },
    );
  }
  return true;
}

export async function applyStressEffects(state: State) {
  let [actor, _data, roll] = guard(state);
  if (!actor || !roll) return true;
  await runOverheatAutomation(state.data.title, actor, state);
  return true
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
    const stressFlow = flows.get("OverheatFlow");
    flowSteps.set("rollOverheatTable", rollOverheatTable);
    let applyKey = `${MODULE_ID}:applyStressEffects`;
    flowSteps.set(applyKey, applyStressEffects);
    stressFlow.insertStepBefore("printOverheatCard", applyKey);
  }
);
/**
 * LA steps are replaced after.
 */
Hooks.once("ready", async () => {

  flowSteps().set("baseApplyStressEffects", voidState);
  flowSteps().set("overheatInsertEngCheckButton", voidState);
  flowSteps().set("checkOverheatMultipleOnes", voidState)
  console.table(
    flows()
      .get("OverheatFlow")
      .steps.map((s) => {
      return [s, flowSteps().get(s)];
    }),
  );
});
