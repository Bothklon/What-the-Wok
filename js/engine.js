// Pure game logic engine for "ครัววุ่นวายของไอเฮียต้อม (What the Wok, Hia Tom!)"
// Pure ES module with zero browser globals — runnable directly in Node.js for tests & simulations.

export const SAVE_VERSION = 1;
export const VALID_METHODS = ['stirfry', 'boil', 'fry'];
export const SEASONING_IDS = ['fishsauce', 'oyster', 'sugar', 'chilipowder', 'lime', 'msg'];

const STAGE_ORDER = ['fresh', 'warn', 'spoil'];

export function formatTemplate(template, vars = {}) {
  if (!template) return '';
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
}

function randInt(min, max, rng) {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return Math.floor(rng() * (hi - lo + 1)) + lo;
}

function pickOne(arr, rng) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function pickWeighted(items, weightFn, rng) {
  if (!items || items.length === 0) return null;
  const total = items.reduce((sum, item) => sum + Math.max(0, weightFn(item)), 0);
  if (total <= 0) return items[0];
  let r = rng() * total;
  for (const item of items) {
    r -= Math.max(0, weightFn(item));
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function indexById(list = []) {
  const map = Object.create(null);
  for (const item of list) {
    if (item && item.id) map[item.id] = item;
  }
  return map;
}

function createEmptySeasonings() {
  return {
    fishsauce: false,
    oyster: false,
    sugar: false,
    chilipowder: false,
    lime: false,
    msg: false
  };
}

export function getUpgradeLevel(state, upgradeId) {
  return Number(state?.upgrades?.[upgradeId] || 0);
}

export function getUpgradeCost(upgrade, currentLevel = 0) {
  const base = Number(upgrade?.cost || 0);
  if (currentLevel <= 0) return base;
  return Math.round(base * (1 + currentLevel * 0.4));
}

export function getFridgeCapacity(state, data) {
  const base = data?.config?.fridgeStartSlots ?? 12;
  const max = data?.config?.fridgeMaxSlots ?? 18;
  const expandLv = getUpgradeLevel(state, 'fridge_expand');
  return Math.min(max, base + expandLv * 3);
}

export function getFreezerCapacity(state, data) {
  const base = data?.config?.freezerStartSlots ?? 2;
  const perLevel = data?.config?.freezerSlotsPerLevel ?? 2;
  return base + getUpgradeLevel(state, 'fridge_freezer') * perLevel;
}

// Rider is always on call from Day 1; phone upgrades only add calls and cut the delivery fee
export function getRiderCallsMax(state, data) {
  const table = data?.config?.riderCallsByLevel || [3, 4, 5];
  const lv = Math.min(table.length - 1, getUpgradeLevel(state, 'helper_phone'));
  return table[lv];
}

export function getRiderFee(state, data) {
  const table = data?.config?.riderFeeByLevel || [25, 15, 5];
  const lv = Math.min(table.length - 1, getUpgradeLevel(state, 'helper_phone'));
  return table[lv];
}

export function getUnlockedRecipes(state, data) {
  const day = state?.day || 1;
  const all = data?.recipes || [];
  const unlocked = all.filter((r) => (r.unlockDay || 1) <= day);
  return unlocked.length > 0 ? unlocked : all.slice(0, 5);
}

export function getCurrentOrder(state) {
  if (!state?.queue || state.queueIndex < 0 || state.queueIndex >= state.queue.length) {
    return null;
  }
  return state.queue[state.queueIndex];
}

export function createInitialState(data) {
  const cfg = data?.config || {};
  return {
    saveVersion: data?.meta?.saveVersion ?? SAVE_VERSION,
    day: 1,
    endless: false,
    phase: 'title', // 'title' | 'fridge' | 'stove' | 'receipt' | 'night' | 'ending'
    money: cfg.startMoney ?? 300,
    totalStars: 0,
    servedTotal: 0,
    rating: cfg.startStars ?? 4.0,
    fridge: [],
    wok: [],
    method: 'stirfry',
    seasonings: createEmptySeasonings(),
    queue: [],
    queueIndex: 0,
    servedToday: 0,
    todayEarnings: 0,
    todayPenalties: 0,
    freeTrashLeft: 0,
    riderCallsLeft: data?.config?.riderCallsByLevel?.[0] ?? 3,
    morningNote: null,
    prankEvent: null,
    prankDaysUsed: [],
    crushedOnMorning: false,
    binnedOnMorning: 0,
    upgrades: {},
    recipeBook: {},
    customerEpisodes: {},
    lastReceipt: null,
    lastServedRecipeId: null,
    spotlightStep: 1, // 1: open fridge & add items, 2: method/seasoning, 3: serve, 0: done
    endingId: null,
    uidSeq: 1
  };
}

export function sanitizeLoadedState(saved, data) {
  if (!saved || typeof saved !== 'object') return null;
  if (saved.saveVersion !== (data?.meta?.saveVersion ?? SAVE_VERSION)) return null;
  const fresh = createInitialState(data);
  const merged = {
    ...fresh,
    ...saved,
    seasonings: { ...createEmptySeasonings(), ...(saved.seasonings || {}) },
    upgrades: { ...(saved.upgrades || {}) },
    recipeBook: { ...(saved.recipeBook || {}) },
    customerEpisodes: { ...(saved.customerEpisodes || {}) },
    fridge: Array.isArray(saved.fridge) ? saved.fridge : [],
    wok: Array.isArray(saved.wok) ? saved.wok : [],
    queue: Array.isArray(saved.queue) ? saved.queue : [],
    prankDaysUsed: Array.isArray(saved.prankDaysUsed) ? saved.prankDaysUsed : []
  };
  // Filter any stale wok indices out of bounds
  merged.wok = merged.wok.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < merged.fridge.length);
  return merged;
}

function degradeStage(stage) {
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx < 0 || idx >= STAGE_ORDER.length - 1) return 'spoil';
  return STAGE_ORDER[idx + 1];
}

