// Turn-based deckbuilder combat engine: Wind energy, Tide Gauge, status math, relics, and enemy turns.
import { CARD_TARGETS, CARD_TYPES, PLAYER_DEFAULTS, TIDE_BOUNDS } from './config.js';
import { advanceEnemyIntent, computeEnemyIntentDamage } from './enemies.js';

function clampTide(value) {
  return Math.max(TIDE_BOUNDS.min, Math.min(TIDE_BOUNDS.max, value));
}

export function createCombatState(run, enemies, nodeType, rng) {
  const deckCopies = run.deck.map((card) => ({ ...card }));
  const combat = {
    nodeType,
    turn: 0,
    phase: 'player', // 'player' | 'enemy' | 'victory' | 'defeat'
    wind: PLAYER_DEFAULTS.baseWind,
    maxWind: PLAYER_DEFAULTS.baseWind,
    tide: 0,
    cardsPlayedThisTurn: 0,
    attacksPlayedThisCombat: 0,
    firstCardPlayedThisCombat: false,
    tideLanternUsedThisTurn: false,
    playerBlock: 0,
    playerStatuses: {
      brine: 0,
      rust: 0,
      barnacles: 0,
      tailwind: 0,
      keelplate: 0,
      compass: 0,
    },
    drawPile: rng.shuffle(deckCopies),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies,
    selectedEnemyUid: enemies[0]?.uid ?? null,
    log: [],
  };

  const events = [];
  const relics = new Set(run.relics);

  // Combat-start relic hooks
  if (relics.has('barnacle_bell')) {
    combat.playerStatuses.barnacles += 3;
    combat.playerBlock += 5;
    events.push({ kind: 'block', target: 'player', amount: 5, label: 'Barnacle Bell' });
  }
  if (relics.has('brass_sextant')) {
    combat.tide = clampTide(combat.tide + 1);
    events.push({ kind: 'tide', value: combat.tide, delta: 1, label: 'Brass Sextant' });
  }

  startPlayerTurn(combat, run, rng, events);
  return { combat, events };
}

export function getAliveEnemies(combat) {
  return combat.enemies.filter((e) => e.alive && e.hp > 0);
}

export function ensureValidTarget(combat) {
  const alive = getAliveEnemies(combat);
  if (alive.length === 0) {
    combat.selectedEnemyUid = null;
    return null;
  }
  const current = alive.find((e) => e.uid === combat.selectedEnemyUid);
  if (current) return current;
  combat.selectedEnemyUid = alive[0].uid;
  return alive[0];
}

export function computeCardDamagePreview(combat, card, targetEnemy = null) {
  let base = card.damage || 0;
  if (card.damageFromBlock) {
    base = combat.playerBlock + computeCardBlockPreview(combat, card);
  }
  if (card.comboDamage && combat.cardsPlayedThisTurn >= 2) {
    base = card.comboDamage;
  }
  if (card.surgeScale && combat.tide > 0) {
    base += card.surgeScale * combat.tide;
  }
  if (base <= 0) return 0;

  let total = base + (combat.playerStatuses.tailwind || 0);
  if (combat.tide > 0) {
    total += combat.tide * 2;
  }
  if ((combat.playerStatuses.rust || 0) > 0) {
    total = Math.floor(total * 0.75);
  }
  if (targetEnemy && (targetEnemy.statuses.brine || 0) > 0) {
    total = Math.floor(total * 1.5);
  }
  return Math.max(1, total);
}

export function computeCardBlockPreview(combat, card, extraBlock = 0) {
  const base = (card.block || 0) + extraBlock;
  if (base <= 0) return 0;
  const ebbBonus = combat.tide < 0 ? Math.abs(combat.tide) * 2 : 0;
  return base + ebbBonus;
}

export function drawCards(combat, count, rng, events = []) {
  for (let i = 0; i < count; i += 1) {
    if (combat.hand.length >= PLAYER_DEFAULTS.maxHandSize) break;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'shuffle' });
    }
    const drawn = combat.drawPile.pop();
    if (drawn) {
      combat.hand.push(drawn);
      events.push({ kind: 'draw', cardUid: drawn.uid });
    }
  }
}

