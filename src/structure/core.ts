import { StructureEntry, StructureTable } from "./type.js";
import { shindeKudasai } from "./common.js";

const crushingHit: StructureEntry = {
  title: "lancer.tables.structure.title.crushing",
  desc: "lancer.tables.structure.description.crushing",
  automation: shindeKudasai
}

const directHist: StructureEntry = {
  title: "lancer.tables.structure.title.direct",
  desc: [
    "lancer.tables.structure.description.direct.1",
    "lancer.tables.structure.description.direct.2",
    "lancer.tables.structure.description.direct.3plus",
  ],
}

const systemTrauma: StructureEntry = {
  title: "lancer.tables.structure.title.trauma",
  desc: "lancer.tables.structure.description.trauma",
}

const glancingBlow: StructureEntry = {
  title: "lancer.tables.structure.title.glancing",
  desc: "lancer.tables.structure.description.glancing",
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