function ageExistingFridgeItems(state) {
  for (const item of state.fridge) {
    if (item.addedDay >= state.day) continue;
    if (item.frozen) continue;
    if (item.stage === 'fresh' && item.freshBuffer > 0) {
      item.freshBuffer -= 1;
      continue;
    }
    item.stage = degradeStage(item.stage);
  }
}

// Hia bins the oldest spoiled (non-frozen) items for free every morning, up to cfg.morningFreeBinMax
function hiaBinSpoiled(state, data) {
  const max = data?.config?.morningFreeBinMax ?? 2;
  let binned = 0;
  while (binned < max) {
    let idx = -1;
    for (let i = 0; i < state.fridge.length; i++) {
      const it = state.fridge[i];
      if (it.frozen || it.stage !== 'spoil') continue;
      if (idx < 0 || (it.addedDay ?? 0) < (state.fridge[idx].addedDay ?? 0)) idx = i;
    }
    if (idx < 0) break;
    state.fridge.splice(idx, 1);
    binned += 1;
  }
  return binned;
}

function pickMorningNoteAndPrank(state, data, rng) {
  const cfg = data?.config || {};
  const notes = data?.morningNotes || [];
  const pranks = data?.prankEvents || [];

  // Milestone days (e.g. Day 8, Day 14) take priority over random pranks
  const milestone = notes.find((n) => n.type === 'milestone' && n.day === state.day);
  let prankEvent = null;

  if (!milestone && pranks.length > 0 && state.day >= (cfg.prankDayMin ?? 4)) {
    const hadYesterday = state.prankDaysUsed.includes(state.day - 1);
    const maxPranks = cfg.prankDayCount ?? 3;
    const withinLimit = state.endless || state.prankDaysUsed.length < maxPranks;

    if (!hadYesterday && withinLimit) {
      const remainingDays = Math.max(1, (cfg.days ?? 14) - state.day);
      const needed = Math.max(0, 2 - state.prankDaysUsed.length);
      const chance = state.endless ? 0.22 : (needed > 0 && remainingDays <= needed * 2 ? 0.65 : 0.30);
      if (rng() < chance) {
        prankEvent = pickOne(pranks, rng);
        if (prankEvent) {
          state.prankDaysUsed.push(state.day);
        }
      }
    }
  }

  let morningNote = milestone || null;
  if (!morningNote) {
    const weightedNotes = notes.filter((n) => (n.weight || 0) > 0);
    if (state.day === 1) {
      morningNote = weightedNotes.find((n) => n.id === 'normal_fresh') || weightedNotes[0] || null;
    } else {
      morningNote = pickWeighted(weightedNotes, (n) => n.weight || 1, rng);
    }
  }

  return { morningNote, prankEvent };
}

function buildDailyQueue(state, data, prankEvent, rng) {
  const cfg = data?.config || {};
  const customers = data?.customers || [];
  const unlocked = getUnlockedRecipes(state, data);
  const extraQueue = getUpgradeLevel(state, 'front_chairs') > 0 ? 1 : 0;
  const attractRich = getUpgradeLevel(state, 'front_sign') > 0;

  let count = state.day === 1
    ? (cfg.day1Queue ?? 3)
    : randInt(cfg.queueMin ?? 3, cfg.queueMax ?? 4, rng) + extraQueue;
  count = Math.min(count, customers.length);

  const pickedCustomers = [];
  const usedIds = new Set();

  for (let i = 0; i < count; i++) {
    const pool = customers.filter((c) => !usedIds.has(c.id));
    if (pool.length === 0) break;

    let chosen;
    if (state.day === 1 && i === 0) {
      // Friendly first customer for Day 1 tutorial
      chosen = pool.find((c) => c.id === 'lung_chai') || pool.find((c) => c.group === 'kind') || pool[0];
    } else if (state.day === 1 && i === 1) {
      chosen = pool.find((c) => c.id === 'pa_toi') || pool[0];
    } else {
      chosen = pickWeighted(pool, (c) => {
        let w = 1.0;
        const visits = state.customerEpisodes[c.id]?.visits || 0;
        if (state.day === 1 && c.group === 'kind') w *= 2.0;
        if (attractRich && (c.group === 'gold_tongue' || (c.rules?.tipMultiplier || 1) >= 1.35)) {
          w *= 1.8;
        }
        // Boost returning characters for story arcs from Week 2 onward
        if (state.day >= (cfg.midpointDay ?? 8) && visits > 0 && visits < 3) {
          w *= 1.6;
        }
        return w;
      }, rng);
    }

    usedIds.add(chosen.id);
    pickedCustomers.push(chosen);
  }

  return pickedCustomers.map((customer, idx) => {
    let recipe = null;
    let isRepeatOrder = false;

    // Repeat order rule for chaotic reviewers (e.g. khun_kong, pam)
    if (
      state.day > 1 &&
      state.lastServedRecipeId &&
      (customer.rules?.repeatOrderChance || 0) > 0 &&
      rng() < customer.rules.repeatOrderChance
    ) {
      const prev = unlocked.find((r) => r.id === state.lastServedRecipeId);
      if (prev) {
        recipe = prev;
        isRepeatOrder = true;
      }
    }

    if (!recipe) {
      if (state.day === 1 && idx === 0) {
        recipe = unlocked.find((r) => r.id === 'kaprao_pork') || unlocked[0];
      } else if (prankEvent?.effect === 'lock_stirfry') {
        const nonStir = unlocked.filter((r) => r.method !== 'stirfry');
        recipe = nonStir.length > 0 && rng() < 0.7 ? pickOne(nonStir, rng) : pickOne(unlocked, rng);
      } else {
        recipe = pickOne(unlocked, rng);
      }
    }

    const orderPoolLen = Math.max(1, customer.orders?.th?.length || 1);
    const orderIdx = Math.floor(rng() * orderPoolLen) % orderPoolLen;
    const prevVisits = state.customerEpisodes[customer.id]?.visits || 0;

    return {
      customerId: customer.id,
      recipeId: recipe.id,
      orderIdx,
      isRepeatOrder,
      episode: Math.min(3, prevVisits + 1)
    };
  });
}

