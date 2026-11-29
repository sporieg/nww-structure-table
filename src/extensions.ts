import { LancerActor, FlowState, LancerFlowState } from "foundryvtt-lancer/lancer-system.js";
import en from "../language/en.json";
import { la } from "./globals";

type AllowedRollData = LancerFlowState.OverheatRollData | LancerFlowState.PrimaryStructureRollData;
export const voidState = async (_state: unknown) => true;
export function guard<T extends AllowedRollData = AllowedRollData>(
  state: FlowState<T>,
): [false, false, false] | [LancerActor, T, Roll] {
  if (!state.data) throw new TypeError(`Structure roll flow data missing!`);
  const actor = state.actor;
  if (!isValidTarget(actor)) {
    return [false, false, false];
  }
  const result = state.data.result;
  if (!result) throw new TypeError(`Structure check hasn't been rolled yet!`);
  return [actor, state.data, result.roll];
}

export function isValidTarget(actor: LancerActor) {
  return actor.is_mech() || actor.is_npc();
}


export type FlattenKeys<T, Prefix extends string = ""> = T extends string
  ? Prefix
  : T extends object
    ? {
        [K in keyof T]: K extends string
          ? FlattenKeys<T[K], Prefix extends "" ? K : `${Prefix}.${K}`>
          : never;
      }[keyof T]
    : never;

type CoreKeys =
  | "lancer.tables.structure.title.crushing"
  | "lancer.tables.structure.title.direct"
  | "lancer.tables.structure.title.trauma"
  | "lancer.tables.structure.title.glancing"
  | "lancer.tables.structure.description.crushing"
  | "lancer.tables.structure.description.direct.2"
  | "lancer.tables.structure.description.direct.1"
  | "lancer.tables.structure.description.direct.3plus"
  | "lancer.tables.structure.description.trauma"
  | "lancer.tables.structure.description.glancing";

export type LocalizeKeys = FlattenKeys<(typeof en)["LANCER-ALT-STRUCTURE"]> | CoreKeys;

export function localize(key: LocalizeKeys) {
  return game.i18n.localize(`LANCER-ALT-STRUCTURE.${key}`);
}

export function altStructButton({ flowType, actorUuid, icon, label, attrs = {} }) {
  const extra = Object.entries(attrs)
    .map(([name, value]) => `data-${name}="${value}"`)
    .join(" ");
  return (
    `<a class="alt-struct-flow-button lancer-button" data-flow-type="${flowType}" ${extra} data-actor-id="${actorUuid}">` +
    `<i class="${icon} i--sm"></i> ${label}</a>`
  );
}

// This button does nothing other than look nice.
export function pushEmbedButton(state: FlowState<any>, opts) {
  state.data.embedButtons = state.data.embedButtons || [];
  state.data.embedButtons.push(altStructButton(opts));
}

export async function runHaseCheck(
  actor: LancerActor,
  checkType: "hull" | "eng" = "hull",
  difficulty: number,
  handler: (actor: LancerActor, result: Record<string, any>) => Promise<any>,
) {
  const result = await la().executeStatRoll(actor, checkType, "Check or Ope", 10, {
    difficulty,
  });
  if (!result.completed) return;

  const outcome = await handler(actor, result);
  // @ts-expect-error
  const printGenericCard = /** @type {any} */ (game)?.lancer?.flowSteps?.get("printGenericCard");
  if (outcome && printGenericCard)
    await printGenericCard({ actor, data: { ...outcome, tags: [] } });
}

export function countOnes(roll: Roll) {
  let dice: Roll = roll;
  const pool = dice.terms[0];
  if (pool instanceof foundry.dice.terms.PoolTerm) {
    if (pool.rolls.length > 1) {
      const kept = pool.results.findIndex((result) => !result.discarded);
      dice = pool.rolls[kept] || dice;
    }
  }
  return dice.terms[0] instanceof foundry.dice.terms.Die
    ? dice.terms[0].results.filter((result) => result.result === 1).length
    : 0;
}

export function rem(stat: "structure"|"stress", actor: LancerActor) {
  const cur = actor.system[stat].value;
  const max = actor.system[stat].max;
  return max -cur;
}



export function isLegendaryNpc(actor: LancerActor) {
  return (
    actor.is_npc() &&
    actor.items.some((item) =>
      [
        "npcf_legendary_ultra",
        "npcf_legendary_veteran",
        "npc-rebake_npcf_legendary_ultra",
      ].includes(item.system.lid),
    )
  );
}

export function rollFormula(
  actor: LancerActor,
  damage: number,
  formula: string = `${damage}d2kl1`,
) {
  // No need for rebake hacky fix.  :)
  if (isLegendaryNpc(actor)) {
    formula = `{${formula}, ${formula}}kh`;
  }
  return new Roll(formula);
}
