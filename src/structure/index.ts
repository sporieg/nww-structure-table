import { pcEntriesByTitle, pcEntries } from "./nwwPc.js";
import { coreEntriesByTitle, coreStuctureTable } from "./core.js";
import { rebakeEntries, rebakeEntriesByTitle } from "./rebake.js";
import { Automation, StructureEntry, State } from "./type.js";
import { debug } from "../log.js";
import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { isRebakeUltra } from "../extensions.js";

type InternalStuctureEnty = { title: string; desc: string; automation?: Automation };

/**
 * Our titles and descriptions are set in stone from the role.
 * Do not mutate after this step, we rely on the title key for automations.
 * If automations are off :shrug:
 * @param result
 * @param actor
 */
export function lookupStructureCard(
  result: State["data"]["result"],
  actor: LancerActor,
): Pick<InternalStuctureEnty, "title" | "desc"> {
  const structRoll = parseInt(result.total);
  // Ultra's should use core table.
  let { title, desc } = (() => {
    if (isRebakeUltra(actor)) {
      return coreStuctureTable[structRoll];
    }
    if (actor.is_npc()) {
      return rebakeEntries[structRoll];
    }
    if (actor.is_mech()) {
      return pcEntries[structRoll];
    }
    return { title: "Missing data", desc: "Missing data!" };
  })();
  if (Array.isArray(desc)) {
    desc = desc[actor.system.structure.value];
  }
  return { title, desc };
}

const entries = new Map<string, StructureEntry>([
  ...coreEntriesByTitle,
  ...rebakeEntriesByTitle,
  ...pcEntriesByTitle,
]);

export const runStructureAutomation = (
  title: string,
  actor: LancerActor,
  state: State,
): Promise<void> | void => {
  const automation = entries.get(title)?.automation;
  if (!automation) {
    debug(`Structure automation missing for title: ${title}`);
    return;
  }
  return automation(actor, state);
};

export * from "./type.js";