function makeFridgeItem(state, id, stage) {
  const hasSeal = getUpgradeLevel(state, 'fridge_seal') > 0;
  return {
    uid: state.uidSeq++,
    id,
    stage,
    freshBuffer: stage === 'fresh' && hasSeal ? 1 : 0,
    frozen: false,
    addedDay: state.day
  };
}

function addItemWithOverflow(state, data, newItem) {
  const capacity = getFridgeCapacity(state, data);
  if (state.fridge.length < capacity) {
    state.fridge.push(newItem);
    return;
  }

  // A spoiled (non-frozen) item makes room quietly: the fresh stock simply replaces the rotten one
  const spoiledSlot = state.fridge.findIndex((it) => !it.frozen && it.stage === 'spoil');
  if (spoiledSlot >= 0) {
    state.fridge.splice(spoiledSlot, 1, newItem);
    return;
  }

  // Overflow with nothing rotten to bin: bruise the oldest non-frozen item by 1 stage
  state.crushedOnMorning = true;
  const candidates = state.fridge
    .filter((it) => !it.frozen && it.stage !== 'spoil')
    .sort((a, b) => a.addedDay - b.addedDay || STAGE_ORDER.indexOf(b.stage) - STAGE_ORDER.indexOf(a.stage));

  if (candidates.length > 0) {
    candidates[0].freshBuffer = 0;
    candidates[0].stage = degradeStage(candidates[0].stage);
  }

  // Prefer replacing an already-spoiled non-frozen item; otherwise swap out the oldest crushed item so new stock never vanishes silently
  const spoiledIdx = state.fridge.findIndex((it) => !it.frozen && it.stage === 'spoil');
  if (spoiledIdx >= 0) {
    state.fridge.splice(spoiledIdx, 1, newItem);
  } else if (candidates.length > 0) {
    const oldestIdx = state.fridge.indexOf(candidates[0]);
    if (oldestIdx >= 0) {
      state.fridge.splice(oldestIdx, 1, newItem);
    }
  }
}

function restockMorningFridge(state, data, morningNote, prankEvent, rng) {
  const cfg = data?.config || {};
  const ingredients = data?.ingredients || [];
  const recipeMap = indexById(data?.recipes || []);

  const normalPool = ingredients.filter((i) => !i.isWeird);
  const pantryPool = ingredients.filter((i) => i.category === 'pantry');
  const weirdPool = ingredients.filter((i) => i.isWeird);

  // Hybrid restock: Day 1 is fixed; from Day 2 Hia tops the fridge up toward its (upgradable) capacity,
  // leaving a random 0..N slots short. Queue ingredients are always guaranteed first (see below).
  const shortMin = cfg.morningShortMin ?? 0;
  const shortMax = Math.max(shortMin, cfg.morningShortMax ?? 3);
  const keptCount = state.fridge.filter((it) => it.stage !== 'spoil').length;
  const topUpCount = Math.max(0, getFridgeCapacity(state, data) - keptCount - randInt(shortMin, shortMax, rng));
  const restockCount = state.day === 1
    ? (cfg.day1Restock ?? 9)
    : topUpCount;

  const bias = prankEvent?.effect === 'weird_restock'
    ? 'weird'
    : (morningNote?.restockBias || 'balanced');

  const planned = [];
  const existingCounts = Object.create(null);
  for (const item of state.fridge) {
    if (item.stage !== 'spoil') {
      existingCounts[item.id] = (existingCounts[item.id] || 0) + 1;
    }
  }
  const reserveSlots = bias === 'weird' ? 2 : 1;
  // Day 2+: queue demand is always fully stocked; reserve slots are added on top of it (not carved out of it)
  const maxQueueSupport = Infinity;

  // Guarantee ingredients in queue order so players can cook early dishes completely
  const demandSoFar = Object.create(null);
  if (state.day === 1) {
    for (let qi = 0; qi < state.queue.length; qi++) {
      const rec = recipeMap[state.queue[qi]?.recipeId];
      if (!rec) continue;
      for (const ingId of rec.ingredients) {
        demandSoFar[ingId] = (demandSoFar[ingId] || 0) + 1;
        if ((existingCounts[ingId] || 0) < demandSoFar[ingId] && planned.length < restockCount) {
          // Reserve 1 yellow-tag item on Day 1 (5th item) so player learns freshness colors early
          const stage = planned.length === 4 ? 'warn' : 'fresh';
          planned.push({ id: ingId, stage });
          existingCounts[ingId] = (existingCounts[ingId] || 0) + 1;
        }
      }
    }
  } else {
    // On Day 2+, fulfill today's queue demand in order (while reserving slots for pranks/notes)
    for (const order of state.queue) {
      const rec = recipeMap[order.recipeId];
      if (!rec) continue;
      for (const ingId of rec.ingredients) {
        demandSoFar[ingId] = (demandSoFar[ingId] || 0) + 1;
        if ((existingCounts[ingId] || 0) < demandSoFar[ingId] && planned.length < maxQueueSupport) {
          planned.push({ id: ingId, stage: 'fresh' });
          existingCounts[ingId] = (existingCounts[ingId] || 0) + 1;
        }
      }
    }
  }

  const restockTarget = state.day === 1 ? restockCount : Math.max(restockCount, planned.length + reserveSlots);

  // Collect ingredient pool from unlocked recipes so fridge stays relevant
  const unlocked = getUnlockedRecipes(state, data);
  const unlockedIngIds = Array.from(new Set(unlocked.flatMap((r) => r.ingredients)));

  while (planned.length < restockTarget) {
    let ingId;
    let stage = 'fresh';

    if (bias === 'weird' && weirdPool.length > 0 && rng() < 0.45) {
      ingId = pickOne(weirdPool, rng).id;
      stage = rng() < 0.4 ? 'warn' : 'fresh';
    } else if (bias === 'pantry' && pantryPool.length > 0 && rng() < 0.45) {
      ingId = pickOne(pantryPool, rng).id;
      stage = rng() < 0.25 ? 'warn' : 'fresh';
    } else if (bias === 'warn') {
      ingId = unlockedIngIds.length > 0 && rng() < 0.75
        ? pickOne(unlockedIngIds, rng)
        : pickOne(normalPool, rng).id;
      stage = rng() < 0.6 ? 'warn' : 'fresh';
    } else {
      if (state.day >= 2 && weirdPool.length > 0 && rng() < 0.14) {
        ingId = pickOne(weirdPool, rng).id;
      } else if (unlockedIngIds.length > 0 && rng() < 0.8) {
        ingId = pickOne(unlockedIngIds, rng);
      } else {
        ingId = pickOne(normalPool, rng).id;
      }
      stage = state.day === 1 ? (planned.length === restockCount - 1 ? 'warn' : 'fresh') : (rng() < 0.2 ? 'warn' : 'fresh');
    }

    planned.push({ id: ingId, stage });
  }

  // Apply twin-leaf prank swap: basil -> horapha
  if (prankEvent?.effect === 'swap_basil_to_horapha') {
    for (const item of state.fridge) {
      if (item.id === 'basil') item.id = 'horapha';
    }
    for (const p of planned) {
      if (p.id === 'basil') p.id = 'horapha';
    }
  }

  for (const p of planned) {
    const item = makeFridgeItem(state, p.id, p.stage);
    addItemWithOverflow(state, data, item);
  }
}