export function shiftTide(combat, run, delta, rng, events) {
  if (!delta) return;
  const prev = combat.tide;
  combat.tide = clampTide(combat.tide + delta);
  const actual = combat.tide - prev;
  events.push({ kind: 'tide', value: combat.tide, delta: actual });

  const relics = new Set(run.relics);
  if (actual < 0 && relics.has('copper_rudder')) {
    combat.playerBlock += 3;
    events.push({ kind: 'block', target: 'player', amount: 3, label: 'Copper Rudder' });
  }
  if (combat.tide === TIDE_BOUNDS.max && !combat.tideLanternUsedThisTurn && relics.has('tide_lantern')) {
    combat.tideLanternUsedThisTurn = true;
    combat.wind += 1;
    events.push({ kind: 'wind', amount: 1, label: 'Tide Lantern' });
  }
  if (actual !== 0 && combat.playerStatuses.compass > 0) {
    const val = combat.playerStatuses.compass;
    combat.playerBlock += val;
    events.push({ kind: 'block', target: 'player', amount: val, label: 'Compass Bearing' });
    const alive = getAliveEnemies(combat);
    if (alive.length > 0) {
      const foe = rng.pick(alive);
      dealDamageToEnemy(combat, run, foe, val, rng, events, false);
    }
  }
}

function dealDamageToEnemy(combat, run, enemy, rawAmount, rng, events, isDirectAttack = true) {
  if (!enemy || !enemy.alive) return 0;
  let remaining = Math.max(0, rawAmount);
  let blocked = 0;
  if (enemy.block > 0) {
    blocked = Math.min(enemy.block, remaining);
    enemy.block -= blocked;
    remaining -= blocked;
  }
  if (remaining > 0) {
    enemy.hp = Math.max(0, enemy.hp - remaining);
  }
  enemy.hitFlash = 1;
  events.push({
    kind: 'damage',
    source: 'player',
    targetUid: enemy.uid,
    amount: remaining,
    blocked,
    total: rawAmount,
  });

  if (isDirectAttack && (enemy.statuses.barnacles || 0) > 0) {
    applyDamageToPlayer(combat, run, enemy.statuses.barnacles, events, 'Barnacles');
  }

  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    events.push({ kind: 'enemy_death', targetUid: enemy.uid, name: enemy.name });
    if (run.relics.includes('kraken_tooth')) {
      combat.wind += 1;
      drawCards(combat, 1, rng, events);
      events.push({ kind: 'wind', amount: 1, label: 'Kraken Tooth' });
    }
  }
  return remaining;
}

function applyDamageToPlayer(combat, run, amount, events, label = '') {
  let remaining = Math.max(0, amount);
  let blocked = 0;
  if (combat.playerBlock > 0) {
    blocked = Math.min(combat.playerBlock, remaining);
    combat.playerBlock -= blocked;
    remaining -= blocked;
  }
  if (remaining > 0) {
    run.hp = Math.max(0, run.hp - remaining);
  }
  events.push({
    kind: 'player_hit',
    amount: remaining,
    blocked,
    label,
  });
  if (run.hp <= 0) {
    combat.phase = 'defeat';
    events.push({ kind: 'defeat' });
  }
}

function applyStatusToEnemy(enemy, statusKey, amount, run, events) {
  if (!enemy || !enemy.alive || !amount) return;
  enemy.statuses[statusKey] = (enemy.statuses[statusKey] || 0) + amount;
  events.push({ kind: 'status', targetUid: enemy.uid, status: statusKey, amount });
  if (statusKey === 'brine' && run.relics.includes('salt_cask')) {
    enemy.statuses.bilge = (enemy.statuses.bilge || 0) + 2;
    events.push({ kind: 'status', targetUid: enemy.uid, status: 'bilge', amount: 2 });
  }
}

