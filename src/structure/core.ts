import { StructureEntry, StructureTable } from "./type.js";
import { applyEffect, runHaseCheck } from "../extensions.js";
import { effects } from "../const.js";
import { destroyItem, shindeKudasai, showSystemTraumaDialog } from "./common.js";

const crushingHit: StructureEntry = {
  title: "lancer.tables.structure.title.crushing",
  desc: "lancer.tables.structure.description.crushing",
  automation(actor) {
    /*
     * Ouch. Your mech is damaged beyond repair – it is destroyed. You may still exit it as normal.
     */
    return shindeKudasai(actor);
  },
}

const directHist: StructureEntry = {
  title: "lancer.tables.structure.title.direct",
  desc: [
    "lancer.tables.structure.description.direct.1",
    "lancer.tables.structure.description.direct.2",
    "lancer.tables.structure.description.direct.3plus",
  ],
  async automation(actor) {
    /*
     * The result depends on your mech's remaining STRUCTURE. 3+ STRUCTURE: Your mech is STUNNED
     * until the end of your next turn. 2 STRUCTURE: Roll a HULL check. On a success, your mech is
     * STUNNED until the end of your next turn. On a failure, your mech is destroyed. 1 STRUCTURE:
     * Your mech is destroyed.
     */
    const remainingStructure = actor.system.structure.value;
    if (remainingStructure >= 3) {
      await applyEffect(actor, effects.stunned);
    } else if (remainingStructure === 2) {
      await runHaseCheck(actor, "hull", 0, async (checkedActor, outcome) => {
        const passed = outcome.passed;
        if (passed) {
          await applyEffect(checkedActor, effects.stunned);
        } else {
          await shindeKudasai(checkedActor);
        }
        return {
          title: "lancer.tables.structure.title.direct",
          description: passed
            ? "You passed, congrats.  Happy for you."
            : "Time to say bye, BOOM!",
        };
      });
    } else {
      await shindeKudasai(actor);
    }
  },
}

const systemTrauma: StructureEntry = {
  title: "lancer.tables.structure.title.trauma",
  desc: "lancer.tables.structure.description.trauma",
  async automation(actor) {
    /*
     * Roll 1d6. On a 1–3, your choice of weapon mount is destroyed; on a 4–6, a system of your
     * choice is destroyed. Limited systems and weapons that are out of charges are not valid
     * choices. If there are no valid choices remaining, it becomes the other result. If there are
     * no valid systems or weapons remaining, this result becomes a Direct Hit instead.
     */
    const choice = await showSystemTraumaDialog(actor);
    if (!choice) return;
    const destroyed = await destroyItem(choice);
    if (destroyed.length > 0) {
      ui.notifications!.info(`Destroyed: ${destroyed.join(", ")}`);
    }
  },
}

const glancingBlow: StructureEntry = {
  title: "lancer.tables.structure.title.glancing",
  desc: "lancer.tables.structure.description.glancing",
  automation(actor) {
    /*
     * Close one. Your mech is IMPAIRED until the end of your next turn.
     */
    return applyEffect(actor, effects.impaired);
  },
}

export const coreStuctureTable: StructureTable = [
  crushingHit,
  directHist,
  systemTrauma,
  systemTrauma,
  systemTrauma,
  glancingBlow,
  glancingBlow
]

export const coreEntriesByTitle = new Map<string, StructureEntry>(coreStuctureTable.map(e => [e.title, e]))