export function startDay(state, data, rng = Math.random) {
  // 1. Age leftovers from previous days
  ageExistingFridgeItems(state);
  const binnedFree = hiaBinSpoiled(state, data);

  // 2. Reset daily state
  state.servedToday = 0;
  state.todayEarnings = 0;
  state.todayPenalties = 0;
  state.queueIndex = 0;
  state.wok = [];
  state.seasonings = createEmptySeasonings();
  state.lastReceipt = null;
  state.crushedOnMorning = false;
  state.binnedOnMorning = binnedFree;
  state.freeTrashLeft = getUpgradeLevel(state, 'helper_blackbag') > 0 ? 2 : 0;
  state.riderCallsLeft = getRiderCallsMax(state, data);

  // 3. Pick note & optional prank event
  const { morningNote, prankEvent } = pickMorningNoteAndPrank(state, data, rng);
  state.morningNote = morningNote;
  state.prankEvent = prankEvent;

  // 4. Default stove method (respect missing-wok prank)
  state.method = prankEvent?.effect === 'lock_stirfry' ? 'boil' : 'stirfry';

  // 5. Generate customer queue & restock fridge
  state.queue = buildDailyQueue(state, data, prankEvent, rng);
  restockMorningFridge(state, data, morningNote, prankEvent, rng);

  state.phase = 'fridge';
  if (state.day === 1 && state.servedTotal === 0) {
    state.spotlightStep = 1;
  }

  return {
    state,
    morningNote: state.morningNote,
    prankEvent: state.prankEvent,
    crushed: state.crushedOnMorning,
    binned: binnedFree
  };
}

export function trashFridgeItem(state, data, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.fridge.length) {
    return { ok: false, reason: 'invalid_index' };
  }

  const [removed] = state.fridge.splice(index, 1);

  // Sync wok indices cleanly
  state.wok = state.wok
    .filter((i) => i !== index)
    .map((i) => (i > index ? i - 1 : i));

  let cost = 0;
  let usedFreeBag = false;
  // First days: no fine at all, and the black bag is kept for later
  const waived = (state.day || 1) <= (data?.config?.trashFreeDays ?? 3);
  if (waived) {
    // no cost, no bag used
  } else if (state.freeTrashLeft > 0) {
    state.freeTrashLeft -= 1;
    usedFreeBag = true;
  } else {
    cost = data?.config?.trashPenalty ?? 20;
    state.money -= cost;
    state.todayPenalties += cost;
  }

  return {
    ok: true,
    removed,
    cost,
    usedFreeBag,
    waived,
    money: state.money
  };
}

export function toggleFreezeItem(state, data, index) {
  const maxFreeze = getFreezerCapacity(state, data);
  if (maxFreeze <= 0) return { ok: false, reason: 'no_freezer' };
  if (!Number.isInteger(index) || index < 0 || index >= state.fridge.length) {
    return { ok: false, reason: 'invalid_index' };
  }

  const item = state.fridge[index];
  if (item.frozen) {
    item.frozen = false;
    return { ok: true, frozen: false };
  }

  if (item.stage === 'spoil') {
    return { ok: false, reason: 'already_spoiled' };
  }

  const currentFrozen = state.fridge.filter((it) => it.frozen).length;
  if (currentFrozen >= maxFreeze) {
    return { ok: false, reason: 'freezer_full' };
  }

  item.frozen = true;
  return { ok: true, frozen: true };
}

export function orderRiderItem(state, data, ingredientId) {
  if (state.riderCallsLeft <= 0) return { ok: false, reason: 'no_calls_left' };

  const ing = (data?.ingredients || []).find((i) => i.id === ingredientId);
  if (!ing || ing.isWeird) return { ok: false, reason: 'invalid_ingredient' };

  const deliveryFee = getRiderFee(state, data);
  const totalCost = (ing.baseCost || 15) + deliveryFee;
  if (state.money < totalCost) {
    return { ok: false, reason: 'not_enough_money', cost: totalCost };
  }

  state.money -= totalCost;
  state.riderCallsLeft -= 1;
  const item = makeFridgeItem(state, ing.id, 'fresh');
  addItemWithOverflow(state, data, item);

  return { ok: true, item, cost: totalCost, money: state.money };
}