export function canPlayCard(combat, card) {
  if (combat.phase !== 'player') return false;
  return combat.wind >= card.cost;
}

export function playCard(combat, run, cardUid, targetEnemyUid, rng) {
  const events = [];
  if (combat.phase !== 'player') return { ok: false, reason: 'Not your turn.', events };
  const idx = combat.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return { ok: false, reason: 'Card not in hand.', events };
  const card = combat.hand[idx];
  if (combat.wind < card.cost) return { ok: false, reason: 'Not enough Wind.', events };

  let targetEnemy = null;
  if (card.target === CARD_TARGETS.ENEMY) {
    const alive = getAliveEnemies(combat);
    targetEnemy = alive.find((e) => e.uid === targetEnemyUid) ?? ensureValidTarget(combat);
    if (!targetEnemy) return { ok: false, reason: 'No valid enemy.', events };
    combat.selectedEnemyUid = targetEnemy.uid;
  }

  // Spend Wind & remove card from hand
  combat.wind -= card.cost;
  combat.hand.splice(idx, 1);
  combat.cardsPlayedThisTurn += 1;
  events.push({ kind: 'play_card', card, targetUid: targetEnemy?.uid ?? null });

  const isSurge = combat.tide > 0;
  const isEbb = combat.tide < 0;

  // Gain Block
  if (card.block) {
    const extra = isEbb && card.ebbBonusBlock ? card.ebbBonusBlock : 0;
    const blockAmt = computeCardBlockPreview(combat, card, extra);
    combat.playerBlock += blockAmt;
    events.push({ kind: 'block', target: 'player', amount: blockAmt });
  }
  if (isSurge && card.surgeBlock) {
    const bonus = computeCardBlockPreview(combat, { block: card.surgeBlock });
    combat.playerBlock += bonus;
    events.push({ kind: 'block', target: 'player', amount: bonus, label: 'SURGE' });
  }
  if (isEbb && card.ebbBlock) {
    const bonus = computeCardBlockPreview(combat, { block: card.ebbBlock });
    combat.playerBlock += bonus;
    events.push({ kind: 'block', target: 'player', amount: bonus, label: 'EBB' });
  }

  // Heal
  if (card.heal) {
    const healed = Math.min(run.maxHp - run.hp, card.heal);
    run.hp += healed;
    events.push({ kind: 'heal', amount: healed });
  }

  // Player buffs / powers
  if (card.barnacles) {
    combat.playerStatuses.barnacles += card.barnacles;
    events.push({ kind: 'player_status', status: 'barnacles', amount: card.barnacles });
  }
  if (isEbb && card.ebbBarnacles) {
    combat.playerStatuses.barnacles += card.ebbBarnacles;
    events.push({ kind: 'player_status', status: 'barnacles', amount: card.ebbBarnacles });
  }
  if (card.tailwind) {
    combat.playerStatuses.tailwind += card.tailwind;
    events.push({ kind: 'player_status', status: 'tailwind', amount: card.tailwind });
  }
  if (card.keelplate) {
    combat.playerStatuses.keelplate += card.keelplate;
    events.push({ kind: 'player_status', status: 'keelplate', amount: card.keelplate });
  }
  if (card.compassPower) {
    combat.playerStatuses.compass += card.compassPower;
    events.push({ kind: 'player_status', status: 'compass', amount: card.compassPower });
  }

  // Damage dealing
  if (card.type === CARD_TYPES.ATTACK) {
    combat.attacksPlayedThisCombat += 1;
    const hits = card.hits || 1;
    if (card.target === CARD_TARGETS.ALL_ENEMIES) {
      for (let h = 0; h < hits; h += 1) {
        for (const foe of getAliveEnemies(combat)) {
          const dmg = computeCardDamagePreview(combat, card, foe);
          events.push({ kind: 'cannon', targetUid: foe.uid });
          dealDamageToEnemy(combat, run, foe, dmg, rng, events, true);
        }
      }
    } else if (targetEnemy) {
      const targetHadBrine = (targetEnemy.statuses.brine || 0) > 0;
      for (let h = 0; h < hits; h += 1) {
        if (!targetEnemy.alive) break;
        const dmg = computeCardDamagePreview(combat, card, targetEnemy);
        events.push({ kind: 'cannon', targetUid: targetEnemy.uid });
        dealDamageToEnemy(combat, run, targetEnemy, dmg, rng, events, true);
      }
      if (card.brineWind && targetHadBrine) {
        combat.wind += card.brineWind;
        events.push({ kind: 'wind', amount: card.brineWind, label: 'Brine Bonus' });
      }
    }

    // Stormglass Vial relic trigger (every 3rd attack)
    if (run.relics.includes('stormglass_vial') && combat.attacksPlayedThisCombat % 3 === 0) {
      for (const foe of getAliveEnemies(combat)) {
        dealDamageToEnemy(combat, run, foe, 5, rng, events, false);
      }
      events.push({ kind: 'banner', text: 'Stormglass Vial: 5 Lightning to ALL!' });
    }
  }

  // Debuffs on enemy/all
  const debuffTargets =
    card.target === CARD_TARGETS.ALL_ENEMIES
      ? getAliveEnemies(combat)
      : targetEnemy && targetEnemy.alive
        ? [targetEnemy]
        : [];
  for (const foe of debuffTargets) {
    if (card.brine) applyStatusToEnemy(foe, 'brine', card.brine, run, events);
    if (card.rust) applyStatusToEnemy(foe, 'rust', card.rust, run, events);
    if (isEbb && card.ebbRust) applyStatusToEnemy(foe, 'rust', card.ebbRust, run, events);
    if (card.bilge) applyStatusToEnemy(foe, 'bilge', card.bilge, run, events);
  }

  // Wind gain
  if (card.gainWind) {
    combat.wind += card.gainWind;
    events.push({ kind: 'wind', amount: card.gainWind });
  }
  if (isSurge && card.surgeWind) {
    combat.wind += card.surgeWind;
    events.push({ kind: 'wind', amount: card.surgeWind, label: 'SURGE' });
  }

  // Tide shift / invert
  if (card.invertTide) {
    const nextTide = combat.tide === 0 ? 1 : -combat.tide;
    shiftTide(combat, run, nextTide - combat.tide, rng, events);
  } else if (card.tideShift) {
    shiftTide(combat, run, card.tideShift, rng, events);
  }

  // Draw cards
  let totalDraw = card.draw || 0;
  if (isSurge && card.surgeDraw) totalDraw += card.surgeDraw;
  if (!combat.firstCardPlayedThisCombat) {
    combat.firstCardPlayedThisCombat = true;
    if (run.relics.includes('spyglass_lens')) {
      totalDraw += 1;
      events.push({ kind: 'banner', text: 'Spyglass Lens: Draw 1' });
    }
  }
  if (totalDraw > 0) {
    drawCards(combat, totalDraw, rng, events);
  }

  // Send card to exhaust (sunk) or discard
  if (card.exhaust || card.type === CARD_TYPES.POWER) {
    combat.exhaustPile.push(card);
  } else {
    combat.discardPile.push(card);
  }

  ensureValidTarget(combat);
  if (getAliveEnemies(combat).length === 0 && combat.phase !== 'defeat') {
    combat.phase = 'victory';
    events.push({ kind: 'victory' });
  }

  return { ok: true, events };
}

