// Enemy archetypes, telegraphed intent patterns, and encounter roster across the Salt Archipelago.

let nextEnemyUid = 1;

export const ENEMY_TEMPLATES = {
  corsair_sloop: {
    id: 'corsair_sloop',
    name: 'Corsair Sloop',
    subtitle: 'Raider Cutter',
    maxHp: 32,
    sprite: 'sloop',
    scale: 1.0,
    intents: [
      { kind: 'attack', label: 'Broadside', damage: 8 },
      { kind: 'debuff_attack', label: 'Grapple Hook', damage: 6, rust: 1 },
      { kind: 'buff_defend', label: 'Hoist Black Sail', block: 7, tailwind: 1 },
    ],
  },
  salt_snapper: {
    id: 'salt_snapper',
    name: 'Salt Snapper',
    subtitle: 'Reef Carapace',
    maxHp: 27,
    sprite: 'snapper',
    scale: 0.94,
    intents: [
      { kind: 'attack', label: 'Claw Crush', damage: 7 },
      { kind: 'defend_attack', label: 'Shell Tuck', block: 8, damage: 5 },
      { kind: 'multi_attack', label: 'Double Snap', damage: 4, hits: 2 },
    ],
  },
  brine_skiff: {
    id: 'brine_skiff',
    name: 'Brine Skiff',
    subtitle: 'Acid Smuggler',
    maxHp: 29,
    sprite: 'skiff',
    scale: 0.96,
    intents: [
      { kind: 'debuff_attack', label: 'Brine Flask', damage: 5, brine: 2 },
      { kind: 'attack', label: 'Prow Ram', damage: 9 },
      { kind: 'defend', label: 'Smoke Screen', block: 9 },
    ],
  },
  barnacle_hulk: {
    id: 'barnacle_hulk',
    name: 'Barnacle Hulk',
    subtitle: 'Sunken Galleon',
    maxHp: 52,
    sprite: 'hulk',
    scale: 1.12,
    intents: [
      { kind: 'defend_attack', label: 'Shell Broadside', damage: 10, block: 8 },
      { kind: 'buff_defend', label: 'Coral Armor', block: 11, barnacles: 2 },
      { kind: 'debuff_attack', label: 'Hull Slam', damage: 12, rust: 2 },
    ],
  },
  reef_siren: {
    id: 'reef_siren',
    name: 'Reef Siren',
    subtitle: 'Shoal Cantatrice',
    maxHp: 44,
    sprite: 'siren',
    scale: 1.02,
    intents: [
      { kind: 'debuff', label: 'Salt Dirge', brine: 2, rust: 1 },
      { kind: 'attack', label: 'Abyssal Bolt', damage: 11 },
      { kind: 'tide_hex', label: 'Ebb Undertow', damage: 8, tideShift: -2 },
    ],
  },
  ironclad_ram: {
    id: 'ironclad_ram',
    name: 'Ironclad Ram',
    subtitle: 'Elite Dreadship',
    isElite: true,
    maxHp: 74,
    sprite: 'ironclad',
    scale: 1.2,
    intents: [
      { kind: 'buff_defend', label: 'Boiler Surge', block: 10, tailwind: 2 },
      { kind: 'attack', label: 'Iron Prow', damage: 16 },
      { kind: 'multi_attack', label: 'Twin Mortar', damage: 7, hits: 2 },
      { kind: 'debuff_attack', label: 'Brine Shell', damage: 10, brine: 2 },
    ],
  },
  brine_kraken: {
    id: 'brine_kraken',
    name: 'Brine Kraken',
    subtitle: 'Elite Reef Terror',
    isElite: true,
    maxHp: 80,
    sprite: 'kraken',
    scale: 1.24,
    intents: [
      { kind: 'multi_attack', label: 'Tentacle Lash', damage: 6, hits: 2 },
      { kind: 'debuff', label: 'Abyssal Ink', rust: 2, block: 12 },
      { kind: 'tide_hex', label: 'Maelstrom Crush', damage: 17, tideShift: -1 },
    ],
  },
  salt_sovereign: {
    id: 'salt_sovereign',
    name: 'The Salt Sovereign',
    subtitle: 'Apex Leviathan Boss',
    isBoss: true,
    maxHp: 126,
    sprite: 'sovereign',
    scale: 1.38,
    intents: [
      { kind: 'debuff_attack', label: 'Sovereign Salvo', damage: 12, brine: 1 },
      { kind: 'buff_defend', label: 'Tidal Bastion', block: 16, tailwind: 2, tideShift: -2 },
      { kind: 'multi_attack', label: 'Maelstrom Volley', damage: 8, hits: 2, rust: 1 },
      { kind: 'attack', label: 'Abyssal Cleave', damage: 22 },
    ],
  },
};