export function toggleWokItem(state, itemIndex) {
  if (!Number.isInteger(itemIndex) || itemIndex < 0 || itemIndex >= state.fridge.length) {
    return { ok: false, reason: 'invalid_index' };
  }

  const pos = state.wok.indexOf(itemIndex);
  if (pos >= 0) {
    state.wok.splice(pos, 1);
    return { ok: true, action: 'removed', wok: [...state.wok] };
  }

  const maxWok = 4;
  if (state.wok.length >= maxWok) {
    return { ok: false, reason: 'wok_full' };
  }

  state.wok.push(itemIndex);
  if (state.day === 1 && state.queueIndex === 0 && state.spotlightStep === 1) {
    state.spotlightStep = 2;
  }
  return { ok: true, action: 'added', wok: [...state.wok] };
}

/**
 * Quick-fill from the player's own recipe book: only for recipes already cooked/discovered.
 * Picks the best matching fridge item per ingredient (fresh > warn > spoil), sets method and sauces.
 */
export function canAutoFillRecipe(state, recipeId, knownIds) {
  if (!recipeId) return false;
  return Boolean(state.recipeBook?.[recipeId]?.discovered) || Boolean(knownIds && knownIds.has(recipeId));
}

export function autoFillFromBook(state, data, recipeId, knownIds) {
  if (!canAutoFillRecipe(state, recipeId, knownIds)) return { ok: false, reason: 'unknown_recipe' };
  const recipe = (data.recipes || []).find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, reason: 'unknown_recipe' };
  if (recipe.method === 'stirfry' && state.prankEvent?.effect === 'lock_stirfry') {
    return { ok: false, reason: 'locked' };
  }

  const rank = { fresh: 0, warn: 1, spoil: 2 };
  const used = new Set();
  const picks = [];
  const missing = [];
  for (const ingId of recipe.ingredients || []) {
    let best = -1;
    state.fridge.forEach((it, idx) => {
      if (it.id !== ingId || used.has(idx)) return;
      if (best < 0 || (rank[it.stage] ?? 3) < (rank[state.fridge[best].stage] ?? 3)) best = idx;
    });
    if (best >= 0) {
      used.add(best);
      picks.push(best);
    } else {
      missing.push(ingId);
    }
  }

  state.wok = picks.slice(0, 4);
  state.method = recipe.method;
  const fishLocked = state.prankEvent?.effect === 'lock_fishsauce';
  const seasonings = createEmptySeasonings();
  for (const sid of recipe.seasonings || []) {
    if (sid === 'fishsauce' && fishLocked) continue;
    seasonings[sid] = true;
  }
  state.seasonings = seasonings;
  return { ok: true, picked: picks.length, missing };
}

export function toggleSeasoning(state, id) {
  if (!SEASONING_IDS.includes(id)) {
    return { ok: false, reason: 'invalid_seasoning' };
  }
  if (id === 'fishsauce' && state.prankEvent?.effect === 'lock_fishsauce') {
    return { ok: false, reason: 'locked' };
  }

  state.seasonings[id] = !state.seasonings[id];
  if (state.day === 1 && state.queueIndex === 0 && state.spotlightStep === 2) {
    state.spotlightStep = 3;
  }
  return { ok: true, id, active: state.seasonings[id] };
}

export function setMethod(state, method) {
  if (!VALID_METHODS.includes(method)) {
    return { ok: false, reason: 'invalid_method' };
  }
  if (method === 'stirfry' && state.prankEvent?.effect === 'lock_stirfry') {
    return { ok: false, reason: 'locked' };
  }

  state.method = method;
  if (state.day === 1 && state.queueIndex === 0 && state.spotlightStep === 2) {
    state.spotlightStep = 3;
  }
  return { ok: true, method };
}

function buildDynamicDishName(data, method, wokItems, tagKey, lang) {
  const methodObj = data?.methods?.[method];
  const prefix = methodObj?.dishPrefix?.[lang] || methodObj?.name?.[lang] || method;
  const fb = data?.fallbackNames || {};
  const ingMap = indexById(data?.ingredients || []);

  if (wokItems.length === 0) {
    return formatTemplate(fb.empty?.[lang] || '{method} Air', { method: prefix });
  }

  const names = wokItems.map((it) => ingMap[it.id]?.name?.[lang] || it.id);
  const baseNames = lang === 'en' ? names.slice(0, 2).join(' & ') : names.slice(0, 2).join('');
  const mixSuffix = wokItems.length > 2 ? (fb.mixSuffix?.[lang] || '') : '';
  const tag = tagKey ? (fb[tagKey]?.[lang] || '') : '';

  if (lang === 'en') {
    return `${prefix} ${baseNames}${mixSuffix ? ' ' + mixSuffix : ''}${tag}`.trim();
  }
  return `${prefix}${baseNames}${mixSuffix}${tag}`.trim();
}

function pickHiaComment(data, category, rng) {
  const bucket = data?.hiaComments?.[category] || data?.hiaComments?.mid;
  const thList = bucket?.th || [''];
  const enList = bucket?.en || [''];
  const idx = Math.floor(rng() * thList.length) % thList.length;
  return {
    th: thList[idx] || thList[0] || '',
    en: enList[idx] || enList[0] || ''
  };
}