export function startPlayerTurn(combat, run, rng, events = []) {
  combat.turn += 1;
  combat.phase = 'player';
  combat.wind = combat.maxWind;
  combat.cardsPlayedThisTurn = 0;
  combat.tideLanternUsedThisTurn = false;

  // Retain block with Coral Anchor, else reset to 0
  if (run.relics.includes('coral_anchor')) {
    combat.playerBlock = Math.min(combat.playerBlock, 8);
  } else {
    combat.playerBlock = 0;
  }

  // Keelplate passive block
  if (combat.playerStatuses.keelplate > 0) {
    combat.playerBlock += combat.playerStatuses.keelplate;
    events.push({ kind: 'block', target: 'player', amount: combat.playerStatuses.keelplate, label: 'Keelplate' });
  }

  // Decay player debuffs at start of turn
  if (combat.playerStatuses.brine > 0) combat.playerStatuses.brine -= 1;
  if (combat.playerStatuses.rust > 0) combat.playerStatuses.rust -= 1;

  const extraTurn1Draw = combat.turn === 1 && run.relics.includes('brass_sextant') ? 1 : 0;
  drawCards(combat, PLAYER_DEFAULTS.baseDraw + extraTurn1Draw, rng, events);
  ensureValidTarget(combat);
  events.push({ kind: 'turn_start', turn: combat.turn });
  return events;
}

