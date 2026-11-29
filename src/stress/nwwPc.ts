import { OverheatEntry, OverheatTable } from "./types.js";

const criticalFail: OverheatEntry ={
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.criticalFail.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.criticalFail.description",
}

const meltdown: OverheatEntry ={
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.meltdown.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.meltdown.description",
}

const powerFail: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.powerFail.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.powerFail.description",
}

const emergencyShunt: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.emergencyShunt.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.emergencyShunt.description"
}

export const nwwOverheatTable: OverheatTable = [
  criticalFail,
  meltdown,
  meltdown,
  powerFail,
  powerFail,
  emergencyShunt,
  emergencyShunt
]

export const nwwEntriesByTitle = new Map<string, OverheatEntry>(nwwOverheatTable.map(e => [e.title, e]))
