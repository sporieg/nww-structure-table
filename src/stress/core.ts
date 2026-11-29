import { LancerActor } from "foundryvtt-lancer/lancer-system.js";
import { OverheatEntry, OverheatTable } from "./types.js";

const irreversable: OverheatEntry = {
  title: "lancer.tables.overheat.title.irreversible",
  desc: "lancer.tables.overheat.description.irreversible",
  automation(_actor: LancerActor) {
    /*
     * The reactor goes critical – your mech suffers a reactor meltdown at the end of your next
     * turn!
     */
  },
}

const meltdown: OverheatEntry = {
  title: "lancer.tables.overheat.title.meltdown",
  desc: [
    "lancer.tables.overheat.description.meltdown.1",
    "lancer.tables.overheat.description.meltdown.2",
    "lancer.tables.overheat.description.meltdown.3plus",
  ],
  automation(_actor: LancerActor) {
    /*
     * The result depends on your mech's remaining STRESS. 3+ STRESS: Your mech becomes EXPOSED.
     * 2 STRESS: Roll an ENGINEERING check. On a success, your mech becomes EXPOSED. On a failure,
     * it suffers a reactor meltdown after 1d6 of your turns (rolled by the GM). A reactor meltdown
     * can be prevented by retrying the ENGINEERING check as a full action. 1 STRESS: Your mech
     * suffers a reactor meltdown at the end of your next turn!
     */
  },
}

const destabilze: OverheatEntry = {
  title: "lancer.tables.overheat.title.destabilized",
  desc: "lancer.tables.overheat.description.destabilized",
  automation(_actor: LancerActor) {
    /*
     * The power plant becomes unstable, beginning to eject jets of plasma. Your mech becomes
     * EXPOSED, taking double Kinetic, Energy and Explosive damage until the status is cleared.
     */
  },
}

const shunt: OverheatEntry = {
  title: "lancer.tables.overheat.title.shunt",
  desc: "lancer.tables.overheat.description.shunt",
  automation(_actor: LancerActor) {
    /*
     * Emergency cooling kicks in. Your mech becomes IMPAIRED until the end of your next turn.
     */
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