export function serveCurrentDish(state, data, rng = Math.random) {
  const order = getCurrentOrder(state);
  if (!order) return null;

  const ingMap = indexById(data?.ingredients || []);
  const seaMap = indexById(data?.seasonings || []);
  const recipe = (data?.recipes || []).find((r) => r.id === order.recipeId) || data.recipes[0];
  const customer = (data?.customers || []).find((c) => c.id === order.customerId) || data.customers[0];

  const wokIndices = [...state.wok].filter((i) => i >= 0 && i < state.fridge.length);
  const wokItems = wokIndices.map((i) => state.fridge[i]);
  const wokIds = wokItems.map((it) => it.id);
  const activeSeasonings = SEASONING_IDS.filter((s) => state.seasonings[s]);

  const spoiledItems = wokItems.filter((it) => it.stage === 'spoil');
  const warnItems = wokItems.filter((it) => it.stage === 'warn');
  const weirdItems = wokItems.filter((it) => ingMap[it.id]?.isWeird);

  const methodObj = data?.methods?.[state.method] || { warnPenalty: 1, spoilPenalty: 2 };
  const seasoningMask = activeSeasonings.reduce((sum, s) => sum + (seaMap[s]?.maskPower || 0), 0);

  let stoveBonus = 0;
  if (state.method === 'stirfry' && getUpgradeLevel(state, 'stove_wok') > 0) stoveBonus = 0.5;
  if (state.method === 'boil' && getUpgradeLevel(state, 'stove_pot') > 0) stoveBonus = 0.6;
  if (state.method === 'fry' && getUpgradeLevel(state, 'stove_fryer') > 0) stoveBonus = 0.4;

  const effectiveWarnPenalty = Math.max(
    0,
    warnItems.length * (methodObj.warnPenalty ?? 1) - seasoningMask * 0.75 - stoveBonus
  );

  // Recipe comparison
  const requiredIngs = recipe.ingredients || [];
  const matchedIngs = requiredIngs.filter((id) => wokIds.includes(id));
  const missingIngs = requiredIngs.filter((id) => !wokIds.includes(id));
  const extraNonWeird = wokIds.filter((id) => !requiredIngs.includes(id) && !ingMap[id]?.isWeird);

  const requiredSeas = state.prankEvent?.effect === 'lock_fishsauce'
    ? (recipe.seasonings || []).filter((s) => s !== 'fishsauce')
    : (recipe.seasonings || []);
  const matchedSeas = requiredSeas.filter((s) => activeSeasonings.includes(s));
  const missingSeas = requiredSeas.filter((s) => !activeSeasonings.includes(s));

  const methodMatch = state.method === recipe.method;
  const needsBasil = requiredIngs.includes('basil');
  const needsHorapha = requiredIngs.includes('horapha');
  const usedWrongTwinLeaf =
    (needsBasil && !wokIds.includes('basil') && wokIds.includes('horapha')) ||
    (needsHorapha && !wokIds.includes('horapha') && wokIds.includes('basil'));

  const rules = customer.rules || {};

  let stars = 3;
  let feedbackKey = 'mid';
  let mood = 'normal';
  let aura = 'mid';
  let exactMatch = false;
  let nameTagKey = 'improvisedTag';
  let highlightItem = { th: '', en: '' };

  if (wokItems.length === 0) {
    stars = 1;
    feedbackKey = 'empty';
    mood = 'angry';
    aura = 'bad';
    nameTagKey = '';
  } else if (spoiledItems.length > 0) {
    stars = 1;
    feedbackKey = 'spoil';
    mood = 'dead';
    aura = 'spoil';
    nameTagKey = 'spoilTag';
    const first = ingMap[spoiledItems[0].id];
    highlightItem = first?.name || { th: spoiledItems[0].id, en: spoiledItems[0].id };
  } else if (weirdItems.length > 0) {
    const first = ingMap[weirdItems[0].id];
    highlightItem = first?.name || { th: weirdItems[0].id, en: weirdItems[0].id };
    nameTagKey = 'weirdTag';
    feedbackKey = 'weird';

    if (rules.tolerateWeird) {
      // Weird eaters (Dr. Ton, Beam) love odd combos!
      stars = customer.id === 'beam' ? 5 : 4;
      mood = 'happy';
      aura = 'gold';
    } else {
      stars = state.prankEvent?.effect === 'weird_restock' ? 2 : 1;
      mood = 'angry';
      aura = 'bad';
    }
  } else if (!methodMatch) {
    stars = state.prankEvent?.effect === 'lock_stirfry' && recipe.method === 'stirfry' ? 3 : 2;
    feedbackKey = 'wrongMethod';
    mood = stars >= 3 ? 'normal' : 'angry';
    aura = 'bad';
    nameTagKey = 'wrongMethodTag';
  } else if (usedWrongTwinLeaf) {
    feedbackKey = 'twinLeaf';
    nameTagKey = 'improvisedTag';
    if (rules.spotTwinLeaf) {
      stars = 2;
      mood = 'angry';
      aura = 'bad';
    } else if (customer.group === 'weird_eater') {
      stars = 4;
      mood = 'happy';
      aura = 'mid';
    } else {
      stars = 3;
      mood = 'normal';
      aura = 'mid';
    }
  } else {
    const ingRatio = matchedIngs.length / Math.max(1, requiredIngs.length);
    const seaRatio = requiredSeas.length === 0 ? 1 : matchedSeas.length / requiredSeas.length;

    if (ingRatio === 1 && extraNonWeird.length === 0 && seaRatio === 1) {
      stars = 5;
      exactMatch = true;
    } else if (ingRatio === 1 && seaRatio >= 0.5) {
      stars = 4;
      exactMatch = extraNonWeird.length === 0;
    } else if (ingRatio >= 0.65) {
      stars = seaRatio >= 0.65 ? 4 : 3;
    } else if (ingRatio >= 0.34) {
      stars = seaRatio >= 0.5 ? 3 : 2;
    } else {
      stars = 2;
    }

    // Yellow-tag warn check
    let triggeredWarnFeedback = false;
    if (warnItems.length > 0) {
      const firstWarn = ingMap[warnItems[0].id];
      highlightItem = firstWarn?.name || { th: warnItems[0].id, en: warnItems[0].id };

      if (!rules.tolerateWarn && effectiveWarnPenalty > 0.35) {
        stars = Math.max(2, Math.min(2, stars - Math.ceil(effectiveWarnPenalty)));
        triggeredWarnFeedback = true;
      } else if (rules.tolerateWarn && effectiveWarnPenalty > 0.9) {
        stars = Math.max(3, stars - 1);
        triggeredWarnFeedback = true;
      } else if (rules.tolerateWarn && customer.group === 'weird_eater' && stars >= 4) {
        // Weird eaters shrug off yellow-tag items smoothly
        triggeredWarnFeedback = false;
      }
    }

    stars = Math.max(1, Math.min(5, Math.round(stars)));

    if (triggeredWarnFeedback) {
      feedbackKey = 'yellowWarn';
      mood = stars >= 3 ? 'normal' : 'angry';
      aura = stars >= 3 ? 'mid' : 'bad';
    } else if (stars === 5) {
      feedbackKey = 'perfect';
      mood = 'happy';
      aura = 'gold';
    } else if (stars === 4) {
      feedbackKey = 'good';
      mood = 'happy';
      aura = warnItems.length > 0 ? 'mid' : 'gold';
    } else if (stars === 3) {
      feedbackKey = 'mid';
      mood = 'normal';
      aura = 'mid';
    } else {
      feedbackKey = 'mid';
      mood = 'angry';
      aura = 'bad';
    }
  }

  // Determine clue / hint keyword for feedback & clue board
  const hintObj = { th: '', en: '' };
  if (missingIngs.length > 0) {
    const firstMiss = ingMap[missingIngs[0]];
    hintObj.th = firstMiss?.name?.th || missingIngs[0];
    hintObj.en = firstMiss?.name?.en || missingIngs[0];
  } else if (missingSeas.length > 0) {
    const firstSea = seaMap[missingSeas[0]];
    hintObj.th = firstSea?.name?.th || missingSeas[0];
    hintObj.en = firstSea?.name?.en || missingSeas[0];
  } else {
    hintObj.th = recipe.hintKeyword?.th || '';
    hintObj.en = recipe.hintKeyword?.en || '';
  }

  // Format customer review text in both languages
  const tplObj = customer.feedback?.[feedbackKey] || customer.feedback?.mid || { th: '', en: '' };
  const review = {
    th: formatTemplate(tplObj.th, {
      dish: recipe.name.th,
      method: data?.methods?.[state.method]?.name?.th || state.method,
      item: highlightItem.th,
      hint: hintObj.th
    }),
    en: formatTemplate(tplObj.en, {
      dish: recipe.name.en,
      method: data?.methods?.[state.method]?.name?.en || state.method,
      item: highlightItem.en,
      hint: hintObj.en
    })
  };

  // Dish title (real recipe name if exact/close match, else auto-generated fallback)
  const useRealName = exactMatch || (matchedIngs.length === requiredIngs.length && methodMatch && weirdItems.length === 0 && spoiledItems.length === 0 && !usedWrongTwinLeaf);
  const dishName = useRealName
    ? { th: recipe.name.th, en: recipe.name.en }
    : {
        th: buildDynamicDishName(data, state.method, wokItems, nameTagKey, 'th'),
        en: buildDynamicDishName(data, state.method, wokItems, nameTagKey, 'en')
      };

  // Payment calculation
  let pay = 0;
  if (!(stars === 1 && (spoiledItems.length > 0 || wokItems.length === 0))) {
    const starMult = { 1: 0.35, 2: 0.65, 3: 0.95, 4: 1.15, 5: 1.45 }[stars] ?? 0.9;
    const tipMult = stars >= 4 ? (rules.tipMultiplier || 1) : 1;
    const prankBonus = state.prankEvent && stars >= 3 ? 15 : 0;
    pay = Math.round((recipe.price || 65) * starMult * tipMult) + prankBonus;
  }

  state.money += pay;
  state.todayEarnings += pay;
  state.servedTotal += 1;
  state.servedToday += 1;
  state.totalStars += stars;

  const baseWeight = 2;
  const baseStar = data?.config?.startStars ?? 4.0;
  const ratingBefore = Number(state.rating ?? baseStar);
  state.rating = Number(((baseStar * baseWeight + state.totalStars) / (baseWeight + state.servedTotal)).toFixed(2));

  // Update recipe book (never spoils full ingredients — stores bestStars + optional clue board hints)
  const prevRec = state.recipeBook[recipe.id] || {
    discovered: true,
    bestStars: 0,
    timesServed: 0,
    clues: []
  };
  const clues = Array.isArray(prevRec.clues) ? [...prevRec.clues] : [];
  if (stars < 5 && getUpgradeLevel(state, 'helper_hintboard') > 0 && hintObj.th) {
    if (!clues.some((c) => c.th === hintObj.th)) {
      clues.push({ th: hintObj.th, en: hintObj.en });
      if (clues.length > 3) clues.shift();
    }
  }
  state.recipeBook[recipe.id] = {
    discovered: true,
    bestStars: Math.max(prevRec.bestStars || 0, stars),
    timesServed: (prevRec.timesServed || 0) + 1,
    clues
  };

  // Update customer story episode progression
  const prevEp = state.customerEpisodes[customer.id] || {
    visits: 0,
    episode: 0,
    lastResult: null,
    lastRecipeId: null
  };
  const nextVisits = prevEp.visits + 1;
  const epNum = Math.min(3, nextVisits);
  const storyEntry = (customer.storyArc || []).find((s) => s.episode === epNum) || null;
  const isGoodOutcome = stars >= 4;
  const storyAfter = storyEntry
    ? (isGoodOutcome ? storyEntry.afterGood : storyEntry.afterBad)
    : null;

  state.customerEpisodes[customer.id] = {
    visits: nextVisits,
    episode: epNum,
    lastResult: isGoodOutcome ? 'good' : 'bad',
    lastRecipeId: recipe.id
  };
  state.lastServedRecipeId = recipe.id;

  // Consume wok items from fridge (remove descending so indices remain valid)
  const wokSnapshot = wokItems.map((it) => ({ id: it.id, stage: it.stage }));
  const seasoningsSnapshot = { ...state.seasonings };
  const sortedDesc = [...wokIndices].sort((a, b) => b - a);
  for (const idx of sortedDesc) {
    state.fridge.splice(idx, 1);
  }
  state.wok = [];
  state.seasonings = createEmptySeasonings();

  if (state.day === 1 && state.queueIndex === 0) {
    state.spotlightStep = 0;
  }

  const hiaBucket =
    feedbackKey === 'spoil' ? 'spoil' :
    stars === 5 ? 'perfect' :
    stars === 4 ? 'good' :
    stars === 3 ? 'mid' : 'bad';

  // One plain line saying why the stars came out this way (shown on the receipt)
  const reasonPick = (() => {
    switch (feedbackKey) {
      case 'empty': return ['reasonEmpty'];
      case 'spoil': return ['reasonSpoil'];
      case 'weird': return [stars >= 4 ? 'reasonWeirdOk' : 'reasonWeird'];
      case 'wrongMethod': return ['reasonWrongMethod'];
      case 'twinLeaf': return ['reasonTwin'];
      case 'yellowWarn': return ['reasonWarn', { count: warnItems.length }];
      case 'perfect': return ['reasonPerfect'];
      default: break;
    }
    const missIng = requiredIngs.length - matchedIngs.length;
    const missSea = requiredSeas.length - matchedSeas.length;
    if (missIng > 0) return ['reasonMissing', { count: missIng }];
    if (missSea > 0) return ['reasonMissingSea', { count: missSea }];
    if (extraNonWeird.length > 0) return ['reasonExtra', { count: extraNonWeird.length }];
    return ['reasonGood'];
  })();
  const starReason = reasonPick ? {
    th: formatTemplate(data?.ui?.th?.[reasonPick[0]] || '', reasonPick[1] || {}),
    en: formatTemplate(data?.ui?.en?.[reasonPick[0]] || data?.ui?.th?.[reasonPick[0]] || '', reasonPick[1] || {})
  } : null;

  const receipt = {
    day: state.day,
    starReason,
    queueNum: state.queueIndex + 1,
    queueTotal: state.queue.length,
    customerId: customer.id,
    recipeId: recipe.id,
    method: state.method,
    wokSnapshot,
    seasoningsSnapshot,
    stars,
    ratingBefore,
    ratingAfter: state.rating,
    mood,
    aura,
    pay,
    dishName,
    review,
    highlightTerm: feedbackKey === 'mid' ? hintObj : highlightItem,
    hiaComment: pickHiaComment(data, hiaBucket, rng),
    storyAfter,
    episode: epNum,
    prankBadge: state.prankEvent ? state.prankEvent.receiptBadge : null,
    exactMatch,
    feedbackKey
  };

  state.lastReceipt = receipt;
  state.phase = 'receipt';
  return receipt;
}

