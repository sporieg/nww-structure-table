import { Flow, Step } from "foundryvtt-lancer/lancer-system.js";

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

/**
 * TODO: When LA is not present, replace with a proxy that accepts everything and does nothing.
 * We should only ever call it flat, not nested.
 */
export function la(): LancerAutomationsAPI {
  // @ts-ignore
  return game.modules.get("lancer-automations").api as unknown as LancerAutomationsAPI;
}
