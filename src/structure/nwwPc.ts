import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { _runHaseCheck} from "../extensions.js";
import { Automation, StructureEntry } from "../structure.js";
import { la } from "../globals.js";
import { showSystemTraumaDialog, destroyItem } from "./common.js";

const glancingBlow: StructureEntry = {
  title: "nww-mech.structure.glancingBlow.title",
  desc: "nww-mech.structure.glancingBlow.description",
  automation(actor) {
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
              effectNames: ["slowed"],
            });
          },
        },
        {
          text: "Impaired",
          async callback() {
            await la().applyEffectsToTokens({
              tokens,
              effectNames: ["impaired"],
            });
          },
        },
      ],
    });
  }
}

const systemTrauma: StructureEntry = {
  title: "nww-mech.structure.systemTrauma.title",
  desc: "nww-mech.structure.systemTrauma.description",
  automation(actor: LancerActor) {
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
              effectNames: ["jammed"],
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

const directHist: StructureEntry = {
  title: "nww-mech.structure.directHit.title",
  desc: "nww-mech.structure.directHit.description",
  automation(actor: LancerActor) {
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
              effectNames: ["Stunned"],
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
  title: "nww-mech.structure.crushingHit.title",
  desc: "nww-mech.structure.crushingHit.description",
  automation(actor: LancerActor) {
    if(!actor.is_mech()) return;
    /**
     * Do directHit, then
     * Santity check for mulitple ones then hull check or kill the crab.
     */
  }
}

export const pcEntries: StructureEntry[] = [
  // 0 — Crushing Hit
  crushingHit,
  // 1–2 — Direct Hit
  directHist,
  directHist,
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
