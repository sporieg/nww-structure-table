import { StructureEntry } from "./type.js";
import { la } from "../globals.js";
import { LancerActor } from "foundryvtt-lancer/lancer-system.js";

const glancingBlow: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.glancing_blow.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.glancing_blow.description",
  async automation(actor: LancerActor) {
    if(!actor.is_npc()) return;
    const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
    await la().applyEffectsToTokens({
      tokens,
      effectNames: ["impaired"],
    });
  },
};

const systemFailure: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.system_failure.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.system_failure.description",
  automation(actor: LancerActor) {
    if(!actor.is_npc()) return;
    /**
     * The hit was sufficient to disrupt the NPC's systems, forcing them to pass a Hull
     * check or become Jammed until the end of their next turn. On a success, they
     * become Impaired instead. If the NPC was already Impaired, they automatically
     * fail this check.
     */
  },
};

const staggeringHit: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.staggering_hit.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.staggering_hit.description",
  automation(actor: LancerActor) {
    if(!actor.is_npc()) return;
    /**
     * The NPC chooses; either they become Stunned until the end of their next turn,
     * or they become Impaired and Slowed for the rest of the scene. If they choose
     * the second option, it can't be chosen again for the rest of the scene.
     */
  },
};

const targetDestroyed: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.target_destroyed.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.target_destroyed.description",
  automation(actor: LancerActor) {
    if(!actor.is_npc()) return;
    /**
     * Santity check for mulitple ones then kill the crab.
     */
  },
}

export const rebakeEntries: StructureEntry[] = [
  // 0 — Target Destroyed
  targetDestroyed,
  // 1 — Staggering Hit
  staggeringHit,
  // 2–4 — System Failure
  systemFailure,
  systemFailure,
  systemFailure,
  // 5–6 — Glancing Blow
  glancingBlow,
  glancingBlow,
];

export const rebakeEntriesByTitle = new Map<string, StructureEntry>(
  rebakeEntries.map(entry => [entry.title, entry])
);
