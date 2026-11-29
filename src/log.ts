export function debug(message?: any, ...optionalParams: any[]) {
  console.debug(`NWW-STRUCTURE | ${message}`, ...optionalParams);
}

export function error(message?: any, ...optionalParams: any[]) {
  console.error(`NWW-STRUCTURE | ${message}`, ...optionalParams);
}
