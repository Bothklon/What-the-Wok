#!/usr/bin/env node
'use strict';

/**
 * 150-Run Balance Simulator for "ครัววุ่นวายของไอเฮียต้อม · What the Wok, Hia Tom!"
 * Simulates 3 distinct playstyles (50 runs each = 150 runs total):
 *   1. master   : knows all 20 recipes, avoids spoil/weird (except weird_eater), buys upgrades smartly
 *   2. casual   : knows ~65% recipes, sometimes misses a seasoning or uses yellow-tag items, buys varied upgrades
 *   3. messy    : improvises frequently, misses ingredients/methods ~45%, sometimes serves weird/bad dishes
 *
 * Usage: node tools/simulate.js [--runs 150]
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function avg(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function pct(n, total) {
  return total ? `${((n / total) * 100).toFixed(1)}%` : '0.0%';
}

async function runSimulation() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/game_data.json'), 'utf8'));
  const engine = await import(pathToFileURL(path.join(ROOT, 'js/engine.js')).href);

  const runsArgIdx = process.argv.indexOf('--runs');
  const totalRuns = runsArgIdx > -1 ? Math.max(30, Number(process.argv[runsArgIdx + 1]) || 150) : 150;
  const perStyle = Math.floor(totalRuns / 3);

  const ingMap = Object.fromEntries(data.ingredients.map((i) => [i.id, i]));
  const recipeMap = Object.fromEntries(data.recipes.map((r) => [r.id, r]));
  const custMap = Object.fromEntries(data.customers.map((c) => [c.id, c]));

  const styles = ['master', 'casual', 'messy'];
  const summaryByStyle = {};
  const globalEndings = { legend: 0, survivor: 0, bankrupt: 0 };
  const recipesSeen = new Set();
  const customersSeen = new Set();
  const upgradesBoughtCounts = Object.fromEntries(data.upgrades.map((u) => [u.id, 0]));
  const trackBoughtCounts = { fridge: 0, stove: 0, helper: 0, front: 0 };
  let runtimeAnomalies = [];
  let totalDishesServed = 0;
  let totalPrankDays = 0;
  let invalidPrankDays = 0;
  let totalSpoiledSeen = 0;
  let totalWarnSeen = 0;
  let totalOverflowMornings = 0;
  let customersReachedEp3 = 0;

  for (const style of styles) {
    const results = [];

    for (let r = 0; r < perStyle; r++) {
      const seed = (styles.indexOf(style) + 1) * 100000 + r * 7919 + 42;
      const rng = makeRng(seed);
      const state = engine.createInitialState(data);
      engine.startDay(state, data, rng);

      let minMoney = state.money;
      let day7Money = 0;
      let trashedCount = 0;
      let riderOrders = 0;
      let prankCount = 0;
      let upgradesPurchased = 0;

      for (let day = 1; day <= (data.config.days || 14); day++) {
        if (state.crushedOnMorning) totalOverflowMornings += 1;
        if (state.prankEvent) {
          prankCount += 1;
          totalPrankDays += 1;
          if (day < (data.config.prankDayMin || 4)) {
            invalidPrankDays += 1;
          }
        }
        // Check consecutive prank days
        for (let i = 1; i < state.prankDaysUsed.length; i++) {
          if (state.prankDaysUsed[i] - state.prankDaysUsed[i - 1] === 1) {
            invalidPrankDays += 1;
          }
        }

        // Count warn/spoil in morning fridge
        for (const it of state.fridge) {
          if (it.stage === 'warn') totalWarnSeen += 1;
          if (it.stage === 'spoil') totalSpoiledSeen += 1;
        }

        // Morning fridge management
        if (style === 'master' || style === 'casual') {
          // Trash spoiled items (always if free bag, or if master/casual has spare money)
          for (let i = state.fridge.length - 1; i >= 0; i--) {
            if (state.fridge[i].stage === 'spoil') {
              if (state.freeTrashLeft > 0 || (style === 'master' && state.money >= 60) || (style === 'casual' && rng() < 0.65)) {
                engine.trashFridgeItem(state, data, i);
                trashedCount += 1;
              }
            }
          }
          // Freeze valuable fresh items if freezer owned
          if (engine.getFreezerCapacity(state, data) > 0) {
            const meatIdx = state.fridge.findIndex((it) => !it.frozen && it.stage === 'fresh' && ingMap[it.id]?.category === 'meat');
            if (meatIdx >= 0) engine.toggleFreezeItem(state, data, meatIdx);
          }
        }

        state.phase = 'stove';

        // Serve today's queue
        for (let q = 0; q < state.queue.length; q++) {
          const order = engine.getCurrentOrder(state);
          if (!order) break;
          recipesSeen.add(order.recipeId);
          customersSeen.add(order.customerId);

          const recipe = recipeMap[order.recipeId];
          const customer = custMap[order.customerId];

          // Choose cooking method
          if (style === 'master') {
            if (!(recipe.method === 'stirfry' && state.prankEvent?.effect === 'lock_stirfry')) {
              engine.setMethod(state, recipe.method);
            } else {
              engine.setMethod(state, 'fry');
            }
          } else if (style === 'casual') {
            const pickCorrect = rng() < 0.88;
            const target = pickCorrect ? recipe.method : ['stirfry', 'boil', 'fry'][Math.floor(rng() * 3)];
            const res = engine.setMethod(state, target);
            if (!res.ok) engine.setMethod(state, 'boil');
          } else {
            const target = rng() < 0.65 ? recipe.method : ['stirfry', 'boil', 'fry'][Math.floor(rng() * 3)];
            const res = engine.setMethod(state, target);
            if (!res.ok) engine.setMethod(state, 'boil');
          }

          // Rider phone rescue for master/casual when missing a required ingredient
          if ((style === 'master' || (style === 'casual' && rng() < 0.5)) && state.riderCallsLeft > 0) {
            const missing = recipe.ingredients.find((id) => !state.fridge.some((f) => f.id === id && f.stage !== 'spoil'));
            if (missing) {
              const res = engine.orderRiderItem(state, data, missing);
              if (res.ok) riderOrders += 1;
            }
          }

          // Pick ingredients for wok
          const chosenIndices = [];
          const pickBestIndex = (ingId, allowWarn) => {
            let idx = state.fridge.findIndex((f, i) => !chosenIndices.includes(i) && f.id === ingId && f.stage === 'fresh');
            if (idx < 0 && allowWarn) {
              idx = state.fridge.findIndex((f, i) => !chosenIndices.includes(i) && f.id === ingId && f.stage === 'warn');
            }
            return idx;
          };

          if (style === 'master' && customer.rules?.tolerateWeird && state.fridge.some((f) => ingMap[f.id]?.isWeird && f.stage !== 'spoil') && rng() < 0.35) {
            // Cleverly dump weird item on weird_eater!
            const wIdx = state.fridge.findIndex((f) => ingMap[f.id]?.isWeird && f.stage !== 'spoil');
            if (wIdx >= 0) chosenIndices.push(wIdx);
          } else if (style === 'master') {
            for (const reqId of recipe.ingredients) {
              const idx = pickBestIndex(reqId, true);
              if (idx >= 0) chosenIndices.push(idx);
            }
            // If completely missing items, grab non-spoil, non-weird fallback
            if (chosenIndices.length === 0) {
              const fb = state.fridge.findIndex((f) => f.stage !== 'spoil' && !ingMap[f.id]?.isWeird);
              if (fb >= 0) chosenIndices.push(fb);
            }
          } else if (style === 'casual') {
            for (const reqId of recipe.ingredients) {
              if (rng() < 0.82) {
                const idx = pickBestIndex(reqId, true);
                if (idx >= 0) chosenIndices.push(idx);
              }
            }
            if (chosenIndices.length < 2) {
              const fb = state.fridge.findIndex((f, i) => !chosenIndices.includes(i) && f.stage !== 'spoil' && !ingMap[f.id]?.isWeird);
              if (fb >= 0) chosenIndices.push(fb);
            }
          } else {
            // messy: partial recipe + random items (occasionally weird/spoil)
            for (const reqId of recipe.ingredients) {
              if (rng() < 0.55) {
                const idx = pickBestIndex(reqId, true);
                if (idx >= 0) chosenIndices.push(idx);
              }
            }
            while (chosenIndices.length < Math.min(2, state.fridge.length)) {
              const idx = state.fridge.findIndex((f, i) => !chosenIndices.includes(i) && (rng() < 0.88 ? f.stage !== 'spoil' : true));
              if (idx < 0) break;
              chosenIndices.push(idx);
            }
          }

          for (const idx of chosenIndices.slice(0, 4)) {
            engine.toggleWokItem(state, idx);
          }

          // Seasonings
          const hasWarnInWok = state.wok.some((idx) => state.fridge[idx]?.stage === 'warn');
          if (style === 'master') {
            for (const sea of recipe.seasonings) engine.toggleSeasoning(state, sea);
            if (hasWarnInWok) {
              if (!state.seasonings.chilipowder) engine.toggleSeasoning(state, 'chilipowder');
              if (!state.seasonings.msg) engine.toggleSeasoning(state, 'msg');
            }
          } else if (style === 'casual') {
            for (const sea of recipe.seasonings) {
              if (rng() < 0.72) engine.toggleSeasoning(state, sea);
            }
            if (hasWarnInWok && rng() < 0.5 && !state.seasonings.chilipowder) {
              engine.toggleSeasoning(state, 'chilipowder');
            }
          } else {
            for (const sea of recipe.seasonings) {
              if (rng() < 0.45) engine.toggleSeasoning(state, sea);
            }
          }

          const receipt = engine.serveCurrentDish(state, data, rng);
          totalDishesServed += 1;

          // Validate runtime sanity
          if (!receipt || Number.isNaN(state.money) || Number.isNaN(state.rating) || Number.isNaN(receipt.pay)) {
            runtimeAnomalies.push(`NaN or null receipt on style=${style} run=${r} day=${day}`);
          }
          if (/\b(undefined|NaN|null)\b|\{\w+\}/.test(`${receipt?.dishName?.th} ${receipt?.dishName?.en} ${receipt?.review?.th} ${receipt?.review?.en}`)) {
            runtimeAnomalies.push(`String leak in receipt on style=${style} run=${r} day=${day}: ${receipt?.review?.th}`);
          }

          if (state.money < minMoney) minMoney = state.money;
          engine.nextCustomer(state, data);
        }

        if (day === 7) day7Money = state.money;

        // Night upgrade shopping (Days 1..13)
        if (state.phase === 'night') {
          const priority = style === 'master'
            ? ['fridge_seal', 'fridge_expand', 'helper_blackbag', 'fridge_expand', 'helper_phone', 'stove_wok', 'front_sign', 'front_chairs', 'stove_pot', 'fridge_freezer', 'stove_fryer', 'helper_hintboard']
            : style === 'casual'
            ? [...data.upgrades.map((u) => u.id)].sort(() => rng() - 0.5)
            : ['helper_hintboard', 'stove_wok', 'fridge_seal', 'helper_blackbag'];

          const reserve = style === 'master' ? 100 : (style === 'casual' ? 140 : 260);
          // Master stops spending late in the run only when cash is dangerously low (not tied to the legend target)
          const allowBuy = !(style === 'master' && day >= 11 && state.money < 1900);

          if (allowBuy) {
            for (const upId of priority) {
              const upg = data.upgrades.find((u) => u.id === upId);
              if (!upg) continue;
              const lv = engine.getUpgradeLevel(state, upId);
              if (lv >= upg.maxLevel) continue;
              const cost = engine.getUpgradeCost(upg, lv);
              if (state.money - cost >= reserve) {
                const res = engine.buyUpgrade(state, data, upId);
                if (res.ok) {
                  upgradesPurchased += 1;
                  upgradesBoughtCounts[upId] += 1;
                  trackBoughtCounts[upg.track] += 1;
                  if (style !== 'master') break; // casual/messy buys at most 1 per night
                }
              }
            }
          }

          if (state.money < minMoney) minMoney = state.money;
          engine.advanceToNextDay(state, data, rng);
        }
      }

      const endingId = state.endingId || engine.evaluateEnding(state, data).id;
      globalEndings[endingId] = (globalEndings[endingId] || 0) + 1;

      const ep3Count = Object.values(state.customerEpisodes).filter((e) => e.episode >= 3).length;
      if (ep3Count > 0) customersReachedEp3 += ep3Count;

      results.push({
        endingId,
        finalMoney: state.money,
        minMoney,
        day7Money,
        rating: state.rating,
        upgradesPurchased,
        trashedCount,
        riderOrders,
        prankCount,
        discoveredRecipes: Object.keys(state.recipeBook).length,
        ep3Count
      });
    }

    if (process.argv.includes('--dump')) {
      fs.writeFileSync(path.join(require('os').tmpdir(), `wtw-sim-${style}.json`), JSON.stringify(results.map((x) => ({ m: x.finalMoney, r: Number(x.rating.toFixed(3)) }))));
    }

    const endings = { legend: 0, survivor: 0, bankrupt: 0 };
    for (const x of results) endings[x.endingId] = (endings[x.endingId] || 0) + 1;

    summaryByStyle[style] = {
      runs: results.length,
      endings,
      avgMoney: Math.round(avg(results.map((x) => x.finalMoney))),
      minFinalMoney: Math.min(...results.map((x) => x.finalMoney)),
      maxFinalMoney: Math.max(...results.map((x) => x.finalMoney)),
      avgDay7Money: Math.round(avg(results.map((x) => x.day7Money))),
      negativeRuns: results.filter((x) => x.minMoney < 0).length,
      avgRating: Number(avg(results.map((x) => x.rating)).toFixed(2)),
      avgUpgrades: Number(avg(results.map((x) => x.upgradesPurchased)).toFixed(2)),
      avgPranks: Number(avg(results.map((x) => x.prankCount)).toFixed(2)),
      avgRecipesDiscovered: Number(avg(results.map((x) => x.discoveredRecipes)).toFixed(1)),
      avgEp3Customers: Number(avg(results.map((x) => x.ep3Count)).toFixed(1))
    };
  }

  console.log(`=== What the Wok · Balance Simulation (${perStyle * 3} runs, ${totalDishesServed} dishes) ===\n`);
  const totalUpgradeLevels = (data.upgrades || []).reduce((sum, u) => sum + (u.maxLevel || 1), 0);
  for (const style of styles) {
    const s = summaryByStyle[style];
    console.log(`[${style.toUpperCase()}] (${s.runs} runs)`);
    console.log(`  Endings   : legend=${s.endings.legend} (${pct(s.endings.legend, s.runs)}), survivor=${s.endings.survivor} (${pct(s.endings.survivor, s.runs)}), bankrupt=${s.endings.bankrupt} (${pct(s.endings.bankrupt, s.runs)})`);
    console.log(`  Money     : Day7 avg ฿${s.avgDay7Money} | Final avg ฿${s.avgMoney} (range ฿${s.minFinalMoney}..฿${s.maxFinalMoney}) | Went negative: ${s.negativeRuns}/${s.runs}`);
    console.log(`  Rating    : avg ★${s.avgRating} | Upgrades avg: ${s.avgUpgrades}/${totalUpgradeLevels} | Pranks avg: ${s.avgPranks}/run`);
    console.log(`  Content   : recipes seen avg ${s.avgRecipesDiscovered}/20 | customers reaching Ep3 avg ${s.avgEp3Customers}/10\n`);
  }

  const allRuns = perStyle * 3;
  console.log('[OVERALL DISTRIBUTION]');
  console.log(`  Legend   : ${globalEndings.legend}/${allRuns} (${pct(globalEndings.legend, allRuns)})`);
  console.log(`  Survivor : ${globalEndings.survivor}/${allRuns} (${pct(globalEndings.survivor, allRuns)})`);
  console.log(`  Bankrupt : ${globalEndings.bankrupt}/${allRuns} (${pct(globalEndings.bankrupt, allRuns)})`);
  console.log(`  Coverage : recipes ${recipesSeen.size}/20, customers ${customersSeen.size}/10`);
  console.log(`  Tracks   : fridge=${trackBoughtCounts.fridge}, stove=${trackBoughtCounts.stove}, helper=${trackBoughtCounts.helper}, front=${trackBoughtCounts.front}`);
  console.log(`  Fridge   : warn items seen=${totalWarnSeen}, spoiled seen=${totalSpoiledSeen}, overflow mornings=${totalOverflowMornings}`);
  console.log(`  Pranks   : total=${totalPrankDays} (avg ${(totalPrankDays / allRuns).toFixed(2)}/run), invalid prank timing=${invalidPrankDays}`);
  console.log(`  Anomalies: ${runtimeAnomalies.length}`);

  // Balance Flags (per QA spec: flag 0% or >90% extreme endings, broken coverage, NaNs, dead tracks)
  const flags = [];
  if (runtimeAnomalies.length > 0) flags.push(`Runtime anomalies detected: ${runtimeAnomalies.slice(0, 3).join('; ')}`);
  if (invalidPrankDays > 0) flags.push(`Prank timing rule violated ${invalidPrankDays} times`);
  if (recipesSeen.size < 20) flags.push(`Not all 20 recipes appeared (${recipesSeen.size}/20)`);
  if (customersSeen.size < 10) flags.push(`Not all 10 customers appeared (${customersSeen.size}/10)`);

  for (const [eid, cnt] of Object.entries(globalEndings)) {
    const rate = cnt / allRuns;
    if (rate === 0 || rate > 0.90) {
      flags.push(`Extreme overall ending rate for "${eid}": ${pct(cnt, allRuns)} (${cnt}/${allRuns})`);
    }
  }
  for (const [tr, cnt] of Object.entries(trackBoughtCounts)) {
    if (cnt === 0) flags.push(`Upgrade track "${tr}" was never purchased`);
  }
  if (summaryByStyle.master.endings.legend / perStyle < 0.5) {
    flags.push(`Master playstyle only reached legend ${pct(summaryByStyle.master.endings.legend, perStyle)} (may be too tight for 14-day economy)`);
  }
  if (summaryByStyle.casual.negativeRuns / perStyle > 0.3) {
    flags.push(`Casual playstyle went into negative money in ${pct(summaryByStyle.casual.negativeRuns, perStyle)} of runs`);
  }

  console.log('\n[BALANCE FLAGS]');
  if (flags.length === 0) {
    console.log('  None — all balance checks within healthy bounds!');
  } else {
    flags.forEach((f) => console.log(`  [FLAG] ${f}`));
    process.exitCode = 1;
  }
}

runSimulation().catch((err) => {
  console.error(err);
  process.exit(1);
});