export function nextCustomer(state, data) {
  if (state.queueIndex + 1 < state.queue.length) {
    state.queueIndex += 1;
    state.lastReceipt = null;
    state.wok = [];
    state.seasonings = createEmptySeasonings();
    state.method = state.prankEvent?.effect === 'lock_stirfry' ? 'boil' : 'stirfry';
    state.phase = 'stove';
    return { phase: 'stove', queueIndex: state.queueIndex };
  }

  // End of day
  const finalDay = data?.config?.days ?? 14;
  if (!state.endless && state.day >= finalDay) {
    const ending = evaluateEnding(state, data);
    state.endingId = ending.id;
    state.phase = 'ending';
    return { phase: 'ending', ending };
  }

  state.phase = 'night';
  return { phase: 'night' };
}

export function evaluateEnding(state, data) {
  const endings = data?.endings || [];
  const legend = endings.find((e) => e.id === 'legend');
  const survivor = endings.find((e) => e.id === 'survivor');
  const bankrupt = endings.find((e) => e.id === 'bankrupt') || endings[endings.length - 1];

  if (legend && state.money >= (legend.minMoney ?? 5100) && state.rating >= (legend.minStars ?? 4.5)) {
    return legend;
  }
  if (survivor && state.money >= (survivor.minMoney ?? 600) && state.rating >= (survivor.minStars ?? 3.0)) {
    return survivor;
  }
  return bankrupt || { id: 'bankrupt', title: { th: 'จบเกม', en: 'Game Over' } };
}

