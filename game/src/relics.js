// Original maritime charms (relics) that reshape deckbuilder synergies across a run.

export const RELIC_CATALOG = {
  brass_sextant: {
    id: 'brass_sextant',
    name: 'Brass Sextant',
    icon: '🧭',
    rarity: 'starter',
    desc: 'Combat start: Shift Tide +1 and draw 1 extra card on Turn 1.',
  },
  tide_lantern: {
    id: 'tide_lantern',
    name: 'Tide Lantern',
    icon: '🏮',
    rarity: 'common',
    desc: 'Reaching King Surge (+2) grants +1 Wind (once per turn).',
  },
  barnacle_bell: {
    id: 'barnacle_bell',
    name: 'Barnacle Bell',
    icon: '🔔',
    rarity: 'common',
    desc: 'Start each battle with 3 Barnacles and 5 Hull Block.',
  },
  stormglass_vial: {
    id: 'stormglass_vial',
    name: 'Stormglass Vial',
    icon: '⚗',
    rarity: 'uncommon',
    desc: 'Every 3rd Attack played deals 5 bonus lightning dmg to ALL foes.',
  },
  copper_rudder: {
    id: 'copper_rudder',
    name: 'Copper Rudder',
    icon: '☸',
    rarity: 'common',
    desc: 'Whenever you shift Tide toward Ebb, gain 3 Hull Block.',
  },
  salt_cask: {
    id: 'salt_cask',
    name: 'Salt Cask',
    icon: '🛢',
    rarity: 'uncommon',
    desc: 'Applying Brine to an enemy also applies 2 Bilge.',
  },
  spyglass_lens: {
    id: 'spyglass_lens',
    name: 'Spyglass Lens',
    icon: '🔭',
    rarity: 'common',
    desc: 'The first card you play each combat draws 1 card.',
  },
  coral_anchor: {
    id: 'coral_anchor',
    name: 'Coral Anchor',
    icon: '⚓',
    rarity: 'rare',
    desc: 'Retain up to 8 Hull Block at the start of your next turn.',
  },
  gilded_compass: {
    id: 'gilded_compass',
    name: 'Gilded Compass',
    icon: '✦',
    rarity: 'uncommon',
    desc: 'After winning combat, repair 4 Hull HP and earn +16 Doubloons.',
  },
  kraken_tooth: {
    id: 'kraken_tooth',
    name: 'Kraken Tooth',
    icon: '⚡',
    rarity: 'rare',
    desc: 'Whenever an enemy sinks, gain +1 Wind and draw 1 card.',
  },
};

export function getRelic(relicId) {
  return RELIC_CATALOG[relicId] ?? null;
}

export function rollUnownedRelic(rng, ownedRelicIds) {
  const owned = new Set(ownedRelicIds);
  const candidates = Object.values(RELIC_CATALOG).filter(
    (relic) => relic.rarity !== 'starter' && !owned.has(relic.id)
  );
  return rng.pick(candidates) ?? null;
}
