import { MODULE_ID } from "./const.js";
import { debug, error } from "./log.js";

export const SETTING_ID_DEBUG_LOGGING = "debug_logging";
export const SETTING_ID_EMPHASIZE_MULTIPLE_ONES = "emphasize_multiple_ones";

Hooks.on("init", () => {
  try {
    debug("Registering Settings");
    game.settings.register(MODULE_ID, SETTING_ID_EMPHASIZE_MULTIPLE_ONES, {
      name: `${MODULE_ID}.settings.emphasize_multiple_ones.name`,
      hint: `${MODULE_ID}.settings.emphasize_multiple_ones.hint`,
      scope: "world",
      config: true,
      type: Boolean,
      default: true
    });
    debug("Registered Settings");
  }catch (e) {
    error(e)
  }
})
