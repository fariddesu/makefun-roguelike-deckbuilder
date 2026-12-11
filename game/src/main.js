// Top-level TIDECRAFT game state machine, animation loop, room workflows, input handling, and shot staging.
import { CARD_TARGETS, NODE_META, NODE_TYPES, PLAYER_DEFAULTS } from './config.js';
import { createRng } from './random.js';
import { createCardInstance, createStarterDeck, rollCardChoices, upgradeCardInstance } from './cards.js';
import { rollUnownedRelic } from './relics.js';
import { rollEncounter } from './enemies.js';
import { generateArchipelagoMap, getNodeById, getSelectableNodeIds, markNodeCleared, markNodeVisited } from './map.js';
import { canPlayCard, createCombatState, endPlayerTurn, ensureValidTarget, getAliveEnemies, playCard } from './combat.js';
import { createHarborShop, rollAtollEvent } from './events.js';
import { createSoundEngine } from './audio.js';
import { createSeascapeRenderer } from './seascape.js';
import { createMapChartRenderer } from './map-render.js';
import { buildCardElement, createGameUI } from './ui.js';

const seascapeCanvas = document.getElementById('seascape-canvas');
const mapCanvas = document.getElementById('map-canvas');
const sound = createSoundEngine();
const seascape = createSeascapeRenderer(seascapeCanvas);
const mapRenderer = createMapChartRenderer(mapCanvas);
const ui = createGameUI();

const state = {
  screen: 'TITLE', // TITLE | MAP | COMBAT | REWARDS | ROOM | END
  run: null,
  combat: null,
  rewards: null,
  room: null,
  armedCardUid: null,
  hoveredCardUid: null,
  hoveredCardRect: null,
  hoveredMapNodeId: null,
  mapHitList: [],
  lastLayout: null,
  elapsed: 0,
};

function startNewRun(seed = Date.now() % 100000) {
  const rng = createRng(seed);
  const map = generateArchipelagoMap(rng);
  state.run = {
    seed,
    rng,
    map,
    hp: PLAYER_DEFAULTS.maxHp,
    maxHp: PLAYER_DEFAULTS.maxHp,
    gold: PLAYER_DEFAULTS.startingGold,
    deck: createStarterDeck(),
    relics: ['brass_sextant'],
    seenEvents: [],
    combatsWon: 0,
    cardsPlayed: 0,
    currentNodeId: null,
    victory: false,
  };
  state.combat = null;
  state.armedCardUid = null;
  openMapScreen();
}

function openMapScreen() {
  state.screen = 'MAP';
  state.combat = null;
  state.armedCardUid = null;
  const currentNode = getNodeById(state.run.map, state.run.currentNodeId);
  ui.renderTopHud(state.run, currentNode);
  ui.showScreen('MAP');
  const selectable = getSelectableNodeIds(state.run.map);
  ui.els.mapStatusNote.textContent =
    selectable.size === 1
      ? 'The Salt Sovereign awaits at the northern maelstrom. Prepare for the final clash!'
      : 'Select a glowing stop on the chart to sail northward through the Salt Archipelago.';
}

function enterNode(nodeId) {
  const { run } = state;
  const node = getNodeById(run.map, nodeId);
  if (!node) return;
  markNodeVisited(run.map, nodeId);
  run.currentNodeId = nodeId;
  ui.renderTopHud(run, node);

  if (node.type === NODE_TYPES.COMBAT || node.type === NODE_TYPES.ELITE || node.type === NODE_TYPES.BOSS) {
    startCombatAtNode(node);
  } else if (node.type === NODE_TYPES.EVENT) {
    openEventRoom(node);
  } else if (node.type === NODE_TYPES.SHOP) {
    openShopRoom(node);
  } else if (node.type === NODE_TYPES.CAMP) {
    openCampRoom(node);
  } else if (node.type === NODE_TYPES.TREASURE) {
    openTreasureRoom(node);
  }
}

function startCombatAtNode(node) {
  const { run } = state;
  const enemies = rollEncounter(node.type, node.row, run.rng);
  const { combat, events } = createCombatState(run, enemies, node.type, run.rng);
  state.combat = combat;
  state.screen = 'COMBAT';
  state.armedCardUid = null;
  state.hoveredCardUid = null;
  ui.showScreen('COMBAT');
  ui.renderTopHud(run, node);
  seascape.handleCombatEvents(events, combat);
  sound.playTurnBell();
  ui.showBanner(node.type === 'boss' ? '♛ BOSS: THE SALT SOVEREIGN!' : `Turn 1 — ${node.label}`);
  syncCombatUI();
}

