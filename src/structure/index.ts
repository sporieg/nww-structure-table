import { pcEntriesByTitle, pcEntries } from "./nwwPc.js";
import { coreEntriesByTitle, coreStuctureTable } from "./core.js";
import { rebakeEntries, rebakeEntriesByTitle } from "./rebake.js";
import { Automation, StructureEntry, State } from "./type.js";
import { debug } from "../log.js";
import { LancerActor } from "foundryvtt-lancer/lancer-system.js";

type InternalStuctureEnty = { title: string; desc: string|[string,string,string], automation?: Automation };

// Non Ultra rebake npcs use a different table.
function isRebakeUltra(actor: LancerActor) {
  if (!actor.is_npc()) {
    debug("Target is not an NPC - using vanilla rules");
    return false;
  }
  // RAW Kai says ultra use core rules, however trains and such could have > 3 structure/stress so check that too for a core fallback.
  // They are psuedo-ultras.  I suppose I could check for the utlra's reinforced trait too.
  if (
    actor.items.find((x) => x.type === "npc_template" && x.name.toLowerCase().includes("ultra")) ||
    actor.system.structure.max >= 4 ||
    actor.system.stress.max >= 4
  ) {
    debug("NPC is an Ultra or Ultra-Ish - using vanilla rules");
    return false;
  }
  return true;
}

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
  if (isRebakeUltra(actor)) {
    return coreStuctureTable[structRoll];
  }
  if(actor.is_npc()) {
    return rebakeEntries[structRoll];
  }
  if(actor.is_mech()) {
    return pcEntries[structRoll];
  }
  return { title: "Missing data", desc: "Missing data!" };
}

const entries = new Map<string, StructureEntry>([
  ...coreEntriesByTitle,
  ...rebakeEntriesByTitle,
  ...pcEntriesByTitle,
]);

export const runStructureAutomation = (title: string, actor: LancerActor, state: State): Promise<void> | void => {
  const automation = entries.get(title)?.automation;
  if (!automation) {
    debug(`Structure automation missing for title: ${title}`);
    return;
  }
  return automation(actor, state);
};



export * from "./type.js";
