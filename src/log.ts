import { getSetting } from "./settings.js";

export function debug(message?: any, ...optionalParams: any[]) {
  if(!getSetting("debug_logging")) {
    return;
  }
  console.debug(`NWW-STRUCTURE | ${message}`, ...optionalParams);
}

export function error(message?: any, ...optionalParams: any[]) {
  console.error(`NWW-STRUCTURE | ${message}`, ...optionalParams);
}
