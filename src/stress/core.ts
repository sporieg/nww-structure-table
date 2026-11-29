import { OverheatEntry, OverheatTable } from "./types.js";

const irreversable: OverheatEntry = {
  title: "lancer.tables.overheat.title.irreversible",
  desc: "lancer.tables.overheat.description.irreversible",
}

const meltdown: OverheatEntry = {
  title: "lancer.tables.overheat.title.meltdown",
  desc: [
    "lancer.tables.overheat.description.meltdown.1",
    "lancer.tables.overheat.description.meltdown.2",
    "lancer.tables.overheat.description.meltdown.3plus",
  ]
}

const destabilze: OverheatEntry = {
  title: "lancer.tables.overheat.title.destabilized",
  desc: "lancer.tables.overheat.description.destabilized",
}

const shunt: OverheatEntry = {
  title: "lancer.tables.overheat.title.shunt",
  desc: "lancer.tables.overheat.description.shunt",
}

export const coreOverheatTable: OverheatTable = [
  irreversable,
  meltdown,
  destabilze,
  destabilze,
  destabilze,
  shunt,
  shunt
]

export const coreEntriesByTitle = new Map<string, OverheatEntry>(coreOverheatTable.map(e => [e.title, e]))