function getAimState() {
  if (state.screen !== 'COMBAT' || !state.combat || !state.lastLayout) return null;
  const activeUid = state.armedCardUid || state.hoveredCardUid;
  if (!activeUid) return null;
  const card = state.combat.hand.find((c) => c.uid === activeUid);
  if (!card || !canPlayCard(state.combat, card) || card.target !== CARD_TARGETS.ENEMY) return null;
  const slot = state.lastLayout.enemySlots.find((s) => s.enemy.uid === state.combat.selectedEnemyUid && s.enemy.alive);
  if (!slot) return null;

  const rect = seascapeCanvas.getBoundingClientRect();
  let fromX = 640;
  let fromY = 620;
  if (state.hoveredCardRect && rect.width > 0) {
    fromX = ((state.hoveredCardRect.left + state.hoveredCardRect.width * 0.5 - rect.left) / rect.width) * 1280;
    fromY = ((state.hoveredCardRect.top - rect.top) / rect.height) * 800;
  }
  return { active: true, fromX, fromY, toX: slot.x, toY: slot.y - 26 };
}

function syncCombatUI() {
  if (!state.combat || state.screen !== 'COMBAT') return;
  const canvasRect = seascapeCanvas.getBoundingClientRect();
  const layout = seascape.getLayout(1280, 800, state.combat.enemies);
  layout.canvasRect = canvasRect;
  state.lastLayout = layout;
  const node = getNodeById(state.run.map, state.run.currentNodeId);
  ui.renderTopHud(state.run, node);
  ui.renderCombatHud(state.combat, state.run, layout, {
    armedCardUid: state.armedCardUid,
    onSelectEnemy: handleSelectEnemy,
    onCardClick: handleCardClick,
    onCardHover: handleCardHover,
  });
}

function playSoundForEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'cannon') sound.playCannon();
    else if (ev.kind === 'block') sound.playBlock();
    else if (ev.kind === 'tide') sound.playTideShift(ev.delta);
    else if (ev.kind === 'player_hit') sound.playEnemyHit();
    else if (ev.kind === 'victory') sound.playVictory();
  }
}

function executeCardPlay(card, targetUid) {
  const { combat, run } = state;
  const result = playCard(combat, run, card.uid, targetUid, run.rng);
  if (!result.ok) {
    ui.showBanner(result.reason, 1200);
    return;
  }
  run.cardsPlayed += 1;
  state.armedCardUid = null;
  state.hoveredCardUid = null;
  sound.playCardSnap();
  seascape.handleCombatEvents(result.events, combat);
  playSoundForEvents(result.events);

  const bannerEv = result.events.find((e) => e.kind === 'banner');
  if (bannerEv) ui.showBanner(bannerEv.text, 1600);

  if (combat.phase === 'victory') {
    handleCombatVictory();
    return;
  }
  if (combat.phase === 'defeat') {
    handleRunEnd(false);
    return;
  }
  syncCombatUI();
}

function handleCardClick(card, cardEl) {
  const { combat } = state;
  if (!combat || combat.phase !== 'player') return;
  if (!canPlayCard(combat, card)) {
    ui.showBanner('Not enough Wind for this card!', 1100);
    return;
  }
  const alive = getAliveEnemies(combat);
  if (card.target === CARD_TARGETS.ENEMY && alive.length > 1 && state.armedCardUid !== card.uid) {
    // First click arms targeting (or clicking again immediately fires at current target)
    state.armedCardUid = card.uid;
    state.hoveredCardRect = cardEl.getBoundingClientRect();
    ui.showBanner(`Aiming ${card.displayName} — click an enemy or click card again to fire!`, 1800);
    syncCombatUI();
    return;
  }
  executeCardPlay(card, combat.selectedEnemyUid);
}

function handleCardHover(card, cardEl, entered) {
  if (entered) {
    state.hoveredCardUid = card.uid;
    state.hoveredCardRect = cardEl.getBoundingClientRect();
  } else if (state.hoveredCardUid === card.uid) {
    state.hoveredCardUid = null;
    state.hoveredCardRect = null;
  }
}