export function createEnemyInstance(templateId, rng, hpBoost = 0) {
  const tpl = ENEMY_TEMPLATES[templateId];
  if (!tpl) throw new Error(`Unknown enemy template: ${templateId}`);
  const maxHp = tpl.maxHp + hpBoost;
  const startIndex = tpl.isBoss || tpl.isElite ? 0 : rng.int(0, tpl.intents.length - 1);
  return {
    uid: `e_${nextEnemyUid++}`,
    id: tpl.id,
    name: tpl.name,
    subtitle: tpl.subtitle,
    sprite: tpl.sprite,
    scale: tpl.scale,
    isElite: Boolean(tpl.isElite),
    isBoss: Boolean(tpl.isBoss),
    hp: maxHp,
    maxHp,
    block: 0,
    statuses: {
      brine: 0,
      rust: 0,
      bilge: 0,
      barnacles: 0,
      tailwind: 0,
    },
    intentIndex: startIndex,
    intents: tpl.intents,
    intent: tpl.intents[startIndex],
    hitFlash: 0,
    lungeOffset: 0,
    alive: true,
  };
}

export function advanceEnemyIntent(enemy) {
  enemy.intentIndex = (enemy.intentIndex + 1) % enemy.intents.length;
  enemy.intent = enemy.intents[enemy.intentIndex];
}

export function computeEnemyIntentDamage(enemy, playerStatuses = {}) {
  const intent = enemy.intent;
  if (!intent || !intent.damage) return 0;
  let dmg = intent.damage + (enemy.statuses.tailwind || 0);
  if ((enemy.statuses.rust || 0) > 0) {
    dmg = Math.floor(dmg * 0.75);
  }
  if ((playerStatuses.brine || 0) > 0) {
    dmg = Math.floor(dmg * 1.5);
  }
  return Math.max(1, dmg);
}

export function rollEncounter(nodeType, row, rng) {
  if (nodeType === 'boss') {
    return [createEnemyInstance('salt_sovereign', rng, 0)];
  }
  if (nodeType === 'elite') {
    const eliteId = row <= 3 ? 'ironclad_ram' : rng.pick(['ironclad_ram', 'brine_kraken']);
    return [createEnemyInstance(eliteId, rng, row * 2)];
  }
  if (row <= 1) {
    const pool = [
      ['corsair_sloop', 'salt_snapper'],
      ['brine_skiff', 'salt_snapper'],
      ['corsair_sloop', 'brine_skiff'],
    ];
    const pack = rng.pick(pool);
    return pack.map((id) => createEnemyInstance(id, rng, row * 2));
  }
  if (row <= 4) {
    const pool = [
      ['barnacle_hulk', 'salt_snapper'],
      ['reef_siren', 'corsair_sloop'],
      ['brine_skiff', 'barnacle_hulk'],
    ];
    const pack = rng.pick(pool);
    return pack.map((id) => createEnemyInstance(id, rng, row * 2));
  }
  const latePool = [
    ['barnacle_hulk', 'reef_siren'],
    ['corsair_sloop', 'reef_siren', 'salt_snapper'],
  ];
  const pack = rng.pick(latePool);
  return pack.map((id) => createEnemyInstance(id, rng, row * 2));
}