export function buyUpgrade(state, data, upgradeId) {
  const upgrade = (data?.upgrades || []).find((u) => u.id === upgradeId);
  if (!upgrade) return { ok: false, reason: 'invalid_upgrade' };

  const currentLevel = getUpgradeLevel(state, upgradeId);
  if (currentLevel >= (upgrade.maxLevel || 1)) {
    return { ok: false, reason: 'max_level' };
  }

  const cost = getUpgradeCost(upgrade, currentLevel);
  if (state.money < cost) {
    return { ok: false, reason: 'not_enough_money', cost };
  }

  state.money -= cost;
  state.upgrades[upgradeId] = currentLevel + 1;

  if (upgradeId === 'helper_blackbag') {
    state.freeTrashLeft = Math.max(state.freeTrashLeft, 2);
  }
  if (upgradeId === 'helper_phone') {
    // Bonus calls from the upgrade are usable right away
    state.riderCallsLeft += getRiderCallsMax(state, data) - getRiderCallsMax({ upgrades: { ...state.upgrades, helper_phone: currentLevel } }, data);
  }

  return {
    ok: true,
    upgradeId,
    level: state.upgrades[upgradeId],
    cost,
    money: state.money
  };
}

export function advanceToNextDay(state, data, rng = Math.random) {
  const finalDay = data?.config?.days ?? 14;
  if (!state.endless && state.day >= finalDay) {
    const ending = evaluateEnding(state, data);
    state.endingId = ending.id;
    state.phase = 'ending';
    return { ended: true, ending, state };
  }

  state.day += 1;
  startDay(state, data, rng);
  return { ended: false, state };
}

export function enterEndlessMode(state) {
  state.endless = true;
  if (state.phase === 'ending') {
    state.phase = 'night';
  }
  return state;
}
