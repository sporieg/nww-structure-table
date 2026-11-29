import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { OverheatEntry, OverheatTable } from "./types.js";

const shunt: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.emergency_shunt.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.emergency_shunt.description",
  automation(_actor: LancerActor) {
    /*
     * The NPC overheats but emergency safeties kick in, and they become is
     * @Compendium[world.status-items.Impaired] until the end of their next turn.
     */
  },
};

const instable: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.instability.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.instability.description",
  automation(_actor: LancerActor) {
    /*
     * The NPC becomes @Compendium[world.status-items.Exposed] as their reactor becomes unstable,
     * causing emergency vents to visibly open and weakening their armor.
     */
  },
};

const meltdown: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.meltdown.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.meltdown.description",
  automation(_actor: LancerActor) {
    /*
     * The NPC suffers a <b>reactor meltdown</b> at the end of their next turn.
     */
  },
}

export const rebakeTable: OverheatTable = [
  meltdown,
  instable,
  instable,
  instable,
  instable,
  shunt,
  shunt
]

export const rebakeEntriesByTitle = new Map<string, OverheatEntry>(rebakeTable.map(e => [e.title, e]))
