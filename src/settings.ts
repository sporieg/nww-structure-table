import { MODULE_ID } from "./const.js";
import { debug, error } from "./log.js";
import en from "../language/en.json";
import { FlattenKeys } from "./extensions.js";

type SettingsKeys = FlattenKeys<(typeof en)>;
// @ts-ignore
const getSetting = (key: string) => () => game.settings.get(MODULE_ID, key);


export const SETTING_ID_DEBUG_LOGGING = "debug_logging";
export const SETTING_ID_EMPHASIZE_MULTIPLE_ONES = "emphasize_multiple_ones";
export const emphasizeMultipleOnes = getSetting(SETTING_ID_EMPHASIZE_MULTIPLE_ONES);

Hooks.on("init", () => {
  try {
    debug("Registering Settings");
    // @ts-ignore
    game.settings.register(MODULE_ID, SETTING_ID_EMPHASIZE_MULTIPLE_ONES, {
      name: `${MODULE_ID}.settings.emphasize_multiple_ones.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.emphasize_multiple_ones.hint` satisfies SettingsKeys,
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
