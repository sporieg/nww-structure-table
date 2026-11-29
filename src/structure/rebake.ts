import { StructureEntry } from "./type.js";
import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { applyEffect, runHaseCheck } from "../extensions.js";
import { effects, MODULE_ID } from "../const.js";
import { la } from "../globals.js";
import { shindeKudasai } from "./common.js";

/*
const untilNextTurn = { label: "end", turns: 1, rounds: 0 };
*/
const untilEndOfScene = { label: "encounter" };

const glancingBlow: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.glancing_blow.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.glancing_blow.description",
  async automation(actor: LancerActor) {
    /**
     * The damage is notable but the effects are minor, and the NPC is
     * @Compendium[world.status-items.Impaired] until the end of their next turn.
     */
    if(!actor.is_npc()) return;
    await applyEffect(actor, effects.impaired);
  },
};

const systemFailure: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.system_failure.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.system_failure.description",
  async automation(actor: LancerActor) {
    if(!actor.is_npc()) return;
    /**
     * The hit was sufficient to disrupt the NPC's systems, forcing them to pass a Hull
     * check or become Jammed until the end of their next turn. On a success, they
     * become Impaired instead. If the NPC was already Impaired, they automatically
     * fail this check.
     */
    if (actor.system.statuses.impaired) {
      await applyEffect(actor, effects.jammed);
      return;
    }

    runHaseCheck(actor, "hull", 0, async (checkedActor, outcome) => {
      const passed = outcome.passed;
      await applyEffect(
        checkedActor,
        passed ? effects.impaired : effects.jammed
      );
      return {
        title: systemFailure.title,
        description: passed
          ? "They are just impaired"
          : "They are jammed",
      };
    });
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
    const sceneId = canvas.scene?.id;
    const alreadyChoseSceneOption =
      sceneId !== undefined &&
      actor.getFlag(MODULE_ID, "rebakeStaggeringHitScene") === sceneId;
    const choices = [
      {
        text: "Stunned",
        async callback() {
          await applyEffect(actor, effects.stunned);
        },
      },
    ];

    if (!alreadyChoseSceneOption) {
      choices.push({
        text: "Impaired and Slowed (rest of scene)",
        async callback() {
          if (sceneId) {
            await actor.setFlag(MODULE_ID, "rebakeStaggeringHitScene", sceneId);
          }
          await applyEffect(actor, effects.impaired, untilEndOfScene);
          await applyEffect(actor, effects.slow, untilEndOfScene);
        },
      });
    }

    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: game.i18n.localize(staggeringHit.title),
      description: Array.isArray(staggeringHit.desc)
        ? staggeringHit.desc.map((key) => game.i18n.localize(key)).join("\n")
        : game.i18n.localize(staggeringHit.desc),
      icon: "fas fa-check",
      choices,
    });
  },
};

const targetDestroyed: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.rebake-npc.structure.target_destroyed.title",
  desc: "LANCER-ALT-STRUCTURE.rebake-npc.structure.target_destroyed.description",
  async automation(actor: LancerActor) {
    /**
     * The NPC is destroyed.
     */
    if(!actor.is_npc()) return;
    await shindeKudasai(actor);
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
