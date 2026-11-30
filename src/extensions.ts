import { LancerActor, FlowState, LancerFlowState } from "foundryvtt-lancer/lancer-system.js";
import en from "../language/en.json";
import { la, flowSteps } from "./globals.js";
import { debug } from "./log.js";
import { getSetting } from "./settings.js";

type AllowedRollData = LancerFlowState.OverheatRollData | LancerFlowState.PrimaryStructureRollData;
export const voidState = async (_state: unknown) => true;
export function voidStep(key: string) {
  const steps = flowSteps();
  if (steps.has(key)) {
    debug(`Voiding flow step '${key}'`);
    steps.set(key, voidState);
  } else {
    debug(`Skipping flow step '${key}' because it is not registered`);
  }
}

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

export async function applyEffect(actor: LancerActor, effectName: string, duration?: object) {
  const tokens = actor.getActiveTokens ? actor.getActiveTokens() : [];
  if (la().checkEffectImmunities(actor, effectName).length > 0) return;
  if (actor.system.statuses[effectName]) return;

  const tokensWithoutStatus = tokens.filter((token) => !la().hasStatus(token, effectName));
  if (tokensWithoutStatus.length === 0) return;

  await la().applyEffectsToTokens({
    tokens: tokensWithoutStatus,
    effectNames: [effectName],
    ...(duration ? { duration } : {}),
  });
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
  | "lancer.tables.structure.description.glancing"
  // Overhead
  | "lancer.tables.overheat.title.irreversible"
  | "lancer.tables.overheat.title.meltdown"
  | "lancer.tables.overheat.title.destabilized"
  | "lancer.tables.overheat.title.shunt"
  | "lancer.tables.overheat.description.irreversible"
  | "lancer.tables.overheat.description.meltdown.2"
  | "lancer.tables.overheat.description.meltdown.1"
  | "lancer.tables.overheat.description.meltdown.3plus"
  | "lancer.tables.overheat.description.destabilized"
  | "lancer.tables.overheat.description.shunt";

export type LocalizeKeys = FlattenKeys<(typeof en)> | CoreKeys;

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
  const result = await la().executeStatRoll(actor, checkType, null, 10, {
    difficulty,
  });
  if (!result.completed) return;

  const outcome = await handler(actor, result);
  const printGenericCard = flowSteps().get("printGenericCard");
  if (outcome && printGenericCard){
    if (outcome.title) outcome.title = game.i18n.localize(outcome.title);
    if (outcome.description) outcome.description = game.i18n.localize(outcome.description);
    const state: FlowState<LancerFlowState.GenericData> = {
      name: "HASE Result",
      currentStep: "printGenericCard",
      item: null,
      actor,
      data: { ...outcome, tags: [] }
    }
    await printGenericCard(state);
  }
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

export function rem(stat: "structure" | "stress", actor: LancerActor) {
  const cur = actor.system[stat].value;
  const max = actor.system[stat].max;
  return max - cur;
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
  damage: number
) {
  let formula = getSetting("force_result") ?? `${damage}d6kl1`;
  if(formula.trim() ==="") {
    formula = `${damage}d6kl1`;
  }
  // No need for rebake hacky fix.  :)
  if (isLegendaryNpc(actor)) {
    formula = `{${formula}, ${formula}}kh`;
  }
  return new Roll(formula);
}

// Non Ultra rebake npcs use a different table.
export function isRebakeUltra(actor: LancerActor) {
  if (!actor.is_npc()) {
    debug("Target is not an NPC - using vanilla rules");
    return false;
  }
  // RAW Kai says ultra use core rules, however trains and such could have > 3 structure/stress so check that too for a core fallback.
  // They are psuedo-ultras.  I suppose I could check for the utlra's reinforced trait too.
  if (
    (actor.items.find((x) => x.type === "npc_template" && x.name.toLowerCase().includes("ultra"))) ||
    actor.system.structure.max >= 4 ||
    actor.system.stress.max >= 4
  ) {
    debug("NPC is an Ultra or Ultra-Ish - using vanilla rules");
    return true;
  }
  return false;
}