function handleSelectEnemy(enemyUid) {
  const { combat } = state;
  if (!combat || combat.phase !== 'player') return;
  combat.selectedEnemyUid = enemyUid;
  if (state.armedCardUid) {
    const armed = combat.hand.find((c) => c.uid === state.armedCardUid);
    if (armed) {
      executeCardPlay(armed, enemyUid);
      return;
    }
  }
  syncCombatUI();
}

function handleEndTurn() {
  const { combat, run } = state;
  if (!combat || combat.phase !== 'player') return;
  state.armedCardUid = null;
  state.hoveredCardUid = null;
  const events = endPlayerTurn(combat, run, run.rng);
  seascape.handleCombatEvents(events, combat);
  playSoundForEvents(events);
  sound.playTurnBell();

  if (combat.phase === 'defeat') {
    handleRunEnd(false);
    return;
  }
  if (combat.phase === 'victory') {
    handleCombatVictory();
    return;
  }
  ui.showBanner(`Turn ${combat.turn} — Fresh Wind!`, 1300);
  syncCombatUI();
}

function handleCombatVictory() {
  const { run, combat } = state;
  run.combatsWon += 1;
  const node = getNodeById(run.map, run.currentNodeId);
  markNodeCleared(run.map, run.currentNodeId);

  if (run.relics.includes('gilded_compass')) {
    run.hp = Math.min(run.maxHp, run.hp + 4);
  }

  if (combat.nodeType === NODE_TYPES.BOSS) {
    handleRunEnd(true);
    return;
  }

  const isElite = combat.nodeType === NODE_TYPES.ELITE;
  const gold = (isElite ? 44 : 26) + run.rng.int(0, 10) + (run.relics.includes('gilded_compass') ? 16 : 0);
  run.gold += gold;
  sound.playCoin();

  const relic = isElite ? rollUnownedRelic(run.rng, run.relics) : null;
  state.rewards = {
    isElite,
    gold,
    relic,
    relicClaimed: false,
    cards: rollCardChoices(run.rng, 3, isElite),
  };
  state.screen = 'REWARDS';
  ui.renderTopHud(run, node);
  ui.showScreen('REWARDS');
  renderRewardsView();
}

function renderRewardsView() {
  const { rewards, run } = state;
  ui.renderRewards(
    rewards,
    (pickedCard) => {
      run.deck.push(pickedCard);
      sound.playCardSnap();
      openMapScreen();
    },
    () => {
      if (rewards.relic && !rewards.relicClaimed) {
        run.relics.push(rewards.relic.id);
        rewards.relicClaimed = true;
        sound.playCoin();
        ui.renderTopHud(run, getNodeById(run.map, run.currentNodeId));
        renderRewardsView();
      }
    }
  );
}

function openEventRoom(node) {
  const { run } = state;
  const event = rollAtollEvent(run.rng, run.seenEvents);
  run.seenEvents.push(event.id);
  state.screen = 'ROOM';
  ui.showScreen('ROOM');

  const body = ui.els.roomModalBody;
  body.innerHTML = `
    <div class="modal-ribbon">${event.badge}</div>
    <h2 class="modal-title">${event.title}</h2>
    <p class="modal-sub">${event.body}</p>
    <div class="choice-list" id="event-choices"></div>
  `;
  const list = body.querySelector('#event-choices');
  for (const choice of event.choices) {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.disabled = choice.canChoose ? !choice.canChoose(run) : false;
    btn.innerHTML = `<strong>${choice.label}</strong><span>${choice.detail}</span>`;
    btn.addEventListener('click', () => {
      const outcome = choice.apply(run, run.rng);
      markNodeCleared(run.map, node.id);
      ui.renderTopHud(run, node);
      sound.playCoin();
      body.innerHTML = `
        <div class="modal-ribbon">${event.badge}</div>
        <h2 class="modal-title">${event.title}</h2>
        <p class="modal-sub">${outcome}</p>
        <div class="modal-footer">
          <button class="primary-btn" id="btn-room-continue" type="button">Return to Sea Chart</button>
        </div>
      `;
      body.querySelector('#btn-room-continue').addEventListener('click', openMapScreen);
    });
    list.appendChild(btn);
  }
}

