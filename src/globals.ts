import { Flow, Step } from "foundryvtt-lancer/lancer-system.js";

/**
 * This file contains mappers for globals that are really annoying to properly add types to in foundry-vtt.
 */

export const flowSteps = (): Map<string, Step<any, any>> => {
  // @ts-ignore
  return game.lancer.flowSteps;
}

export const flows = (): Map<string, typeof Flow<any>> => {
  // @ts-ignore
  return game.lancer.flows
}
