import { OverheatEntry, Automation } from "./types.js";
import { coreEntriesByTitle, coreOverheatTable } from "./core.js";
import { rebakeEntriesByTitle, rebakeTable } from "./rebake.js";
import { nwwOverheatTable, nwwEntriesByTitle } from "./nwwPc.js";
import { FlowState, LancerActor, LancerFlowState } from "foundryvtt-lancer/lancer-system.js";
import { debug } from "../log.js";
import { isRebakeUltra } from "../extensions.js";
import { getSetting } from "../settings.js";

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
  if(!getSetting("enable-automations")) return;
  const automation = entries.get(title)?.automation;
  if (!automation) {
    debug(`Overheat automation missing for title: ${title}`);
    return;
  }
  return automation(actor, state);
};

export function lookupOverheatEntry(
  overheatRoll: number,
  actor: LancerActor,
): Pick<InternalOverheatEnty, "title" | "desc"> {
  let { title, desc } = (() => {
    if (actor.is_mech() && getSetting("enable-nww")) {
      return nwwOverheatTable[overheatRoll];
    }
    if (getSetting("enable-rebake") && actor.is_npc() && !isRebakeUltra(actor)) {
      if (actor.system.stress.max === 1) {
        return rebakeTable[1];
      }
      return rebakeTable[overheatRoll];
    }
    return coreOverheatTable[overheatRoll] ?? { title: "Missing data", desc: "Missing data!" };
  })();
  if (Array.isArray(desc)) {
    desc = desc[actor.system.stress.value];
  }
  return { title, desc };
}
