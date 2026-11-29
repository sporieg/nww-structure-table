import { LancerActor,  FlowState, LancerFlowState } from "foundryvtt-lancer/lancer-system.js";
import { LocalizeKeys } from "../extensions";

export type State = FlowState<LancerFlowState.PrimaryStructureRollData>;
export type Automation = (actor: LancerActor, state: State) => Promise<void>|void;
export type Description = LocalizeKeys|[LocalizeKeys,LocalizeKeys,LocalizeKeys]
export type StructureEntry = { title: LocalizeKeys; desc: Description, automation?: Automation };
export type StructureTable = [
  StructureEntry,
  StructureEntry,
  StructureEntry,
  StructureEntry,
  StructureEntry,
  StructureEntry,
  StructureEntry
]
