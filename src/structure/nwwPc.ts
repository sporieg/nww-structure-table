import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { pushEmbedButton, rem, runHaseCheck } from "../extensions.js";
import { la } from "../globals.js";
import { showSystemTraumaDialog, destroyItem } from "./common.js";
import { State, StructureEntry } from "./type.js";
import { effects } from "../const.js";

const glancingBlow: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.structure.glancingBlow.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.structure.glancingBlow.description",
  automation(actor) {
    /*
     * Emergency systems kick in and stabilize your mech. However, choose your mech is either
     * @Compendium[world.status-items.Slowed] or @Compendium[world.status-items.Impaired].
     */
    if(!actor.is_mech()) return;
    const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Slowed",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: [effects.slow],
            });
          },
        },
        {
          text: "Impaired",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: [effects.impaired],
            });
          },
        },
      ],
    });
  }
}

const systemTrauma: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.structure.systemTrauma.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.structure.systemTrauma.description",
  automation(actor: LancerActor) {
    /*
     * Choose @Compendium[world.status-items.Jammed] or Trauma: Destroy a weapon or system of your
     * choice.
     */
    if(!actor.is_mech()) return;
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Jammed",
          async callback() {
            const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
            await la().applyEffectsToTokens({
              tokens,
              effectNames: [effects.jammed],
            });
          },
        },
        {
          text: "System Trauma",
          async callback() {
            const choice = await showSystemTraumaDialog(actor);
            if (!choice) return;
            const destroyed = await destroyItem(choice);
            if (destroyed.length > 0) {
              ui.notifications!.info(`Destroyed: ${destroyed.join(", ")}`);
            } else {
              ui.notifications!.info("All weapons in this mount are indestructible.");
            }
          },
        },
      ],
    });
  }
}

const directHit: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.structure.directHit.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.structure.directHit.description",
  automation(actor: LancerActor) {
    /*
     * Choose @Compendium[world.status-items.Stunned] or or suffer the downsides of Brace until the
     * end of your next turn, which cannot be prevented or removed in any way (i.e., you cannot take
     * reactions until the end of your next turn and on that turn, you can only take one quick
     * action – you cannot OVERCHARGE, move normally, take full actions, or take free actions)
     */
    if(!actor.is_mech()) return;
    la().startChoiceCard({
      text: "Label",
      mode: "or",
      title: "Pick your poison",
      description: "Pick your poison",
      icon: "fas fa-check",
      choices: [
        {
          text: "Stunned",
          async callback() {
            const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
            await la().applyEffectsToTokens({
              tokens,
              effectNames: [effects.stunned],
            });
          },
        },
        {
          text: "Brace Side Effects",
          callback() {
            // Defer for now: handle brace downsides later
          },
        },
      ],
    });
  }
}

const crushingHit: StructureEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.structure.crushingHit.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.structure.crushingHit.description",
  async automation(actor: LancerActor, state: State) {
    /*
     * Choose @Compendium[world.status-items.Stunned] or or suffer the downsides of Brace until the
     * end of your next turn, which cannot be prevented or removed in any way (i.e., you cannot take
     * reactions until the end of your next turn and on that turn, you can only take one quick
     * action – you cannot OVERCHARGE, move normally, take full actions, or take free actions).
     * Additionally, Roll a <strong>HULL</strong> check or destroyed. Each lost Structure adds one
     * difficulty. On a success, treat it as a single 1
     */
    if(!actor.is_mech()) return;
    const difficulty = actor.system.structure.max - rem("structure", actor);
    pushEmbedButton(state, {
      label: `Hull Check. ${difficulty} difficulty`,
      actorUuid: actor.uuid,
    });
    runHaseCheck(actor, "hull", difficulty, async function (actor, outcome: Record<string, any>) {
      if (outcome.passed) {
        directHit.automation(actor, state);
        return { title: "LANCER-ALT-STRUCTURE.nww-mech.structure.crushingHit.title", description: "Not Destroyed" };
      }
      await actor.update({
        "system.structure.value": 0,
        "system.hp.value": actor.system.hp.value - actor.system.hp.max,
      });
      return { title: "LANCER-ALT-STRUCTURE.nww-mech.structure.crushingHit.title", description: "Time to say bye, BOOM!" };
    });
  }
}

export const pcEntries: StructureEntry[] = [
  // 0 — Crushing Hit
  crushingHit,
  // 1–2 — Direct Hit
  directHit,
  directHit,
  // 3–4 — System Trauma
  systemTrauma,
  systemTrauma,
  // 5–6 — Glancing Blow
  glancingBlow,
  glancingBlow,
];

export const pcEntriesByTitle = new Map<string, StructureEntry>(
  pcEntries.map(entry => [entry.title, entry])
);
