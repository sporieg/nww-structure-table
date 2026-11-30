import { MODULE_ID } from "./const.js";
import { debug, error } from "./log.js";
import en from "../language/en.json";
import { FlattenKeys } from "./extensions.js";

type SettingsKeys = FlattenKeys<(typeof en)>;
export const SETTING_ID_EMPHASIZE_MULTIPLE_ONES = "emphasize_multiple_ones" as const;
export const SETTING_ID_FORCE_RESULT = "force_result" as const;
export const SETTING_ID_DEBUG_LOGGING = "debug_logging";
export const SETTING_ID_ENABLE_AUTOMATIONS = "enable-automations" as const;
export const SETTING_ID_ENABLE_NWW = "enable-nww" as const;
export const SETTING_ID_ENABLE_REBAKE = "enable-rebake" as const;

type Keys = typeof SETTING_ID_EMPHASIZE_MULTIPLE_ONES |
  typeof SETTING_ID_FORCE_RESULT |
  typeof SETTING_ID_DEBUG_LOGGING |
  typeof SETTING_ID_ENABLE_AUTOMATIONS |
  typeof SETTING_ID_ENABLE_NWW |
  typeof SETTING_ID_ENABLE_REBAKE


export const getSetting = <K extends Keys>(key: K) => game.settings.get(MODULE_ID, key, { document: false });



Hooks.on("init", () => {
  try {
    console.info("Registering Settings" , {MODULE_ID});
    game.settings.register(MODULE_ID, SETTING_ID_EMPHASIZE_MULTIPLE_ONES, {
      name: `${MODULE_ID}.settings.emphasize_multiple_ones.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.emphasize_multiple_ones.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: true
    });
    game.settings.register(MODULE_ID, SETTING_ID_DEBUG_LOGGING, {
      name: `${MODULE_ID}.settings.debug_logging.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.debug_logging.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: false
    });
    game.settings.register(MODULE_ID, SETTING_ID_FORCE_RESULT, {
      type: String,
      name: `${MODULE_ID}.settings.force_result.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.force_result.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      default: ""
    });
    game.settings.register(MODULE_ID, SETTING_ID_ENABLE_AUTOMATIONS, {
      name: `${MODULE_ID}.settings.enable-automations.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.enable-automations.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
    });
    game.settings.register(MODULE_ID, SETTING_ID_ENABLE_NWW, {
      name: `${MODULE_ID}.settings.enable-nww.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.enable-nww.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
    });
    game.settings.register(MODULE_ID, SETTING_ID_ENABLE_REBAKE, {
      name: `${MODULE_ID}.settings.enable-rebake.name` satisfies SettingsKeys,
      hint: `${MODULE_ID}.settings.enable-rebake.hint` satisfies SettingsKeys,
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
    });
    debug("Registered Settings");
  }catch (e) {
    error(e)
  }
})