function openCampRoom(node) {
  const { run } = state;
  state.screen = 'ROOM';
  ui.showScreen('ROOM');
  const repairAmt = Math.min(run.maxHp - run.hp, 24);
  const body = ui.els.roomModalBody;

  const renderCampMain = () => {
    body.innerHTML = `
      <div class="modal-ribbon">DRIFTWOOD COVE</div>
      <h2 class="modal-title">Sheltered Anchorage</h2>
      <p class="modal-sub">Warm braziers flicker along the drydock sandbar. Choose one preparation before weighing anchor:</p>
      <div class="choice-list">
        <button class="choice-btn" id="camp-repair" type="button">
          <strong>🔨 Careen &amp; Repair Hull</strong>
          <span>Restore ${repairAmt} Hull HP (${run.hp} → ${run.hp + repairAmt} / ${run.maxHp})</span>
        </button>
        <button class="choice-btn" id="camp-upgrade" type="button">
          <strong>⚒ Temper a Card (+)</strong>
          <span>Pick any un-upgraded card in your deck to permanently upgrade its power</span>
        </button>
        <button class="choice-btn" id="camp-trim" type="button">
          <strong>⚓ Jettison Ballast</strong>
          <span>Remove a card from your deck so your combo draws faster</span>
        </button>
      </div>
    `;
    body.querySelector('#camp-repair').addEventListener('click', () => {
      run.hp = Math.min(run.maxHp, run.hp + 24);
      markNodeCleared(run.map, node.id);
      sound.playBlock();
      openMapScreen();
    });
    body.querySelector('#camp-upgrade').addEventListener('click', () => {
      const upgradable = run.deck.filter((c) => !c.upgraded);
      if (upgradable.length === 0) {
        markNodeCleared(run.map, node.id);
        openMapScreen();
        return;
      }
      body.innerHTML = `
        <div class="modal-ribbon">DRIFTWOOD COVE · TEMPER</div>
        <h2 class="modal-title">Choose a Card to Upgrade</h2>
        <div class="deck-modal-grid" id="camp-card-grid"></div>
        <div class="modal-footer"><button class="secondary-btn" id="camp-back" type="button">Back</button></div>
      `;
      const grid = body.querySelector('#camp-card-grid');
      for (const card of upgradable) {
        grid.appendChild(
          buildCardElement(card, {
            showRarity: true,
            onClick: () => {
              const idx = run.deck.findIndex((c) => c.uid === card.uid);
              if (idx !== -1) run.deck[idx] = upgradeCardInstance(card);
              markNodeCleared(run.map, node.id);
              sound.playCoin();
              openMapScreen();
            },
          })
        );
      }
      body.querySelector('#camp-back').addEventListener('click', renderCampMain);
    });
    body.querySelector('#camp-trim').addEventListener('click', () => {
      body.innerHTML = `
        <div class="modal-ribbon">DRIFTWOOD COVE · JETTISON</div>
        <h2 class="modal-title">Choose a Card to Remove</h2>
        <div class="deck-modal-grid" id="camp-trim-grid"></div>
        <div class="modal-footer"><button class="secondary-btn" id="camp-back" type="button">Back</button></div>
      `;
      const grid = body.querySelector('#camp-trim-grid');
      for (const card of run.deck) {
        grid.appendChild(
          buildCardElement(card, {
            showRarity: true,
            onClick: () => {
              run.deck = run.deck.filter((c) => c.uid !== card.uid);
              markNodeCleared(run.map, node.id);
              sound.playCardSnap();
              openMapScreen();
            },
          })
        );
      }
      body.querySelector('#camp-back').addEventListener('click', renderCampMain);
    });
  };
  renderCampMain();
}

