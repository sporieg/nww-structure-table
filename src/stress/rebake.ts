import { OverheatEntry, OverheatTable } from "./types.js";

const shunt: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.emergency_shunt.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.emergency_shunt.description",
};

const instable: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.instability.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.instability.description",
};

const meltdown: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.stress.meltdown.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.stress.meltdown.description",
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
