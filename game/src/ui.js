// DOM UI builder and view controller for HUD, fanned cards, enemy intents, spoils draft, and rooms.
import { CARD_TARGETS, STATUS_INFO, TIDE_LEVELS } from './config.js';
import { getCardText } from './cards.js';
import { getCardArtSvg } from './card-art.js';
import { canPlayCard, computeCardBlockPreview, computeCardDamagePreview } from './combat.js';
import { computeEnemyIntentDamage } from './enemies.js';
import { getRelic } from './relics.js';

function formatCardDescription(card, combat, targetEnemy) {
  let text = getCardText(card);
  if (combat) {
    if (card.damage || card.damageFromBlock || card.comboDamage || card.surgeScale) {
      const liveDmg = computeCardDamagePreview(combat, card, targetEnemy);
      const baseDmg = card.damage || 0;
      const boosted = liveDmg > baseDmg ? ' class="boosted"' : '';
      if (card.hits && card.hits > 1) {
        text = text.replace(`${card.damage}×${card.hits}`, `<strong${boosted}>${liveDmg}×${card.hits}</strong>`);
      } else if (card.damageFromBlock) {
        text = `${text} (<strong class="boosted">${liveDmg} dmg</strong>)`;
      } else if (baseDmg > 0) {
        text = text.replace(`Deal ${baseDmg}`, `Deal <strong${boosted}>${liveDmg}</strong>`);
      }
    }
    if (card.block) {
      const liveBlock = computeCardBlockPreview(combat, card);
      const boosted = liveBlock > card.block ? ' class="boosted"' : '';
      text = text.replace(`Gain ${card.block} Hull`, `Gain <strong${boosted}>${liveBlock}</strong> Hull`);
    }
  }
  text = text
    .replace(/SURGE:/g, '<strong class="surge-tag">SURGE:</strong>')
    .replace(/EBB:/g, '<strong class="ebb-tag">EBB:</strong>');
  return text;
}

export function buildCardElement(card, options = {}) {
  const {
    combat = null,
    targetEnemy = null,
    hotkey = null,
    armed = false,
    showRarity = false,
    onClick = null,
    onHover = null,
  } = options;

  const playable = combat ? canPlayCard(combat, card) : true;
  const el = document.createElement('div');
  el.className = `game-card type-${card.type} ${playable ? 'playable' : 'unplayable'} ${armed ? 'armed' : ''}`;
  el.dataset.cardUid = card.uid;

  const costBadge = document.createElement('div');
  costBadge.className = 'card-cost';
  costBadge.textContent = String(card.cost);
  el.appendChild(costBadge);

  if (hotkey !== null) {
    const keySpan = document.createElement('span');
    keySpan.className = 'card-hotkey';
    keySpan.textContent = `[${hotkey}]`;
    el.appendChild(keySpan);
  }

  const title = document.createElement('div');
  title.className = `card-title ${card.upgraded ? 'upgraded' : ''}`;
  title.textContent = card.displayName || card.name;
  el.appendChild(title);

  const art = document.createElement('div');
  art.className = 'card-art-frame';
  art.innerHTML = getCardArtSvg(card.art);
  el.appendChild(art);

  const pill = document.createElement('div');
  pill.className = 'card-type-pill';
  pill.textContent = card.type;
  el.appendChild(pill);

  const desc = document.createElement('div');
  desc.className = 'card-desc';
  const descInner = document.createElement('span');
  descInner.className = 'card-desc-inner';
  descInner.innerHTML = formatCardDescription(card, combat, targetEnemy);
  desc.appendChild(descInner);
  el.appendChild(desc);

  if (showRarity) {
    const rar = document.createElement('div');
    rar.className = `rarity-ribbon rarity-${card.rarity}`;
    rar.textContent = `${card.rarity.toUpperCase()} CARD`;
    el.appendChild(rar);
  }

  if (onClick) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick(card, el);
    });
  }
  if (onHover) {
    el.addEventListener('mouseenter', () => onHover(card, el, true));
    el.addEventListener('mouseleave', () => onHover(card, el, false));
  }

  return el;
}