function openShopRoom(node) {
  const { run } = state;
  const shop = createHarborShop(run, run.rng);
  state.screen = 'ROOM';
  ui.showScreen('ROOM');

  const renderShop = () => {
    ui.renderTopHud(run, node);
    const body = ui.els.roomModalBody;
    body.innerHTML = `
      <div class="modal-ribbon">HARBOR MARKET · ${run.gold} DOUBLOONS</div>
      <h2 class="modal-title">Saltport Quartermaster</h2>
      <p class="modal-sub">Spend your Doubloons on fresh rigging cards, rare relics, or hull caulking.</p>
      <div class="shop-grid" id="shop-cards"></div>
      <div class="shop-services" id="shop-services"></div>
      <div class="modal-footer">
        <button class="primary-btn" id="btn-leave-shop" type="button">Weigh Anchor (Return to Chart)</button>
      </div>
    `;
    const grid = body.querySelector('#shop-cards');
    for (const item of shop.cards) {
      const slot = document.createElement('div');
      slot.className = 'shop-card-slot';
      const cardEl = buildCardElement(item.card, { showRarity: true });
      if (item.sold) cardEl.style.opacity = '0.35';
      const buyBtn = document.createElement('button');
      buyBtn.className = 'secondary-btn small-btn';
      buyBtn.disabled = item.sold || run.gold < item.price;
      buyBtn.textContent = item.sold ? 'SOLD' : `Buy · ${item.price}g`;
      buyBtn.addEventListener('click', () => {
        if (run.gold < item.price || item.sold) return;
        run.gold -= item.price;
        item.sold = true;
        run.deck.push(item.card);
        sound.playCoin();
        renderShop();
      });
      slot.appendChild(cardEl);
      slot.appendChild(buyBtn);
      grid.appendChild(slot);
    }

    const services = body.querySelector('#shop-services');
    if (shop.relic) {
      const btn = document.createElement('button');
      btn.className = 'secondary-btn small-btn';
      btn.disabled = shop.relic.sold || run.gold < shop.relic.price;
      btn.title = shop.relic.relic.desc;
      btn.textContent = shop.relic.sold
        ? `${shop.relic.relic.icon} ${shop.relic.relic.name} (Owned)`
        : `${shop.relic.relic.icon} ${shop.relic.relic.name} · ${shop.relic.price}g`;
      btn.addEventListener('click', () => {
        if (run.gold < shop.relic.price || shop.relic.sold) return;
        run.gold -= shop.relic.price;
        shop.relic.sold = true;
        run.relics.push(shop.relic.relic.id);
        sound.playCoin();
        renderShop();
      });
      services.appendChild(btn);
    }

    const repairBtn = document.createElement('button');
    repairBtn.className = 'secondary-btn small-btn';
    repairBtn.disabled = shop.repairUsed || run.gold < shop.repairPrice || run.hp >= run.maxHp;
    repairBtn.textContent = shop.repairUsed
      ? 'Hull Caulked'
      : `Repair +${shop.repairAmount} HP · ${shop.repairPrice}g`;
    repairBtn.addEventListener('click', () => {
      run.gold -= shop.repairPrice;
      run.hp = Math.min(run.maxHp, run.hp + shop.repairAmount);
      shop.repairUsed = true;
      sound.playBlock();
      renderShop();
    });
    services.appendChild(repairBtn);

    const removeBtn = document.createElement('button');
    removeBtn.className = 'secondary-btn small-btn';
    removeBtn.disabled = shop.removeUsed || run.gold < shop.removePrice || run.deck.length <= 5;
    removeBtn.textContent = shop.removeUsed ? 'Starter Trimmed' : `Remove Weak Card · ${shop.removePrice}g`;
    removeBtn.addEventListener('click', () => {
      const idx = run.deck.findIndex((c) => c.rarity === 'starter');
      if (idx === -1) return;
      run.gold -= shop.removePrice;
      run.deck.splice(idx, 1);
      shop.removeUsed = true;
      sound.playCardSnap();
      renderShop();
    });
    services.appendChild(removeBtn);

    body.querySelector('#btn-leave-shop').addEventListener('click', () => {
      markNodeCleared(run.map, node.id);
      openMapScreen();
    });
  };
  renderShop();
}

function openTreasureRoom(node) {
  const { run } = state;
  const relic = rollUnownedRelic(run.rng, run.relics);
  const bonusGold = 35;
  run.gold += bonusGold;
  if (relic) run.relics.push(relic.id);
  markNodeCleared(run.map, node.id);
  ui.renderTopHud(run, node);
  state.screen = 'ROOM';
  ui.showScreen('ROOM');
  sound.playCoin();

  const body = ui.els.roomModalBody;
  body.innerHTML = `
    <div class="modal-ribbon">SUNKEN VAULT</div>
    <h2 class="modal-title">Relic of the Salt Fleet</h2>
    <p class="modal-sub">
      Your diving bell cracks open a coral-sealed captain's chest containing <strong>+${bonusGold} Doubloons</strong>
      ${relic ? `and the charm <strong>${relic.icon} ${relic.name}</strong> — <em>${relic.desc}</em>` : ''}.
    </p>
    <div class="modal-footer">
      <button class="primary-btn" id="btn-vault-continue" type="button">Return to Sea Chart</button>
    </div>
  `;
  body.querySelector('#btn-vault-continue').addEventListener('click', openMapScreen);
}