export function endPlayerTurn(combat, run, rng) {
  const events = [];
  if (combat.phase !== 'player') return events;
  combat.phase = 'enemy';

  // Discard remaining hand
  while (combat.hand.length > 0) {
    combat.discardPile.push(combat.hand.pop());
  }
  events.push({ kind: 'turn_end', turn: combat.turn });

  // Enemy turn resolution
  for (const enemy of getAliveEnemies(combat)) {
    enemy.block = 0;

    // Bilge tick before enemy acts
    if (enemy.statuses.bilge > 0) {
      const leak = enemy.statuses.bilge;
      enemy.hp = Math.max(0, enemy.hp - leak);
      enemy.statuses.bilge -= 1;
      events.push({ kind: 'bilge_tick', targetUid: enemy.uid, amount: leak });
      if (enemy.hp <= 0) {
        enemy.alive = false;
        events.push({ kind: 'enemy_death', targetUid: enemy.uid, name: enemy.name });
        continue;
      }
    }

    const intent = enemy.intent;
    if (intent.block) {
      enemy.block += intent.block;
      events.push({ kind: 'enemy_block', targetUid: enemy.uid, amount: intent.block });
    }
    if (intent.tailwind) {
      enemy.statuses.tailwind += intent.tailwind;
      events.push({ kind: 'status', targetUid: enemy.uid, status: 'tailwind', amount: intent.tailwind });
    }
    if (intent.barnacles) {
      enemy.statuses.barnacles += intent.barnacles;
      events.push({ kind: 'status', targetUid: enemy.uid, status: 'barnacles', amount: intent.barnacles });
    }
    if (intent.damage) {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h += 1) {
        if (combat.phase === 'defeat') break;
        const dmg = computeEnemyIntentDamage(enemy, combat.playerStatuses);
        enemy.lungeOffset = 1;
        events.push({ kind: 'enemy_attack', sourceUid: enemy.uid, amount: dmg });
        applyDamageToPlayer(combat, run, dmg, events, enemy.name);
        if (combat.playerStatuses.barnacles > 0 && enemy.alive) {
          dealDamageToEnemy(combat, run, enemy, combat.playerStatuses.barnacles, rng, events, false);
        }
      }
    }
    if (combat.phase === 'defeat') break;

    if (intent.brine) {
      combat.playerStatuses.brine += intent.brine;
      events.push({ kind: 'player_status', status: 'brine', amount: intent.brine });
    }
    if (intent.rust) {
      combat.playerStatuses.rust += intent.rust;
      events.push({ kind: 'player_status', status: 'rust', amount: intent.rust });
    }
    if (intent.tideShift) {
      shiftTide(combat, run, intent.tideShift, rng, events);
    }

    // Decay enemy debuffs
    if (enemy.statuses.brine > 0) enemy.statuses.brine -= 1;
    if (enemy.statuses.rust > 0) enemy.statuses.rust -= 1;

    if (enemy.alive) {
      advanceEnemyIntent(enemy);
    }
  }

  if (combat.phase === 'defeat') return events;
  if (getAliveEnemies(combat).length === 0) {
    combat.phase = 'victory';
    events.push({ kind: 'victory' });
    return events;
  }

  startPlayerTurn(combat, run, rng, events);
  return events;
}
