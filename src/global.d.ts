import "fvtt-types/configuration";

declare module "fvtt-types/configuration" {
  interface SettingConfig {
    name: "nww-lancer-alt-structure";
  }
  interface SettingsConfig {
    "nww-lancer-alt-structure.emphasize_multiple_ones": boolean;
    "nww-lancer-alt-structure.force_result": string;
  }
}

declare global {
  interface SettingConfig {
    "nww-lancer-alt-structure.emphasize_multiple_ones": boolean;
    "nww-lancer-alt-structure.force_result": string;
  }
}