function handleRunEnd(victory) {
  const { run } = state;
  run.victory = victory;
  state.screen = 'END';
  ui.showScreen('END');
  if (victory) sound.playVictory();
  const body = ui.els.endModalBody;
  body.innerHTML = `
    <div class="modal-ribbon">${victory ? 'ARCHIPELAGO CONQUERED' : 'VESSEL LOST AT SEA'}</div>
    <h2 class="modal-title">${victory ? 'The Salt Sovereign Sinks!' : 'Sunk Beneath the Reef'}</h2>
    <p class="modal-sub">
      ${
        victory
          ? 'Your broadsides shatter the Salt Sovereign’s gilded prow. Trade winds sweep clean across the Salt Archipelago!'
          : 'The dark tides claimed HMS Tidecraft—yet every voyage teaches a sharper deck.'
      }
    </p>
    <div class="end-stats">
      <div class="end-stat"><strong>${run.combatsWon}</strong><span>Battles Won</span></div>
      <div class="end-stat"><strong>${run.deck.length}</strong><span>Cards in Deck</span></div>
      <div class="end-stat"><strong>${run.relics.length}</strong><span>Relics Claimed</span></div>
    </div>
    <div class="modal-footer">
      <button class="primary-btn" id="btn-play-again" type="button">Sail Again — New Voyage</button>
    </div>
  `;
  body.querySelector('#btn-play-again').addEventListener('click', () => startNewRun());
}

// ---- MAP CANVAS INTERACTION ----
function getMapPointerCoords(ev) {
  const rect = mapCanvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * mapCanvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * mapCanvas.height,
  };
}

mapCanvas.addEventListener('mousemove', (ev) => {
  if (state.screen !== 'MAP' || !state.run) return;
  const pt = getMapPointerCoords(ev);
  const selectable = getSelectableNodeIds(state.run.map);
  let found = null;
  for (const item of state.mapHitList) {
    const dist = Math.hypot(pt.x - item.x, pt.y - item.y);
    if (dist <= item.radius) {
      found = item.node;
      break;
    }
  }
  state.hoveredMapNodeId = found ? found.id : null;
  if (found) {
    const meta = NODE_META[found.type];
    const canSail = selectable.has(found.id);
    ui.els.mapHoverBox.innerHTML = `
      <strong>${meta.icon} ${found.label} (Stop ${found.row + 1})</strong>
      <span>${found.region} · ${canSail ? 'Click to set sail here!' : found.cleared ? 'Already cleared.' : 'Chart a connected route to reach.'}</span>
    `;
  }
});

mapCanvas.addEventListener('click', (ev) => {
  if (state.screen !== 'MAP' || !state.run) return;
  const pt = getMapPointerCoords(ev);
  const selectable = getSelectableNodeIds(state.run.map);
  for (const item of state.mapHitList) {
    if (Math.hypot(pt.x - item.x, pt.y - item.y) <= item.radius && selectable.has(item.node.id)) {
      sound.playCardSnap();
      enterNode(item.node.id);
      return;
    }
  }
});

// ---- BUTTON & KEYBOARD WIRING ----
document.getElementById('btn-start-run').addEventListener('click', () => startNewRun());
document.getElementById('btn-title-help').addEventListener('click', () => ui.els.modalHelp.classList.remove('hidden'));
document.getElementById('btn-help').addEventListener('click', () => ui.els.modalHelp.classList.remove('hidden'));
document.getElementById('btn-close-help').addEventListener('click', () => ui.els.modalHelp.classList.add('hidden'));
document.getElementById('btn-close-deck').addEventListener('click', () => ui.els.modalDeck.classList.add('hidden'));
document.getElementById('btn-end-turn').addEventListener('click', handleEndTurn);
document.getElementById('btn-skip-draft').addEventListener('click', () => {
  if (!state.run) return;
  state.run.gold += 10;
  sound.playCoin();
  openMapScreen();
});

