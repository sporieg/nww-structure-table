import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { pushEmbedButton, rem, runHaseCheck } from "../extensions.js";
import { OverheatEntry, OverheatTable } from "./types.js";
import { la } from "../globals.js";
import { effects } from "../const.js";

async function applyEffect(actor: LancerActor, effectName: string) {
  const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
  if (la().checkEffectImmunities(actor, effectName).length > 0) return;
  await la().applyEffectsToTokens({
    tokens,
    effectNames: [effectName],
  });
}

const criticalFail: OverheatEntry ={
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.criticalFail.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.criticalFail.description",
  async automation(actor, state) {
    /*
     * @Compendium[world.status-items.Exposed]. Additionally, make an <strong>ENGINEERING</strong>
     * check or meltdown at the end of your next turn. Each lost Stress adds one difficulty.
     * Meltdowns initiated this way can be canceled via Shut Down.
     */
    if(!actor.is_mech()) return;
    await applyEffect(actor, effects.exposed);
    const difficulty = rem("stress", actor);
    pushEmbedButton(state, {
      label: `Engineering Check. ${difficulty} difficulty`,
      actorUuid: actor.uuid,
    });
    await runHaseCheck(actor, "eng", difficulty, async (actor, outcome) => {
      if (!outcome.passed) {
        await applyEffect(actor, effects.reactor_meltdown);
      }
    });
  }
}

const meltdown: OverheatEntry ={
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.meltdown.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.meltdown.description",
  async automation(actor) {
    /*
     * Your mech becomes @Compendium[world.status-items.Exposed]
     */
    if(!actor.is_mech()) return;
    await applyEffect(actor, effects.exposed);
  }
}

const powerFail: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.powerFail.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.powerFail.description",
  automation(actor) {
    /*
     * Your mech suffers catastrophic disruption to power regulation as it tries to divert energy
     * to critical safety systems. Your mech is Choose @Compendium[world.status-items.Jammed] or
     * @Compendium[world.status-items.Exposed].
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
            await applyEffect(actor, effects.jammed);
          },
        },
        {
          text: "Exposed",
          async callback() {
            await applyEffect(actor, effects.exposed);
          },
        },
      ],
    });
  }
}

const emergencyShunt: OverheatEntry = {
  title: "LANCER-ALT-STRUCTURE.nww-mech.stress.emergencyShunt.title",
  desc: "LANCER-ALT-STRUCTURE.nww-mech.stress.emergencyShunt.description",
  async automation(actor) {
    /*
     * Your mech’s cooling systems manage to contain the increasing heat; however, your mech becomes
     * @Compendium[world.status-items.Impaired] until the end of your next turn.
     */
    if(!actor.is_mech()) return;
    const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
    if(la().checkEffectImmunities(actor, effects.impaired).length > 0) return;
    await la().applyEffectsToTokens({
      tokens,
      effectNames: [effects.impaired],
    });
  }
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
