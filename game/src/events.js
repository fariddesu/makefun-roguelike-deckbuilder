// Misty Atoll narrative encounters, Harbor Market shop generator, and Driftwood Cove camp actions.
import { createCardInstance, getDraftPool, upgradeCardInstance } from './cards.js';
import { rollUnownedRelic } from './relics.js';

export const ATOLL_EVENTS = [
  {
    id: 'lighthouse_keeper',
    title: 'The Salt Lighthouse',
    badge: 'MISTY ATOLL',
    body: 'A weathered keeper lowers a brass rope-basket through sea fog. "Trade a sliver of hull oak for charts of the outer current—or take warm lantern oil for the timbers."',
    choices: [
      {
        label: 'Trade 8 Hull HP for a Rare Card',
        detail: 'Lose 8 HP · Add a random Rare card to your deck',
        apply(run, rng) {
          run.hp = Math.max(1, run.hp - 8);
          const rares = getDraftPool('rare');
          const picked = rng.pick(rares);
          const card = createCardInstance(picked.id, false);
          run.deck.push(card);
          return `You lash the brass chart to your helm. Added ${card.displayName} (-8 HP).`;
        },
      },
      {
        label: 'Accept Lantern Pitch',
        detail: 'Repair 16 Hull HP',
        apply(run) {
          const heal = Math.min(run.maxHp - run.hp, 16);
          run.hp += heal;
          return `Warm pitch seals the planks. Repaired ${heal} Hull HP.`;
        },
      },
      {
        label: 'Dredge the Reef Chest',
        detail: 'Gain 45 Doubloons',
        apply(run) {
          run.gold += 45;
          return 'You haul up a salt-crusted strongbox (+45 Doubloons).';
        },
      },
    ],
  },
  {
    id: 'sunken_bell',
    title: 'Shrine of the Sunken Bell',
    badge: 'MISTY ATOLL',
    body: 'Half-submerged bronze chimes ring cleanly beneath turquoise shallows. Your crew whispers that ringing it tempers steel—at the cost of a small offering.',
    choices: [
      {
        label: 'Ring the Bell (Pay 35 Doubloons)',
        detail: 'Upgrade a random card in your deck',
        canChoose: (run) => run.gold >= 35,
        apply(run, rng) {
          run.gold -= 35;
          const unupgraded = run.deck.filter((c) => !c.upgraded);
          if (unupgraded.length === 0) return 'Every card in your deck is already tempered.';
          const pick = rng.pick(unupgraded);
          const idx = run.deck.findIndex((c) => c.uid === pick.uid);
          run.deck[idx] = upgradeCardInstance(pick);
          return `The bell hums through your rigging. Upgraded ${run.deck[idx].displayName}!`;
        },
      },
      {
        label: 'Salvage a Brass Charm',
        detail: 'Lose 10 HP · Gain a random Relic',
        apply(run, rng) {
          run.hp = Math.max(1, run.hp - 10);
          const relic = rollUnownedRelic(rng, run.relics);
          if (relic) {
            run.relics.push(relic.id);
            return `Braving the razor coral, you claim ${relic.name} (-10 HP).`;
          }
          run.gold += 55;
          return 'Only silver ingots remain (+55 Doubloons, -10 HP).';
        },
      },
      {
        label: 'Sail Quietly Past',
        detail: 'Gain +4 Max Hull HP',
        apply(run) {
          run.maxHp += 4;
          run.hp += 4;
          return 'You study the reef contours and reinforce your ribs (+4 Max HP).';
        },
      },
    ],
  },
  {
    id: 'smuggler_barge',
    title: 'The Salt Smuggler Barge',
    badge: 'MISTY ATOLL',
    body: 'A flat-bottomed merchant scow drifts beside your hull, lanterns shuttered. Her captain taps a crate of dry powder and offers to lighten your ballast.',
    choices: [
      {
        label: 'Jettison One Weak Card',
        detail: 'Remove a starter Deck Cannon or Oak Bulkhead from deck',
        apply(run) {
          const idx = run.deck.findIndex((c) => c.id === 'deck_cannon' || c.id === 'oak_bulkhead');
          if (idx === -1) {
            run.gold += 30;
            return 'No spare ballast left; the smuggler pays 30 Doubloons for rumors.';
          }
          const [removed] = run.deck.splice(idx, 1);
          return `Traded away ${removed.displayName}. Your deck draws sharper now.`;
        },
      },
      {
        label: 'Buy Powder Surplus (30 Doubloons)',
        detail: 'Gain an Upgraded Uncommon card',
        canChoose: (run) => run.gold >= 30,
        apply(run, rng) {
          run.gold -= 30;
          const uncommons = getDraftPool('uncommon');
          const picked = rng.pick(uncommons);
          const card = createCardInstance(picked.id, true);
          run.deck.push(card);
          return `Stowed ${card.displayName} aboard (-30 Doubloons).`;
        },
      },
      {
        label: 'Share Fresh Water',
        detail: 'Repair 12 Hull HP & gain 20 Doubloons',
        apply(run) {
          const heal = Math.min(run.maxHp - run.hp, 12);
          run.hp += heal;
          run.gold += 20;
          return `The barge crew patches your strakes (+${heal} HP, +20 Doubloons).`;
        },
      },
    ],
  },
];

export function rollAtollEvent(rng, seenIds = []) {
  const fresh = ATOLL_EVENTS.filter((ev) => !seenIds.includes(ev.id));
  return rng.pick(fresh.length > 0 ? fresh : ATOLL_EVENTS);
}

export function createHarborShop(run, rng) {
  const pool = getDraftPool();
  const picked = rng.sampleUnique(pool, 4);
  const priceByRarity = { common: 42, uncommon: 64, rare: 95 };
  const cards = picked.map((tpl) => {
    const upgraded = rng.next() < 0.2;
    const card = createCardInstance(tpl.id, upgraded);
    return {
      card,
      price: (priceByRarity[tpl.rarity] || 50) + (upgraded ? 18 : 0),
      sold: false,
    };
  });

  const relic = rollUnownedRelic(rng, run.relics);
  return {
    cards,
    relic: relic ? { relic, price: 88, sold: false } : null,
    repairPrice: 30,
    repairAmount: 20,
    repairUsed: false,
    removePrice: 45,
    removeUsed: false,
  };
}
