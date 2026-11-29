import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { applyEffect, runHaseCheck } from "../extensions.js";
import { effects } from "../const.js";
import { OverheatEntry, OverheatTable } from "./types.js";

const irreversable: OverheatEntry = {
  title: "lancer.tables.overheat.title.irreversible",
  desc: "lancer.tables.overheat.description.irreversible",
  async automation(actor: LancerActor) {
    /*
     * The reactor goes critical – your mech suffers a reactor meltdown at the end of your next
     * turn!
     */
    await applyEffect(actor, effects.reactor_meltdown);
  },
}

const meltdown: OverheatEntry = {
  title: "lancer.tables.overheat.title.meltdown",
  desc: [
    "lancer.tables.overheat.description.meltdown.1",
    "lancer.tables.overheat.description.meltdown.2",
    "lancer.tables.overheat.description.meltdown.3plus",
  ],
  async automation(actor: LancerActor) {
    /*
     * The result depends on your mech's remaining STRESS. 3+ STRESS: Your mech becomes EXPOSED.
     * 2 STRESS: Roll an ENGINEERING check. On a success, your mech becomes EXPOSED. On a failure,
     * it suffers a reactor meltdown after 1d6 of your turns (rolled by the GM). A reactor meltdown
     * can be prevented by retrying the ENGINEERING check as a full action. 1 STRESS: Your mech
     * suffers a reactor meltdown at the end of your next turn!
     */
    const remainingStress = actor.system.stress.value;
    if (remainingStress >= 3) {
      await applyEffect(actor, effects.exposed);
    } else if (remainingStress === 2) {
      await runHaseCheck(actor, "eng", 0, async (checkedActor, outcome) => {
        const passed = outcome.passed;
        await applyEffect(
          checkedActor,
          passed ? effects.exposed : effects.reactor_meltdown,
        );
        return {
          title: "lancer.tables.overheat.title.meltdown",
          description: passed
            ? "No meltdowns yet."
            : "Time to say bye, in a turn, BOOM!",
        };
      });
    } else {
      await applyEffect(actor, effects.reactor_meltdown);
    }
  },
}

const destabilze: OverheatEntry = {
  title: "lancer.tables.overheat.title.destabilized",
  desc: "lancer.tables.overheat.description.destabilized",
  async automation(actor: LancerActor) {
    /*
     * The power plant becomes unstable, beginning to eject jets of plasma. Your mech becomes
     * EXPOSED, taking double Kinetic, Energy and Explosive damage until the status is cleared.
     */
    await applyEffect(actor, effects.exposed);
  },
}

const shunt: OverheatEntry = {
  title: "lancer.tables.overheat.title.shunt",
  desc: "lancer.tables.overheat.description.shunt",
  async automation(actor: LancerActor) {
    /*
     * Emergency cooling kicks in. Your mech becomes IMPAIRED until the end of your next turn.
     */
    await applyEffect(actor, effects.impaired);
  },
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