document.getElementById('btn-deck').addEventListener('click', () => {
  if (!state.run) return;
  ui.renderDeckModal('Full Ship Deck', state.run.deck);
});
document.getElementById('btn-draw-pile').addEventListener('click', () => {
  if (!state.combat) return;
  ui.renderDeckModal('Draw Pile', state.combat.drawPile);
});
document.getElementById('btn-discard-pile').addEventListener('click', () => {
  if (!state.combat) return;
  ui.renderDeckModal('Discard Pile', state.combat.discardPile);
});
document.getElementById('btn-exhaust-pile').addEventListener('click', () => {
  if (!state.combat) return;
  ui.renderDeckModal('Sunk Pile', state.combat.exhaustPile);
});
document.getElementById('btn-map').addEventListener('click', () => {
  if (!state.run) return;
  if (state.screen === 'COMBAT') {
    ui.showBanner('Finish this naval clash to chart your next stop!', 1500);
  } else if (state.screen !== 'MAP') {
    openMapScreen();
  }
});
document.getElementById('btn-mute').addEventListener('click', () => {
  const muted = sound.toggleMute();
  ui.els.btnMute.textContent = muted ? '🔇' : '🔊';
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    ui.els.modalDeck.classList.add('hidden');
    ui.els.modalHelp.classList.add('hidden');
    if (state.armedCardUid) {
      state.armedCardUid = null;
      syncCombatUI();
    }
    return;
  }
  if (ev.key === 'm' || ev.key === 'M') {
    const muted = sound.toggleMute();
    ui.els.btnMute.textContent = muted ? '🔇' : '🔊';
    return;
  }
  if (ev.key === 'h' || ev.key === 'H') {
    ui.els.modalHelp.classList.toggle('hidden');
    return;
  }
  if (ev.key === 'd' || ev.key === 'D') {
    if (state.run) {
      if (ui.els.modalDeck.classList.contains('hidden')) ui.renderDeckModal('Full Ship Deck', state.run.deck);
      else ui.els.modalDeck.classList.add('hidden');
    }
    return;
  }
  if (state.screen === 'COMBAT' && state.combat && state.combat.phase === 'player') {
    if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      ev.preventDefault();
      handleEndTurn();
      return;
    }
    if (ev.key === 'Tab') {
      ev.preventDefault();
      const alive = getAliveEnemies(state.combat);
      if (alive.length > 1) {
        const idx = alive.findIndex((e) => e.uid === state.combat.selectedEnemyUid);
        state.combat.selectedEnemyUid = alive[(idx + 1) % alive.length].uid;
        syncCombatUI();
      }
      return;
    }
    const digit = Number(ev.key);
    if (digit >= 1 && digit <= 9) {
      const card = state.combat.hand[digit - 1];
      if (card) executeCardPlay(card, state.combat.selectedEnemyUid);
    }
  }
});

