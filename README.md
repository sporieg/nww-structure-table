# LANCER Alternative Structure

This module originally implemented [NWW's Alternative Structure](https://docs.google.com/document/d/1ukwZ1fJe2zktINrwWHbIH0WiTeyqyye0NdlsyFa7IVk/edit?tab=t.0t) rules for Lancer.

This is a straight replacement for the structure rolling code in the basic system, and should work without the need for additional configuration.

However, then Lancer Automations, Rebake, and whatever else happened and it turns out it was easier to just nuke all their automations and replace them with this.  
I have tried my best to maintain compatability with both regular lancer system and lancer automations.  

The basic step for every system is a two step.

1. Replace the default roller
2. After printing the card, perform any related automations related to the roll.

## Structure and stress rulesets

This module implements three structure and stress rulesets:

- **NWW** — NWW's Alternative Structure rules.
- **Kai's Rebake** — rules based on [Lancer: NPCs Rebaked](https://kaitave.itch.io/lancer-npcs-rebaked), a Lancer supplement by Kai Tave.
- **Core Lancer** — the core Lancer structure and stress rules.

Code from the LANCER system by Eranziel is used under GPL3.0

