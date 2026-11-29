import { OverheatEntry, Automation } from "./types.js";
import { coreEntriesByTitle, coreOverheatTable } from "./core.js";
import { rebakeEntriesByTitle, rebakeTable } from "./rebake.js";
import { nwwOverheatTable, nwwEntriesByTitle } from "./nwwPc.js";
import { FlowState, LancerActor, LancerFlowState } from "foundryvtt-lancer/lancer-system.js";
import { debug } from "../log.js";
import { isRebakeUltra } from "../extensions.js";

type InternalOverheatEnty = {
  title: string;
  desc: string;
  automation?: Automation;
};

const entries = new Map<string, OverheatEntry>([
  ...coreEntriesByTitle,
  ...rebakeEntriesByTitle,
  ...nwwEntriesByTitle,
]);

export type State = FlowState<LancerFlowState.OverheatRollData>;

export const runOverheatAutomation = (
  title: string,
  actor: LancerActor,
  state: State,
): Promise<void> | void => {
  const automation = entries.get(title)?.automation;
  if (!automation) {
    debug(`Overheat automation missing for title: ${title}`);
    return;
  }
  return automation(actor, state);
};

export function lookupOverheatEntry(
  result: Pick<State["data"]["result"], "total">,
  actor: LancerActor,
): Pick<InternalOverheatEnty, "title" | "desc"> {
  const overheatRoll = parseInt(result.total);
  let { title, desc } = (() => {
    if (isRebakeUltra(actor)) {
      return coreOverheatTable[overheatRoll];
    }
    if (actor.is_mech()) {
      return nwwOverheatTable[overheatRoll];
    }
    if (actor.is_npc() && actor.system.stress.max === 1) {
      return rebakeTable[1];
    }
    if (actor.is_npc()) {
      return rebakeTable[overheatRoll];
    }
    return { title: "Missing data", desc: "Missing data!" };
  })();
  if (Array.isArray(desc)) {
    desc = desc[actor.system.stress.value];
  }
  return { title, desc };
}
