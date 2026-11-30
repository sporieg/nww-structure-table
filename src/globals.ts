import { Flow, Step } from "foundryvtt-lancer/lancer-system.js";
import { debug } from "./log.js";

/**
 * This file contains mappers for globals that are really annoying to properly add types to in foundry-vtt.
 * This should be kept focuses to game dot extensions and other similiar bolbals.
 */
export const flowSteps = (): Map<string, Step<any, any>> => {
  // @ts-ignore
  return game.lancer.flowSteps;
}

export const flows = (): Map<string, typeof Flow<any>> => {
  // @ts-ignore
  return game.lancer.flows
}

type UsedLancerAutomationsApi = Pick<
  LancerAutomationsAPI,
  | "checkEffectImmunities"
  | "hasStatus"
  | "applyEffectsToTokens"
  | "executeStatRoll"
  | "startChoiceCard"
>;

const missingLancerAutomationsApi: UsedLancerAutomationsApi = {
  checkEffectImmunities: () => [],
  hasStatus: () => false,
  applyEffectsToTokens: async () => {},
  executeStatRoll: async () => ({ completed: false }),
  startChoiceCard: async () => {},
};

export function la(): UsedLancerAutomationsApi {
  // @ts-ignore
  const api = game.modules.get("lancer-automations")?.api;
  if (!api) debug("Lancer Automations API is missing; using no-op fallback");
  return (api ?? missingLancerAutomationsApi) as UsedLancerAutomationsApi;
}