function renderStatusChips(container, statuses) {
  container.innerHTML = '';
  for (const [key, val] of Object.entries(statuses)) {
    if (!val || val <= 0) continue;
    const info = STATUS_INFO[key];
    if (!info) continue;
    const chip = document.createElement('span');
    chip.className = 'status-chip';
    chip.style.borderColor = info.color;
    chip.title = `${info.name} (${val}): ${info.desc}`;
    chip.textContent = `${info.icon} ${info.name} ${val}`;
    container.appendChild(chip);
  }
}

export function createGameUI() {
  const els = {
    topBar: document.getElementById('top-bar'),
    hudHp: document.getElementById('hud-hp'),
    hudGold: document.getElementById('hud-gold'),
    hudStop: document.getElementById('hud-stop'),
    hudRelics: document.getElementById('hud-relics'),
    hudDeckCount: document.getElementById('hud-deck-count'),
    screenTitle: document.getElementById('screen-title'),
    screenMap: document.getElementById('screen-map'),
    screenCombat: document.getElementById('screen-combat'),
    screenRewards: document.getElementById('screen-rewards'),
    screenRoom: document.getElementById('screen-room'),
    screenEnd: document.getElementById('screen-end'),
    modalDeck: document.getElementById('modal-deck'),
    modalHelp: document.getElementById('modal-help'),
    tideBar: document.getElementById('tide-bar'),
    tideLabel: document.getElementById('tide-label'),
    tideBonus: document.getElementById('tide-bonus'),
    combatBanner: document.getElementById('combat-banner'),
    playerBlockBadge: document.getElementById('player-block-badge'),
    playerHpFill: document.getElementById('player-hp-fill'),
    playerHpText: document.getElementById('player-hp-text'),
    playerStatuses: document.getElementById('player-statuses'),
    enemyPlates: document.getElementById('enemy-plates'),
    windValue: document.getElementById('wind-value'),
    drawCount: document.getElementById('draw-count'),
    discardCount: document.getElementById('discard-count'),
    exhaustCount: document.getElementById('exhaust-count'),
    btnExhaust: document.getElementById('btn-exhaust-pile'),
    handFan: document.getElementById('hand-fan'),
    btnEndTurn: document.getElementById('btn-end-turn'),
    rewardsRibbon: document.getElementById('rewards-ribbon'),
    rewardsTitle: document.getElementById('rewards-title'),
    rewardsLootBar: document.getElementById('rewards-loot-bar'),
    draftCardsRow: document.getElementById('draft-cards-row'),
    roomModalBody: document.getElementById('room-modal-body'),
    endModalBody: document.getElementById('end-modal-body'),
    deckModalTitle: document.getElementById('deck-modal-title'),
    deckModalGrid: document.getElementById('deck-modal-grid'),
    mapHoverBox: document.getElementById('map-hover-box'),
    mapStatusNote: document.getElementById('map-status-note'),
    btnMute: document.getElementById('btn-mute'),
  };

  let bannerTimer = null;

  function showScreen(mode) {
    els.topBar.classList.toggle('hidden', mode === 'TITLE');
    els.screenTitle.classList.toggle('hidden', mode !== 'TITLE');
    els.screenMap.classList.toggle('hidden', mode !== 'MAP');
    els.screenCombat.classList.toggle('hidden', mode !== 'COMBAT');
    els.screenRewards.classList.toggle('hidden', mode !== 'REWARDS');
    els.screenRoom.classList.toggle('hidden', mode !== 'ROOM');
    els.screenEnd.classList.toggle('hidden', mode !== 'END');
  }

  function showBanner(text, ms = 2000) {
    els.combatBanner.textContent = text;
    els.combatBanner.classList.remove('hidden');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      els.combatBanner.classList.add('hidden');
    }, ms);
  }

  function renderTopHud(run, currentNode) {
    els.hudHp.textContent = `${run.hp} / ${run.maxHp}`;
    els.hudGold.textContent = String(run.gold);
    els.hudDeckCount.textContent = String(run.deck.length);
    const stopNum = currentNode ? currentNode.row + 1 : 1;
    const region = currentNode ? currentNode.region.toUpperCase() : 'SALT SHOALS';
    els.hudStop.textContent = `STOP ${stopNum} / ${run.map.totalTiers} · ${region}`;

    els.hudRelics.innerHTML = '';
    for (const relicId of run.relics) {
      const relic = getRelic(relicId);
      if (!relic) continue;
      const chip = document.createElement('span');
      chip.className = 'relic-chip';
      chip.title = `${relic.name}: ${relic.desc}`;
      chip.textContent = `${relic.icon} ${relic.name}`;
      els.hudRelics.appendChild(chip);
    }
  }

  function renderCombatHud(combat, run, layout, handlers) {
    // Tide gauge
    const tideMeta = TIDE_LEVELS[combat.tide] || TIDE_LEVELS[0];
    els.tideLabel.textContent = tideMeta.label;
    els.tideBonus.textContent = tideMeta.bonusText;
    els.tideBar.querySelectorAll('.tide-step').forEach((step) => {
      const val = Number(step.dataset.tide);
      step.classList.remove('active-ebb', 'active-slack', 'active-surge');
      if (val === combat.tide) {
        step.classList.add(val < 0 ? 'active-ebb' : val > 0 ? 'active-surge' : 'active-slack');
      }
    });

    // Player plate
    const hpPct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
    els.playerHpFill.style.width = `${hpPct}%`;
    els.playerHpText.textContent = `${run.hp} / ${run.maxHp}`;
    if (combat.playerBlock > 0) {
      els.playerBlockBadge.textContent = `🛡 ${combat.playerBlock}`;
      els.playerBlockBadge.classList.remove('hidden');
    } else {
      els.playerBlockBadge.classList.add('hidden');
    }
    renderStatusChips(els.playerStatuses, combat.playerStatuses);

    // Wind + piles
    els.windValue.textContent = `${combat.wind}/${combat.maxWind}`;
    els.drawCount.textContent = String(combat.drawPile.length);
    els.discardCount.textContent = String(combat.discardPile.length);
    els.exhaustCount.textContent = String(combat.exhaustPile.length);
    els.btnExhaust.classList.toggle('hidden', combat.exhaustPile.length === 0);
    els.btnEndTurn.disabled = combat.phase !== 'player';

    // Enemy intent & stat plates positioned directly around canvas enemy coordinates
    els.enemyPlates.innerHTML = '';
    const canvasRect = layout.canvasRect;
    const scaleX = canvasRect.width / 1280;
    const scaleY = canvasRect.height / 800;

    for (const slot of layout.enemySlots) {
      const foe = slot.enemy;
      if (!foe.alive) continue;
      const anchor = document.createElement('div');
      anchor.className = `enemy-anchor ${foe.uid === combat.selectedEnemyUid ? 'selected' : ''} ${foe.isBoss ? 'boss-anchor' : ''}`;
      anchor.style.left = `${slot.x * scaleX}px`;
      anchor.style.top = `${Math.max(58, (slot.y - (foe.isBoss ? 255 : 196)) * scaleY)}px`;

      // Intent pill
      const intent = foe.intent;
      const pill = document.createElement('div');
      const isDefendOnly = !intent.damage && (intent.block || intent.tailwind || intent.barnacles);
      const isDebuffOnly = !intent.damage && !isDefendOnly;
      pill.className = `enemy-intent-pill ${isDefendOnly ? 'intent-defend' : isDebuffOnly ? 'intent-debuff' : ''}`;

      const dmg = computeEnemyIntentDamage(foe, combat.playerStatuses);
      const parts = [];
      if (intent.damage) {
        parts.push(intent.hits && intent.hits > 1 ? `⚔ ${dmg}×${intent.hits}` : `⚔ ${dmg}`);
      }
      if (intent.block) parts.push(`🛡 +${intent.block}`);
      if (intent.brine) parts.push(`💧 Brine`);
      if (intent.rust) parts.push(`⚙ Rust`);
      if (intent.tideShift) parts.push(`🌊 Tide ${intent.tideShift}`);
      if (intent.tailwind) parts.push(`⚑ +${intent.tailwind}`);

      pill.innerHTML = `<span class="intent-main">${parts.join(' · ')}</span><span class="intent-sub">${intent.label}</span>`;
      anchor.appendChild(pill);

      // Spacer so the ship/monster illustration shines cleanly between intent and nameplate!
      const spacer = document.createElement('div');
      spacer.style.height = `${(foe.isBoss ? 186 : 138) * scaleY}px`;
      anchor.appendChild(spacer);

      // Enemy stat card below ship
      const card = document.createElement('div');
      card.className = 'enemy-stat-card';
      const foePct = Math.max(0, Math.min(100, (foe.hp / foe.maxHp) * 100));
      const crown = foe.isBoss ? '♛ ' : foe.isElite ? '☠ ' : '';
      card.innerHTML = `
        <div class="unit-header">
          <span class="unit-name">${crown}${foe.name}</span>
          ${foe.block > 0 ? `<span class="block-badge">🛡 ${foe.block}</span>` : ''}
        </div>
        <div class="hp-bar-track">
          <div class="hp-bar-fill" style="width:${foePct}%"></div>
          <span class="hp-bar-text">${foe.hp} / ${foe.maxHp}</span>
        </div>
      `;
      const statusesEl = document.createElement('div');
      statusesEl.className = 'status-row';
      renderStatusChips(statusesEl, foe.statuses);
      card.appendChild(statusesEl);
      anchor.appendChild(card);

      anchor.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onSelectEnemy(foe.uid);
      });
      els.enemyPlates.appendChild(anchor);
    }

    // Fanned hand of cards
    els.handFan.innerHTML = '';
    els.handFan.classList.toggle('crowded', combat.hand.length >= 6);
    const selectedFoe = combat.enemies.find((e) => e.uid === combat.selectedEnemyUid && e.alive) ?? null;
    const total = combat.hand.length;
    combat.hand.forEach((card, index) => {
      const cardEl = buildCardElement(card, {
        combat,
        targetEnemy: selectedFoe,
        hotkey: index < 9 ? index + 1 : null,
        armed: handlers.armedCardUid === card.uid,
        onClick: (c, el) => handlers.onCardClick(c, el),
        onHover: (c, el, entered) => handlers.onCardHover(c, el, entered),
      });
      const offset = index - (total - 1) / 2;
      const angle = offset * (total > 6 ? 2.2 : 3.4);
      const liftY = Math.abs(offset) * 5;
      cardEl.style.transform = `translateY(${liftY}px) rotate(${angle}deg)`;
      els.handFan.appendChild(cardEl);
    });
  }

  function renderRewards(rewards, onPickCard, onClaimRelic) {
    els.rewardsRibbon.textContent = rewards.isElite ? 'REEF TERROR VANQUISHED' : 'VICTORY AT SEA';
    els.rewardsTitle.textContent = 'Spoils of the Engagement';
    els.rewardsLootBar.innerHTML = '';

    const goldChip = document.createElement('div');
    goldChip.className = 'loot-chip';
    goldChip.innerHTML = `<span class="coin-dot">G</span> +${rewards.gold} Doubloons Collected`;
    els.rewardsLootBar.appendChild(goldChip);

    if (rewards.relic && !rewards.relicClaimed) {
      const relicBtn = document.createElement('button');
      relicBtn.className = 'primary-btn small-btn';
      relicBtn.textContent = `Claim Relic: ${rewards.relic.icon} ${rewards.relic.name}`;
      relicBtn.title = rewards.relic.desc;
      relicBtn.addEventListener('click', () => onClaimRelic());
      els.rewardsLootBar.appendChild(relicBtn);
    } else if (rewards.relic && rewards.relicClaimed) {
      const claimed = document.createElement('div');
      claimed.className = 'loot-chip';
      claimed.textContent = `${rewards.relic.icon} ${rewards.relic.name} Claimed!`;
      els.rewardsLootBar.appendChild(claimed);
    }

    els.draftCardsRow.innerHTML = '';
    for (const card of rewards.cards) {
      const cardEl = buildCardElement(card, {
        showRarity: true,
        onClick: () => onPickCard(card),
      });
      els.draftCardsRow.appendChild(cardEl);
    }
  }

  function renderDeckModal(title, cards) {
    els.deckModalTitle.textContent = `${title} (${cards.length})`;
    els.deckModalGrid.innerHTML = '';
    for (const card of cards) {
      els.deckModalGrid.appendChild(buildCardElement(card, { showRarity: true }));
    }
    els.modalDeck.classList.remove('hidden');
  }

  return {
    els,
    showScreen,
    showBanner,
    renderTopHud,
    renderCombatHud,
    renderRewards,
    renderDeckModal,
  };
}