// ---- DETERMINISTIC SCREENSHOT STAGING (for ?shot=combat|map|draft|boss) ----
function stageScreenshotScene(shotName, seedVal) {
  startNewRun(seedVal);
  const { run } = state;

  // Progress through a genuine mid-run voyage with curated synergy deck & relics
  run.deck.push(
    createCardInstance('chainshot', true),
    createCardInstance('gale_volley', false),
    createCardInstance('tidal_ram', false),
    createCardInstance('coral_bulwark', true),
    createCardInstance('swell_runner', false)
  );
  run.relics.push('tide_lantern', 'barnacle_bell');
  run.gold = 92;
  run.hp = 61;

  // Walk first 3 stops cleanly on the real map
  let currId = null;
  for (let r = 0; r < 3; r += 1) {
    const nexts = [...getSelectableNodeIds(run.map)];
    currId = nexts[Math.min(1, nexts.length - 1)];
    markNodeVisited(run.map, currId);
    markNodeCleared(run.map, currId);
    run.currentNodeId = currId;
  }

  if (shotName === 'map') {
    openMapScreen();
    return;
  }

  if (shotName === 'draft') {
    const node = getNodeById(run.map, currId);
    state.rewards = {
      isElite: true,
      gold: 48,
      relic: rollUnownedRelic(run.rng, run.relics),
      relicClaimed: false,
      cards: [
        createCardInstance('kraken_bane', false),
        createCardInstance('riptide_flip', true),
        createCardInstance('compass_bearing', false),
      ],
    };
    state.screen = 'REWARDS';
    ui.renderTopHud(run, node);
    ui.showScreen('REWARDS');
    renderRewardsView();
    return;
  }

  if (shotName === 'boss') {
    for (let r = 3; r < 7; r += 1) {
      const nexts = [...getSelectableNodeIds(run.map)];
      currId = nexts[0];
      markNodeVisited(run.map, currId);
      markNodeCleared(run.map, currId);
      run.currentNodeId = currId;
    }
    const bossNode = run.map.rows[7][0];
    enterNode(bossNode.id);
    // Stage climactic Turn 3 Surge showdown against The Salt Sovereign
    const { combat } = state;
    combat.tide = 2;
    combat.wind = 2;
    combat.playerBlock = 16;
    combat.playerStatuses.tailwind = 2;
    combat.playerStatuses.barnacles = 3;
    combat.enemies[0].hp = 78;
    combat.enemies[0].statuses.brine = 2;
    combat.enemies[0].statuses.bilge = 4;
    combat.enemies[0].intentIndex = 3;
    combat.enemies[0].intent = combat.enemies[0].intents[3]; // Abyssal Cleave 22!
    combat.hand = [
      createCardInstance('tidal_ram', true),
      createCardInstance('gale_volley', false),
      createCardInstance('coral_bulwark', true),
      createCardInstance('harpoon_line', false),
      createCardInstance('drop_anchor', false),
    ];
    syncCombatUI();
    seascape.clearEffects();
    seascape.spawnCannon(315, 385, 865, 365);
    seascape.spawnFloater(850, 315, '-24!', '#ff6b4a', true);
    seascape.spawnFloater(155, 295, '+16 HULL', '#5eead4', false);
    ui.showBanner('♛ FINAL BOSS — KING SURGE (+2) ACTIVE · BRACE FOR ABYSSAL CLEAVE!', 99999);
    return;
  }

  // Default 'combat': iconic mid-archipelago naval duel with 2 distinct enemies & targeting arc
  const nextIds = [...getSelectableNodeIds(run.map)];
  const battleNode = getNodeById(run.map, nextIds[0]);
  battleNode.type = NODE_TYPES.COMBAT;
  enterNode(battleNode.id);
  const { combat } = state;
  combat.tide = 1;
  combat.wind = 2;
  combat.playerBlock = 11;
  combat.playerStatuses.barnacles = 3;
  combat.enemies[0].hp = Math.max(12, combat.enemies[0].maxHp - 14);
  combat.enemies[0].statuses.brine = 2;
  if (combat.enemies[1]) {
    combat.enemies[1].block = 8;
  }
  combat.hand = [
    createCardInstance('chainshot', true),
    createCardInstance('gale_volley', false),
    createCardInstance('tidal_ram', false),
    createCardInstance('coral_bulwark', true),
    createCardInstance('swell_runner', false),
  ];
  combat.discardPile = [createCardInstance('rudder_snap'), createCardInstance('oak_bulkhead')];
  state.armedCardUid = combat.hand[2].uid;
  syncCombatUI();
  const armedEl = ui.els.handFan.querySelector(`[data-card-uid="${state.armedCardUid}"]`);
  if (armedEl) state.hoveredCardRect = armedEl.getBoundingClientRect();
  seascape.clearEffects();
  seascape.spawnCannon(310, 388, 760, 375);
  seascape.spawnFloater(678, 352, '-14!', '#ff6b4a', true);
  seascape.spawnFloater(230, 224, '+11 HULL', '#5eead4', false);
}

// ---- MAIN ANIMATION LOOP ----
let prevTs = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - prevTs) / 1000);
  prevTs = now;
  state.elapsed += dt;

  seascape.update(dt, state.combat);
  const layout = seascape.render(state.combat, state.elapsed, getAimState());
  if (state.combat) {
    layout.canvasRect = seascapeCanvas.getBoundingClientRect();
    state.lastLayout = layout;
  }

  if (state.screen === 'MAP' && state.run) {
    state.mapHitList = mapRenderer.render(state.run.map, state.elapsed, state.hoveredMapNodeId);
  }
  requestAnimationFrame(tick);
}

// Check URL query for optional deterministic screenshot staging
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') || 77);
if (shotParam) {
  stageScreenshotScene(shotParam, seedParam);
}

requestAnimationFrame(tick);
