import { MODULE_ID } from "./const.js";
import { debug, error } from "./log.js";
import en from "../language/en.json";
import { FlattenKeys } from "./extensions.js";

type SettingsKeys = FlattenKeys<(typeof en)>;
export const SETTING_ID_EMPHASIZE_MULTIPLE_ONES = "emphasize_multiple_ones" as const;
export const SETTING_ID_FORCE_RESULT = "force_result" as const;
export const SETTING_ID_DEBUG_LOGGING = "debug_logging";

type Keys = typeof SETTING_ID_EMPHASIZE_MULTIPLE_ONES | typeof SETTING_ID_FORCE_RESULT


export const getSetting = <K extends Keys>(key: K) => game.settings.get(MODULE_ID, key, { document: false });



Hooks.on("init", () => {
  try {
    debug("Registering Settings");
    game.settings.register(MODULE_ID, SETTING_ID_EMPHASIZE_MULTIPLE_ONES, {
      name: `${MODULE_ID}.settings.emphasize_multiple_ones.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.emphasize_multiple_ones.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: true
    });
    game.settings.register(MODULE_ID, SETTING_ID_FORCE_RESULT, {
      type: String,
      name: `${MODULE_ID}.settings.force_result.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.force_result.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      default: ""
    })
    debug("Registered Settings");
  }catch (e) {
    error(e)
  }
})
