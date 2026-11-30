import "fvtt-types/configuration";

declare module "fvtt-types/configuration" {
  interface SettingConfig {
    name: "nww-lancer-alt-structure";
  }
  interface SettingsConfig {
    "nww-lancer-alt-structure.debug_logging": boolean;
    "nww-lancer-alt-structure.emphasize_multiple_ones": boolean;
    "nww-lancer-alt-structure.force_result": string;
    "nww-lancer-alt-structure.enable-automations": boolean;
    "nww-lancer-alt-structure.enable-nww": boolean;
    "nww-lancer-alt-structure.enable-rebake": boolean;
  }
}

declare global {
  interface SettingConfig {
    "nww-lancer-alt-structure.debug_logging": boolean;
    "nww-lancer-alt-structure.emphasize_multiple_ones": boolean;
    "nww-lancer-alt-structure.force_result": string;
    "nww-lancer-alt-structure.enable-automations": boolean;
    "nww-lancer-alt-structure.enable-nww": boolean;
    "nww-lancer-alt-structure.enable-rebake": boolean;
  }
}
