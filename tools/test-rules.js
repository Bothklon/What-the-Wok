#!/usr/bin/env node
'use strict';

/**
 * Comprehensive Rule, Data, Cross-File & Engine Integrity Tests
 * for "ครัววุ่นวายของไอเฮียต้อม · What the Wok, Hia Tom!"
 * Usage: node tools/test-rules.js
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');

let passed = 0;
let failed = 0;
const failures = [];
const warnings = [];

function check(cond, name, detail = '') {
  if (cond) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(detail ? `${name} — ${detail}` : name);
    console.error(`  [FAIL] ${name}${detail ? ` (${detail})` : ''}`);
  }
}

function warn(name, detail = '') {
  warnings.push(detail ? `${name} — ${detail}` : name);
  console.warn(`  [WARN] ${name}${detail ? ` (${detail})` : ''}`);
}

function makeRng(seed = 123456) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function extractPlaceholders(str) {
  return [...String(str || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

async function main() {
  console.log('=== What the Wok · test-rules.js ===\n');

  // ---------------------------------------------------------------------------
  // 1. Load data/game_data.json & modules
  // ---------------------------------------------------------------------------
  console.log('1. Loading game_data.json & ES modules...');
  const rawJson = readText('data/game_data.json');
  let data;
  try {
    data = JSON.parse(rawJson);
    check(true, 'game_data.json parses as valid JSON');
  } catch (err) {
    check(false, 'game_data.json parses as valid JSON', err.message);
    process.exit(1);
  }

  const engine = await import(pathToFileURL(path.join(ROOT, 'js/engine.js')).href);
  const art = await import(pathToFileURL(path.join(ROOT, 'js/art.js')).href);
  const audio = await import(pathToFileURL(path.join(ROOT, 'js/audio.js')).href);
  check(Boolean(engine && art && audio), 'ES modules (engine.js, art.js, audio.js) import cleanly in Node');

  const engineSrc = readText('js/engine.js');
  const uiSrc = readText('js/ui.js');
  const mainSrc = readText('js/main.js');
  const artSrc = readText('js/art.js');
  const audioSrc = readText('js/audio.js');
  const indexHtml = readText('index.html');

  // ---------------------------------------------------------------------------
  // 2. Data Integrity & Localization Audit
  // ---------------------------------------------------------------------------
  console.log('2. Validating data/game_data.json schema, IDs & bilingual rules...');

  const requiredTopKeys = [
    'meta', 'config', 'categories', 'methods', 'ingredients', 'seasonings',
    'recipes', 'customers', 'morningNotes', 'prankEvents', 'upgrades',
    'hiaComments', 'fallbackNames', 'endings', 'ui'
  ];
  for (const k of requiredTopKeys) {
    check(data[k] !== undefined && data[k] !== null, `top-level key "${k}" exists`);
  }

  // Deep scan for null, undefined, or template leak strings
  const badValuePaths = [];
  function walkData(node, curPath) {
    if (node === null || node === undefined) {
      badValuePaths.push(`${curPath} is ${node}`);
      return;
    }
    if (typeof node === 'string') {
      if (/\b(undefined|NaN|null)\b|\[object Object\]/.test(node)) {
        badValuePaths.push(`${curPath} contains bad literal: "${node}"`);
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((v, i) => walkData(v, `${curPath}[${i}]`));
    } else if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        walkData(v, curPath ? `${curPath}.${k}` : k);
      }
    }
  }
  walkData(data, '');
  check(badValuePaths.length === 0, 'No null/undefined/NaN/[object Object] values anywhere in game_data.json', badValuePaths.slice(0, 5).join('; '));

  // Config values per V1_Brief
  const cfg = data.config || {};
  check(cfg.days === 14, 'config.days === 14', `got ${cfg.days}`);
  check(cfg.day1Queue === 3, 'config.day1Queue === 3', `got ${cfg.day1Queue}`);
  check(cfg.queueMin === 3 && cfg.queueMax === 4, 'config.queueMin/Max === 3..4', `got ${cfg.queueMin}..${cfg.queueMax}`);
  check(cfg.fridgeStartSlots === 15 && cfg.fridgeMaxSlots === 21, 'config.fridge slots 15..21', `got ${cfg.fridgeStartSlots}..${cfg.fridgeMaxSlots}`);
  check(cfg.wokMaxSlots === 4, 'config.wokMaxSlots === 4', `got ${cfg.wokMaxSlots}`);
  check(cfg.startMoney === 300, 'config.startMoney === 300', `got ${cfg.startMoney}`);
  check(cfg.trashPenalty === 20, 'config.trashPenalty === 20', `got ${cfg.trashPenalty}`);
  check(cfg.morningShortMin === 0 && cfg.morningShortMax === 3 && cfg.day1Restock === 13, 'config.morningRestock tops up to capacity minus 0..3 (Day 1 = 13)', `got ${cfg.morningRestockMin}..${cfg.morningRestockMax}`);

  // 26 Ingredients
  const expectedIngIds = [
    'pork', 'pork_slice', 'chicken', 'shrimp', 'squid', 'egg',
    'basil', 'horapha', 'chili', 'tomyum_herb', 'kale', 'cabbage',
    'yardlong', 'mushroom', 'onion_scallion', 'tomato',
    'tofu', 'canned_fish', 'chinese_sausage', 'muyor',
    'durian', 'grass_jelly', 'instant_noodle', 'century_egg', 'pickled_mango', 'fermented_fish'
  ];
  const actualIngIds = (data.ingredients || []).map((i) => i.id);
  check(actualIngIds.length === 26, 'ingredients count === 26', `got ${actualIngIds.length}`);
  check(
    expectedIngIds.every((id) => actualIngIds.includes(id)) && actualIngIds.every((id) => expectedIngIds.includes(id)),
    'all 26 ingredient IDs match V1_Brief exactly'
  );
  const ingSet = new Set(actualIngIds);
  for (const ing of data.ingredients || []) {
    check(Boolean(ing.name?.th && ing.name?.en), `ingredient "${ing.id}" has th & en names`);
    check(typeof ing.isWeird === 'boolean', `ingredient "${ing.id}" has boolean isWeird`);
    check(typeof ing.baseCost === 'number' && ing.baseCost > 0, `ingredient "${ing.id}" has baseCost > 0`);
    check(Boolean(data.categories?.[ing.category]), `ingredient "${ing.id}" category "${ing.category}" exists in data.categories`);
  }

  // 6 Seasonings
  const expectedSeaIds = ['fishsauce', 'oyster', 'sugar', 'chilipowder', 'lime', 'msg'];
  const actualSeaIds = (data.seasonings || []).map((s) => s.id);
  check(actualSeaIds.length === 6, 'seasonings count === 6', `got ${actualSeaIds.length}`);
  check(expectedSeaIds.every((id) => actualSeaIds.includes(id)), 'all 6 seasoning IDs match V1_Brief');
  const seaSet = new Set(actualSeaIds);
  for (const s of data.seasonings || []) {
    check(Boolean(s.name?.th && s.name?.en && s.color && s.icon), `seasoning "${s.id}" has name/color/icon`);
    check(typeof s.maskPower === 'number', `seasoning "${s.id}" has numeric maskPower`);
  }

  // 20 Recipes
  const expectedRecipeIds = [
    'kaprao_pork', 'kaprao_shrimp', 'kaprao_squid', 'kaprao_canned', 'horapha_chicken',
    'pad_cha_seafood', 'kale_pork', 'cabbage_fishsauce', 'chili_paste_shrimp', 'tofu_pork',
    'tomyum_shrimp', 'tomyum_canned', 'tom_saap_chicken', 'tomyum_seafood', 'clear_soup_tofu',
    'garlic_pork', 'garlic_chicken', 'omelet_pork', 'omelet_deluxe', 'crispy_sausage_muyor'
  ];
  const actualRecipeIds = (data.recipes || []).map((r) => r.id);
  check(actualRecipeIds.length === 20, 'recipes count === 20', `got ${actualRecipeIds.length}`);
  check(
    expectedRecipeIds.every((id) => actualRecipeIds.includes(id)) && actualRecipeIds.every((id) => expectedRecipeIds.includes(id)),
    'all 20 recipe IDs match V1_Brief exactly'
  );
  const methodCounts = { stirfry: 0, boil: 0, fry: 0 };
  for (const r of data.recipes || []) {
    methodCounts[r.method] = (methodCounts[r.method] || 0) + 1;
    check(Boolean(data.methods?.[r.method]), `recipe "${r.id}" has valid method "${r.method}"`);
    check(Array.isArray(r.ingredients) && r.ingredients.length >= 2 && r.ingredients.length <= 4, `recipe "${r.id}" has 2..4 ingredients`);
    check(r.ingredients.every((id) => ingSet.has(id)), `recipe "${r.id}" ingredients all exist in 26 ingredients`);
    check(Array.isArray(r.seasonings) && r.seasonings.every((id) => seaSet.has(id)), `recipe "${r.id}" seasonings all exist in 6 seasonings`);
    check(Boolean(r.name?.th && r.name?.en && r.hintKeyword?.th && r.hintKeyword?.en), `recipe "${r.id}" has bilingual name & hintKeyword`);
    check(typeof r.price === 'number' && r.price > 0, `recipe "${r.id}" has price > 0`);
    check(Number.isInteger(r.unlockDay) && r.unlockDay >= 1 && r.unlockDay <= 14, `recipe "${r.id}" unlockDay in 1..14`);
  }
  check(methodCounts.stirfry === 10 && methodCounts.boil === 5 && methodCounts.fry === 5, 'recipes split 10 stirfry / 5 boil / 5 fry', JSON.stringify(methodCounts));
  check(data.recipes.filter((r) => r.unlockDay === 1).length >= 5, 'at least 5 recipes unlocked on Day 1');

  // 10 Customers + Oracle taboo + Story arcs
  const expectedCustIds = ['lung_chai', 'jack_win', 'mind', 'pa_toi', 'sia_peng', 'dr_ton', 'beam', 'khun_kong', 'pam', 'oracle'];
  const actualCustIds = (data.customers || []).map((c) => c.id);
  check(actualCustIds.length === 10, 'customers count === 10', `got ${actualCustIds.length}`);
  check(
    expectedCustIds.every((id) => actualCustIds.includes(id)) && actualCustIds.every((id) => expectedCustIds.includes(id)),
    'all 10 customer IDs match V1_Brief exactly'
  );
  const validGroups = new Set(['kind', 'gold_tongue', 'weird_eater', 'chaotic']);
  const requiredFeedbackKeys = ['perfect', 'good', 'mid', 'wrongMethod', 'twinLeaf', 'yellowWarn', 'weird', 'spoil', 'empty'];
  for (const c of data.customers || []) {
    check(validGroups.has(c.group), `customer "${c.id}" has valid group "${c.group}"`);
    check(Boolean(c.name?.th && c.name?.en && c.title?.th && c.title?.en), `customer "${c.id}" has bilingual name & title`);
    check(Array.isArray(c.orders?.th) && c.orders.th.length > 0 && c.orders.th.length === c.orders?.en?.length, `customer "${c.id}" has matching orders th/en`);
    for (const fk of requiredFeedbackKeys) {
      const f = c.feedback?.[fk];
      check(Boolean(f?.th && f?.en), `customer "${c.id}" feedback.${fk} has th & en`);
      if (f?.th && f?.en) {
        const pTh = extractPlaceholders(f.th).join(',');
        const pEn = extractPlaceholders(f.en).join(',');
        check(pTh === pEn, `customer "${c.id}" feedback.${fk} placeholders match (${pTh} vs ${pEn})`);
      }
    }
    check(Array.isArray(c.storyArc) && c.storyArc.length === 3, `customer "${c.id}" has 3 storyArc episodes`);
    for (let ep = 1; ep <= 3; ep++) {
      const s = (c.storyArc || []).find((x) => x.episode === ep);
      check(Boolean(s?.intro?.th && s?.intro?.en && s?.afterGood?.th && s?.afterGood?.en && s?.afterBad?.th && s?.afterBad?.en), `customer "${c.id}" storyArc ep ${ep} complete th/en`);
    }
  }

  // Oracle forbidden word check ("โยม")
  const oracleObj = (data.customers || []).find((c) => c.id === 'oracle');
  check(!JSON.stringify(oracleObj || {}).includes('โยม'), 'oracle contains NO forbidden word "โยม"');
  check(!rawJson.includes('โยม'), 'entire game_data.json contains NO forbidden word "โยม"');

  // Bilingual UI dictionary parity & placeholder parity
  const thKeys = Object.keys(data.ui?.th || {}).sort();
  const enKeys = Object.keys(data.ui?.en || {}).sort();
  check(thKeys.length > 0 && thKeys.length === enKeys.length, 'ui.th and ui.en have equal key counts', `th=${thKeys.length}, en=${enKeys.length}`);
  const missingInEn = thKeys.filter((k) => !enKeys.includes(k));
  const missingInTh = enKeys.filter((k) => !thKeys.includes(k));
  check(missingInEn.length === 0 && missingInTh.length === 0, 'ui.th and ui.en keys match 100%', `missingInEn=${missingInEn}, missingInTh=${missingInTh}`);
  for (const k of thKeys) {
    const pTh = extractPlaceholders(data.ui.th[k]).join(',');
    const pEn = extractPlaceholders(data.ui.en[k]).join(',');
    check(pTh === pEn, `ui.${k} placeholders match (${pTh} vs ${pEn})`);
  }

  // Spotlight brevity (<= 45 Thai chars, <= 10 English words)
  for (const sk of ['spotlight1', 'spotlight2', 'spotlight3']) {
    const thVal = data.ui?.th?.[sk] || '';
    const enVal = data.ui?.en?.[sk] || '';
    check(thVal.length > 0 && thVal.length <= 45, `ui.th.${sk} is concise (${thVal.length} chars)`, thVal);
    check(enVal.split(/\s+/).length <= 10, `ui.en.${sk} is concise`, enVal);
  }

  // Thai text English / technical jargon leak check across game_data.json
  const thaiLatinLeaks = [];
  const thaiJargonLeaks = [];
  const forbiddenThaiJargon = ['อีเวนต์', 'คาเมโอ', 'ม็อด', 'เซฟไฟล์', 'เอนจิ้น', 'ลูปเกม', 'สเตตัส'];
  function scanThaiStrings(node, curPath) {
    if (curPath === 'meta.hashtags' || curPath.startsWith('meta.hashtags')) return;
    if (Array.isArray(node)) {
      node.forEach((v, i) => scanThaiStrings(v, `${curPath}[${i}]`));
    } else if (node && typeof node === 'object') {
      if (typeof node.th === 'string') {
        const stripped = node.th.replace(/\{(\w+)\}/g, '');
        if (/[A-Za-z]/.test(stripped)) {
          thaiLatinLeaks.push(`${curPath}.th: "${node.th}"`);
        }
        for (const j of forbiddenThaiJargon) {
          if (stripped.includes(j)) thaiJargonLeaks.push(`${curPath}.th contains "${j}": "${node.th}"`);
        }
      } else if (Array.isArray(node.th)) {
        node.th.forEach((s, i) => {
          if (typeof s !== 'string') return;
          const stripped = s.replace(/\{(\w+)\}/g, '');
          if (/[A-Za-z]/.test(stripped)) thaiLatinLeaks.push(`${curPath}.th[${i}]: "${s}"`);
          for (const j of forbiddenThaiJargon) {
            if (stripped.includes(j)) thaiJargonLeaks.push(`${curPath}.th[${i}] contains "${j}"`);
          }
        });
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'th' || k === 'en') continue;
        scanThaiStrings(v, curPath ? `${curPath}.${k}` : k);
      }
    }
  }
  scanThaiStrings(data, '');
  // Also scan ui.th directly
  for (const [k, v] of Object.entries(data.ui?.th || {})) {
    const stripped = String(v).replace(/\{(\w+)\}/g, '');
    if (/[A-Za-z]/.test(stripped)) thaiLatinLeaks.push(`ui.th.${k}: "${v}"`);
    for (const j of forbiddenThaiJargon) {
      if (stripped.includes(j)) thaiJargonLeaks.push(`ui.th.${k} contains "${j}": "${v}"`);
    }
  }
  check(thaiLatinLeaks.length === 0, 'No English letters leaked in Thai copy in game_data.json', thaiLatinLeaks.slice(0, 5).join('; '));
  check(thaiJargonLeaks.length === 0, 'No technical jargon leaked in Thai copy in game_data.json', thaiJargonLeaks.slice(0, 5).join('; '));

  // Upgrades 4 tracks
  const tracks = new Set((data.upgrades || []).map((u) => u.track));
  for (const tr of ['fridge', 'stove', 'helper', 'front']) {
    check(tracks.has(tr), `upgrades has track "${tr}"`);
  }
  check((data.upgrades || []).length >= 8, `upgrades has >= 8 items (got ${(data.upgrades || []).length})`);
  for (const u of data.upgrades || []) {
    check(Boolean(u.id && u.name?.th && u.name?.en && u.desc?.th && u.desc?.en && u.cost > 0 && u.maxLevel >= 1), `upgrade "${u.id}" well-formed`);
  }

  // hiaQuips bilingual validation
  check(
    Array.isArray(data.hiaQuips?.titlePoke?.th) && data.hiaQuips.titlePoke.th.length >= 3 &&
    Array.isArray(data.hiaQuips?.titlePoke?.en) && data.hiaQuips.titlePoke.en.length >= 3,
    'hiaQuips.titlePoke has th & en arrays'
  );
  check(
    Array.isArray(data.hiaQuips?.cookPeek?.th) && data.hiaQuips.cookPeek.th.length >= 3 &&
    Array.isArray(data.hiaQuips?.cookPeek?.en) && data.hiaQuips.cookPeek.en.length >= 3,
    'hiaQuips.cookPeek has th & en arrays'
  );

  // Endings
  const endingIds = new Set((data.endings || []).map((e) => e.id));
  for (const eid of ['legend', 'survivor', 'bankrupt']) {
    const e = (data.endings || []).find((x) => x.id === eid);
    check(endingIds.has(eid), `ending "${eid}" exists`);
    check(Boolean(e?.title?.th && e?.title?.en && e?.seal?.th && e?.seal?.en && e?.summary?.th && e?.summary?.en && e?.hiaLine?.th && e?.hiaLine?.en), `ending "${eid}" has complete bilingual fields`);
  }

  // Legend target stays in sync between config and the ending entry (and is a real stretch goal)
  {
    const lg = (data.endings || []).find((x) => x.id === 'legend');
    check(lg && lg.minMoney === data.config?.endingTargets?.legendMoney && lg.minStars === data.config?.endingTargets?.legendStars, 'legend ending thresholds match config.endingTargets');
    check(lg && lg.minMoney >= 5000 && lg.minStars >= 4.5, 'legend ending is a stretch goal (>= ฿5000 and >= 4.5 stars)');
  }

  // Update notes & version format
  check(/^\d+\.\d+\.\d+$/.test(String(data.meta?.gameVersion || '')), 'meta.gameVersion is valid semver', `got ${data.meta?.gameVersion}`);
  check(Array.isArray(data.updates) && data.updates.length >= 1, 'data.updates has at least 1 changelog entry');
  if (Array.isArray(data.updates) && data.updates.length > 0) {
    check(data.updates[0].version === data.meta?.gameVersion, 'latest data.updates[0].version matches meta.gameVersion', `${data.updates[0].version} vs ${data.meta?.gameVersion}`);
    for (const upd of data.updates) {
      check(
        Boolean(upd.version && upd.title?.th && upd.title?.en && Array.isArray(upd.items?.th) && upd.items.th.length > 0 && Array.isArray(upd.items?.en) && upd.items.en.length === upd.items.th.length),
        `update "${upd.version}" has matching bilingual title & items`
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Cross-File ID, Art, Audio, DOM & UI Key Alignment
  // ---------------------------------------------------------------------------
  console.log('3. Checking cross-file IDs (data <-> art <-> engine <-> ui <-> main <-> index.html)...');

  // art.js exports & symbols
  for (const fn of ['getSvgSpriteDefs', 'renderCustomerPuppet', 'renderStoveVisual', 'renderServeDish']) {
    check(typeof art[fn] === 'function', `art.js exports function ${fn}`);
  }
  const spriteDefs = art.getSvgSpriteDefs();
  const definedSymbols = new Set([...spriteDefs.matchAll(/<symbol[^>]+id="([^"]+)"/g)].map((m) => m[1]));
  for (const id of expectedIngIds) {
    check(definedSymbols.has(`i-${id}`), `art.js defines <symbol id="i-${id}">`);
  }
  for (const extraSym of ['s-bottle', 's-lime', 'fx-coriander', 'fx-stink', 'hia-tom', 'rider-avatar']) {
    check(definedSymbols.has(extraSym), `art.js defines <symbol id="${extraSym}">`);
  }
  for (const u of data.upgrades || []) {
    check(definedSymbols.has(`u-${u.id}`), `art.js defines upgrade icon <symbol id="u-${u.id}">`);
  }
  // Verify seasoning icons in game_data.json all exist in art.js
  for (const s of data.seasonings || []) {
    check(definedSymbols.has(s.icon), `seasoning "${s.id}" icon "#${s.icon}" exists in art.js`);
  }

  // Customer puppets (10 + hia_tom) x 4 moods
  const moods = ['normal', 'happy', 'angry', 'dead'];
  const puppetBodies = new Set();
  for (const cid of [...expectedCustIds, 'hia_tom']) {
    for (const mood of moods) {
      const svg = art.renderCustomerPuppet(cid, mood);
      check(typeof svg === 'string' && svg.includes('<svg') && svg.includes('</svg>'), `renderCustomerPuppet("${cid}", "${mood}") returns SVG`);
      check(!/[\u{1F300}-\u{1FAFF}]/u.test(svg), `renderCustomerPuppet("${cid}", "${mood}") contains no raw system emoji`);
      if (mood === 'normal') puppetBodies.add(svg);
    }
  }
  check(puppetBodies.size === 11, 'All 11 characters (10 customers + hia_tom) render distinct SVG puppets', `unique=${puppetBodies.size}/11`);
  if (typeof art.renderTitleHero === 'function') {
    const heroNormal = art.renderTitleHero('normal');
    const heroHappy = art.renderTitleHero('happy');
    const heroAngry = art.renderTitleHero('angry');
    check(
      heroNormal !== heroHappy && heroHappy !== heroAngry && heroNormal.includes('<svg'),
      'renderTitleHero(mood) renders distinct SVG expressions for normal/happy/angry'
    );
  }

  // Stove & Serve Dish visuals
  for (const m of ['stirfry', 'boil', 'fry']) {
    const stoveSvg = art.renderStoveVisual(m, [{ id: 'pork', state: 'fresh' }, { id: 'basil', state: 'warn' }], { fishsauce: true, chilipowder: true });
    check(stoveSvg.includes('<svg') && stoveSvg.includes('</svg>'), `renderStoveVisual("${m}") returns SVG`);
    for (const aura of ['gold', 'mid', 'bad', 'spoil']) {
      const dishSvg = art.renderServeDish(m, [{ id: 'shrimp', state: aura === 'spoil' ? 'spoil' : 'fresh' }], aura);
      check(dishSvg.includes('<svg') && dishSvg.includes('</svg>'), `renderServeDish("${m}", "${aura}") returns SVG`);
      check(!/[\u{1F300}-\u{1FAFF}]/u.test(dishSvg), `renderServeDish("${m}", "${aura}") contains no raw system emoji`);
    }
  }
  check(!/[\u{1F300}-\u{1FAFF}]/u.test(spriteDefs), 'art.js spriteDefs contains no raw system emoji');

  // audio.js exports & Node safety
  for (const fn of ['unlockAudio', 'setMuted', 'isMuted', 'playSfx']) {
    check(typeof audio[fn] === 'function', `audio.js exports function ${fn}`);
  }
  const sfxCalledInMain = [...mainSrc.matchAll(/\bsfx\(['"]([a-z0-9_]+)['"]\)/g)].map((m) => m[1]);
  const allSfxToTest = Array.from(new Set([...sfxCalledInMain, 'stirfry', 'boil', 'fry', 'click', 'fridge_open', 'fridge_close', 'drop_item', 'season', 'serve_good', 'serve_bad', 'trash', 'coin', 'day_end']));
  for (const name of allSfxToTest) {
    let ok = true;
    try { audio.playSfx(name); } catch { ok = false; }
    check(ok, `audio.playSfx("${name}") safe in Node without window`);
    check(audioSrc.includes(name), `audio.js implements sound "${name}"`);
  }

  // engine.js must have zero browser globals
  check(!/\b(window|document|localStorage)\b/.test(engineSrc.replace(/\/\/.*/g, '')), 'engine.js contains zero browser globals (window/document/localStorage)');

  // Check every upgrade in game_data.json is wired in engine.js or ui.js
  for (const u of data.upgrades || []) {
    const usedInEngine = engineSrc.includes(`'${u.id}'`) || engineSrc.includes(`"${u.id}"`);
    const usedInUi = uiSrc.includes(`'${u.id}'`) || uiSrc.includes(`"${u.id}"`);
    check(usedInEngine || usedInUi, `upgrade "${u.id}" is referenced in engine.js or ui.js`);
  }

  // Check every DOM ID referenced by getElementById in ui.js & main.js exists in index.html
  const htmlIds = new Set([...indexHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const domRefs = new Set([
    ...[...uiSrc.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]),
    ...[...mainSrc.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1])
  ]);
  for (const id of domRefs) {
    check(htmlIds.has(id), `DOM id "#${id}" referenced by ui.js/main.js exists in index.html`);
  }

  // Check every #ui-* symbol referenced in index.html or ui.js exists in index.html
  const htmlSymbols = new Set([...indexHtml.matchAll(/<symbol[^>]+id="([^"]+)"/g)].map((m) => m[1]));
  const allKnownSymbols = new Set([...htmlSymbols, ...definedSymbols]);
  const usedSymbolRefs = new Set([
    ...[...indexHtml.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]),
    ...[...uiSrc.matchAll(/href="#([^"${]+)"/g)].map((m) => m[1]),
    ...[...uiSrc.matchAll(/setAttribute\(['"]href['"][^)]*['"]#([^'"]+)['"]/g)].map((m) => m[1])
  ]);
  for (const sym of usedSymbolRefs) {
    check(allKnownSymbols.has(sym), `SVG symbol "#${sym}" referenced in HTML/UI is defined`);
  }

  // Check every t(data, lang, 'key') call in ui.js & main.js exists in data.ui
  const uiKeyRefs = new Set([
    ...[...uiSrc.matchAll(/\bt\([^,]+,\s*[^,]+,\s*['"]([a-zA-Z0-9_]+)['"]/g)].map((m) => m[1]),
    ...[...mainSrc.matchAll(/\bt\([^,]+,\s*[^,]+,\s*['"]([a-zA-Z0-9_]+)['"]/g)].map((m) => m[1])
  ]);
  for (const key of uiKeyRefs) {
    check(Boolean(data.ui?.th?.[key] && data.ui?.en?.[key]), `UI key "${key}" referenced in code exists in data.ui.th & en`);
  }

  // Check for hardcoded text in ui.js/main.js that bypasses game_data.json (informational/warning)
  const hardcodedLangBranches = (uiSrc + '\n' + mainSrc).match(/lang === ['"]th['"] \?/g) || [];
  if (hardcodedLangBranches.length > 0) {
    warn(`Found ${hardcodedLangBranches.length} hardcoded "lang === 'th' ?" text branches in ui.js/main.js instead of data/game_data.json`);
  }
  // Check if index.html has English default text like "TH" on #btn-lang
  if (/>\s*TH\s*<\/button>/.test(indexHtml)) {
    warn('index.html #btn-lang initial text is "TH" (overwritten to "ไทย" on boot, fine after JS loads)');
  }

  // Check prankEffects in game_data.json vs engine.js
  for (const p of data.prankEvents || []) {
    const handled = engineSrc.includes(p.effect);
    check(handled, `prankEvent "${p.id}" effect "${p.effect}" is handled in engine.js`);
  }

  // ---------------------------------------------------------------------------
  // 4. Engine Logic Tests (Pure Node)
  // ---------------------------------------------------------------------------
  console.log('4. Running js/engine.js unit & gameplay logic tests...');

  // 4.1 Initial state & Day 1 setup
  {
    const rng = makeRng(101);
    const s = engine.createInitialState(data);
    check(s.saveVersion === 1, 'initial saveVersion === 1');
    check(s.day === 1 && s.money === 300 && s.phase === 'title', 'initial day=1, money=300, phase=title');
    check(s.spotlightStep === 1, 'initial spotlightStep === 1');

    engine.startDay(s, data, rng);
    check(s.phase === 'fridge', 'startDay transitions phase to fridge');
    check(s.queue.length === 3, 'Day 1 has exactly 3 customers', `got ${s.queue.length}`);
    check(s.queue[0].customerId === 'lung_chai', 'Day 1 Queue 1 is lung_chai');
    check(s.queue[0].recipeId === 'kaprao_pork', 'Day 1 Queue 1 recipe is kaprao_pork');
    check(s.fridge.length === 13, 'Day 1 fridge starts with 13 items', `got ${s.fridge.length}`);
    const fIds = s.fridge.map((i) => i.id);
    check(fIds.includes('pork') && fIds.includes('basil') && fIds.includes('chili'), 'Day 1 fridge guarantees kaprao_pork ingredients');
  }

  // 4.2 Spotlight progression + Wok limit (max 4) + Serve 5-star exact match
  {
    const rng = makeRng(202);
    const s = engine.createInitialState(data);
    engine.startDay(s, data, rng);
    s.phase = 'stove';

    const porkIdx = s.fridge.findIndex((i) => i.id === 'pork');
    const basilIdx = s.fridge.findIndex((i) => i.id === 'basil');
    const chiliIdx = s.fridge.findIndex((i) => i.id === 'chili');
    const extraIdx1 = s.fridge.findIndex((_, idx) => ![porkIdx, basilIdx, chiliIdx].includes(idx));
    const extraIdx2 = s.fridge.findIndex((_, idx) => ![porkIdx, basilIdx, chiliIdx, extraIdx1].includes(idx));

    check(engine.toggleWokItem(s, porkIdx).ok, 'toggleWokItem adds pork');
    check(s.spotlightStep === 2, 'spotlight advances 1 -> 2 after adding item', `got ${s.spotlightStep}`);
    check(engine.toggleWokItem(s, basilIdx).ok, 'toggleWokItem adds basil');
    check(engine.toggleWokItem(s, chiliIdx).ok, 'toggleWokItem adds chili');
    check(engine.toggleWokItem(s, extraIdx1).ok, 'toggleWokItem allows 4th item');
    const fifth = engine.toggleWokItem(s, extraIdx2);
    check(!fifth.ok && fifth.reason === 'wok_full', 'toggleWokItem blocks 5th item (wok_full)');
    check(engine.toggleWokItem(s, extraIdx1).action === 'removed', 'toggleWokItem removes 4th item');

    check(engine.toggleSeasoning(s, 'fishsauce').ok, 'toggleSeasoning fishsauce');
    check(s.spotlightStep === 3, 'spotlight advances 2 -> 3 after seasoning', `got ${s.spotlightStep}`);
    engine.toggleSeasoning(s, 'oyster');
    engine.toggleSeasoning(s, 'sugar');

    const beforeLen = s.fridge.length;
    const rec = engine.serveCurrentDish(s, data, rng);
    check(rec && rec.stars === 5 && rec.exactMatch === true, 'Exact kaprao_pork earns 5 stars', `stars=${rec?.stars}`);
    check(rec.mood === 'happy' && rec.aura === 'gold', '5-star receipt has happy mood & gold aura');
    check(rec.pay > 0 && s.money === 300 + rec.pay, '5-star receipt pays customer price+bonus');
    check(s.fridge.length === beforeLen - 3, 'serving consumes used wok items from fridge');
    check(s.spotlightStep === 0, 'spotlight completes (0) after serving Queue 1');
    check(s.recipeBook.kaprao_pork?.bestStars === 5, 'recipeBook records bestStars=5');
    check(s.customerEpisodes.lung_chai?.visits === 1 && s.customerEpisodes.lung_chai?.episode === 1, 'customerEpisodes tracks visits & episode');
  }

  // 4.3 Aging 3 stages (fresh -> warn -> spoil), fridge_seal buffer, freezer lock
  {
    const rng = makeRng(303);
    const s = engine.createInitialState(data);
    s.day = 1;
    s.uidSeq = 100; // keep fresh restock uids from colliding with the hand-made fridge items below
    s.upgrades = { ...(s.upgrades || {}), fridge_expand: 2 }; // roomy fridge so overnight restock never overwrites the 3 test items
    s.fridge = [
      { uid: 1, id: 'pork', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 2, id: 'shrimp', stage: 'fresh', freshBuffer: 1, frozen: false, addedDay: 1 },
      { uid: 3, id: 'squid', stage: 'fresh', freshBuffer: 0, frozen: true, addedDay: 1 }
    ];
    engine.advanceToNextDay(s, data, rng); // Day 2
    const i1 = s.fridge.find((i) => i.uid === 1);
    const i2 = s.fridge.find((i) => i.uid === 2);
    const i3 = s.fridge.find((i) => i.uid === 3);
    check(i1?.stage === 'warn', 'Day 1 fresh ages to warn on Day 2', `got ${i1?.stage}`);
    check(i2?.stage === 'fresh' && i2?.freshBuffer === 0, 'fridge_seal freshBuffer keeps item fresh 1 extra day');
    check(i3?.stage === 'fresh' && i3?.frozen === true, 'frozen item does not age overnight');

    engine.advanceToNextDay(s, data, rng); // Day 3
    const i1d3 = s.fridge.find((i) => i.uid === 1);
    const i2d3 = s.fridge.find((i) => i.uid === 2);
    const i3d3 = s.fridge.find((i) => i.uid === 3);
    check(!i1d3 || i1d3.stage === 'spoil', 'Day 2 warn ages to spoil on Day 3 (or replaced on overflow)');
    check(!i2d3 || i2d3.stage === 'warn', 'buffered item ages to warn on Day 3');
    check(i3d3?.stage === 'fresh', 'frozen item still fresh on Day 3');
  }

  // 4.4 Fridge overflow crushes oldest non-frozen item
  {
    const rng = makeRng(404);
    const s = engine.createInitialState(data);
    s.day = 1;
    s.fridge = Array.from({ length: 15 }, (_, i) => ({
      uid: i + 1, id: 'pork', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1
    }));
    engine.advanceToNextDay(s, data, rng);
    check(s.crushedOnMorning === true, 'overflow sets crushedOnMorning = true');
    check(s.fridge.length <= 15, 'fridge never exceeds capacity (15)', `len=${s.fridge.length}`);

    // Overflow on a full all-fresh fridge (e.g. via rider delivery) swaps out oldest item instead of silently dropping new stock
    s.money = 500;
    s.fridge = Array.from({ length: 15 }, (_, i) => ({
      uid: 100 + i, id: 'pork', stage: 'fresh', freshBuffer: 1, frozen: false, addedDay: 1
    }));
    const rOrder = engine.orderRiderItem(s, data, 'basil');
    check(rOrder.ok && s.fridge.length === 15 && s.fridge.some((it) => it.id === 'basil'), 'full fresh fridge swaps oldest item so paid rider stock still enters');
  }

  // 4.4a One-tap "cook from my book" only works for recipes already discovered
  {
    const s = engine.createInitialState(data);
    const rid = 'kaprao_pork';
    const rec = data.recipes.find((r) => r.id === rid);
    s.fridge = [
      { uid: 1, id: 'pork', stage: 'warn', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 2, id: 'pork', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 3, id: 'basil', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 }
    ];
    const locked = engine.autoFillFromBook(s, data, rid, new Set());
    check(!locked.ok && locked.reason === 'unknown_recipe', 'autofill refuses a recipe the player has not cooked yet');
    const res = engine.autoFillFromBook(s, data, rid, new Set([rid]));
    check(res.ok && s.wok.length === 2 && s.wok.includes(1) && !s.wok.includes(0), 'autofill picks freshest match per ingredient');
    check(res.missing.length === rec.ingredients.length - 2 && res.missing.includes('chili'), 'autofill reports missing ingredients');
    check(s.method === rec.method && rec.seasonings.every((id) => s.seasonings[id]), 'autofill sets method and recipe sauces');
    s.prankEvent = { effect: 'lock_fishsauce' };
    engine.autoFillFromBook(s, data, rid, new Set([rid]));
    check(s.seasonings.fishsauce === false, 'autofill respects locked fish sauce prank');
  }

  // 4.4c A full fridge with a rotten item quietly swaps it for new stock (no bruising of good items)
  {
    const s = engine.createInitialState(data);
    s.day = 3;
    s.fridge = Array.from({ length: 15 }, (_, i) => ({ uid: 200 + i, id: 'pork', stage: i === 5 ? 'spoil' : 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 }));
    s.money = 500;
    const r = engine.orderRiderItem(s, data, 'basil');
    check(r.ok && s.fridge.length === 15 && !s.fridge.some((it) => it.stage === 'spoil') && s.fridge.filter((it) => it.stage === 'fresh').length === 15, 'rotten item is replaced quietly without bruising fresh stock');
    check(s.crushedOnMorning === false, 'quiet swap does not trigger the packed-fridge toast');
  }

  // 4.4d Hybrid restock: morning fridge is topped up to capacity minus 0..3, and grows with fridge_expand
  {
    for (const lv of [0, 2]) {
      let ok = true; let lo = 99; let hi = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const s = engine.createInitialState(data);
        s.day = 2; s.money = 0; s.upgrades.fridge_expand = lv;
        engine.advanceToNextDay(s, data, makeRng(9000 + seed));
        const cap = engine.getFridgeCapacity(s, data);
        const n = s.fridge.length;
        lo = Math.min(lo, n); hi = Math.max(hi, n);
        if (n > cap || n < cap - 3 - 1) ok = false;
      }
      const cap = 15 + lv * 3;
      check(ok && hi >= cap - 1, `restock fills fridge to ~capacity (${cap}) minus 0..3 at fridge_expand Lv${lv}`, `range ${lo}..${hi}`);
    }
  }

  // 4.4e Hia bins up to 2 spoiled non-frozen items free each morning (oldest first), frozen untouched
  {
    check(data.config.morningFreeBinMax === 2, 'config morningFreeBinMax is 2');
    const mk = (spoiled) => {
      const s = engine.createInitialState(data);
      s.day = 2; s.money = 0; s.fridge = [];
      for (let i = 0; i < spoiled; i++) s.fridge.push({ id: 'basil', stage: 'spoil', addedDay: 1 - i, frozen: false });
      return s;
    };
    let s = mk(5);
    const before = s.fridge.length;
    const r = engine.startDay(s, data, makeRng(77));
    check(r.binned === 2 && s.binnedOnMorning === 2, 'Hia bins exactly 2 spoiled items on a 5-spoiled morning', 'binned=' + r.binned);
    check(s.fridge.filter((it) => it.stage === 'spoil' && it.addedDay <= -2 + 0).length >= 0 && before === 5, 'setup ok');
    s = mk(1); s.fridge[0].frozen = true;
    const r2 = engine.startDay(s, data, makeRng(78));
    check(r2.binned === 0 && s.fridge.some((it) => it.frozen), 'frozen item is never binned');
    s = mk(0);
    check(engine.startDay(s, data, makeRng(79)).binned === 0, 'nothing to bin -> 0');
  }

  // 4.4b Fridge expansion 15 -> 18 -> 21 and Freezer 2 free slots (+2 per upgrade) + spoiled block
  {
    const s = engine.createInitialState(data);
    s.money = 1200;
    check(engine.getFridgeCapacity(s, data) === 15, 'fridge starts at 15 slots');
    check(engine.buyUpgrade(s, data, 'fridge_expand').ok, 'buy fridge_expand Lv1');
    check(engine.getFridgeCapacity(s, data) === 18, 'fridge expands to 18 slots at Lv1');
    check(engine.buyUpgrade(s, data, 'fridge_expand').ok, 'buy fridge_expand Lv2');
    check(engine.getFridgeCapacity(s, data) === 21, 'fridge expands to 21 slots at Lv2');
    check(engine.getFreezerCapacity(s, data) === 2, 'freezer has 2 free slots from the start');
    check(engine.buyUpgrade(s, data, 'fridge_freezer').ok, 'buy fridge_freezer Lv1');
    check(engine.getFreezerCapacity(s, data) === 4, 'freezer grows to 4 slots at Lv1');
    check(engine.buyUpgrade(s, data, 'fridge_freezer').ok, 'buy fridge_freezer Lv2');
    check(engine.getFreezerCapacity(s, data) === 6, 'freezer grows to 6 slots at Lv2');
    check(engine.buyUpgrade(s, data, 'fridge_freezer').reason === 'max_level', 'freezer stops at Lv2');
    s.upgrades.fridge_freezer = 0;
    s.fridge = [
      { uid: 1, id: 'pork', stage: 'spoil', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 2, id: 'shrimp', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 3, id: 'squid', stage: 'warn', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 4, id: 'basil', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 5, id: 'egg', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 }
    ];
    check(engine.toggleFreezeItem(s, data, 0).reason === 'already_spoiled', 'freezer blocks freezing spoiled item');
    check(engine.toggleFreezeItem(s, data, 1).ok, 'freezer allows freezing slot 1');
    check(engine.toggleFreezeItem(s, data, 2).ok, 'freezer allows freezing warn slot 2');
    check(engine.toggleFreezeItem(s, data, 3).reason === 'freezer_full', 'freezer enforces the 2 free slots without upgrade');
    s.upgrades.fridge_freezer = 1;
    check(engine.toggleFreezeItem(s, data, 3).ok && engine.toggleFreezeItem(s, data, 4).ok, 'freezer upgrade opens 2 more slots');
    check(engine.toggleFreezeItem(s, data, 0).reason === 'already_spoiled', 'freezer still blocks spoiled item');
  }

  // 4.5 Trash penalty, Black Bag free trash, wok index sync
  {
    // Days 1-3: trashing is free and keeps the black bag
    {
      const w = engine.createInitialState(data);
      w.day = 1;
      w.money = 300;
      w.freeTrashLeft = 2;
      w.fridge = [{ uid: 9, id: 'pork', stage: 'spoil', freshBuffer: 0, frozen: false, addedDay: 1 }];
      const rw = engine.trashFridgeItem(w, data, 0);
      check(rw.ok && rw.waived && rw.cost === 0 && w.money === 300 && w.freeTrashLeft === 2, 'day 1 trash is free and keeps the black bag');
    }

    const s = engine.createInitialState(data);
    s.day = 4; // fines apply from day 4
    s.money = 300;
    s.fridge = [
      { uid: 1, id: 'pork', stage: 'spoil', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 2, id: 'basil', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 },
      { uid: 3, id: 'chili', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 }
    ];
    s.wok = [0, 2]; // pork (0) and chili (2)
    const r1 = engine.trashFridgeItem(s, data, 0);
    check(r1.ok && r1.cost === 20 && !r1.usedFreeBag && s.money === 280, 'trash without black bag deducts 20');
    check(s.wok.length === 1 && s.wok[0] === 1, 'trash syncs wok indices cleanly after splice', `wok=${JSON.stringify(s.wok)}`);

    // Buy black bag -> 2 free trashes
    const b = engine.buyUpgrade(s, data, 'helper_blackbag');
    check(b.ok && s.freeTrashLeft === 2, 'buyUpgrade helper_blackbag grants 2 free trashes');
    const r2 = engine.trashFridgeItem(s, data, 0);
    check(r2.ok && r2.cost === 0 && r2.usedFreeBag && s.freeTrashLeft === 1, 'black bag makes trash free');
  }

  // 4.6 Twin-leaf (basil vs horapha) across customer groups
  {
    const rng = makeRng(505);
    for (const [custId, expectedStars] of [['pa_toi', 2], ['lung_chai', 3], ['beam', 4]]) {
      const s = engine.createInitialState(data);
      s.day = 2;
      s.fridge = [
        { uid: 1, id: 'pork', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 2 },
        { uid: 2, id: 'horapha', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 2 },
        { uid: 3, id: 'chili', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 2 }
      ];
      s.queue = [{ customerId: custId, recipeId: 'kaprao_pork', orderIdx: 0, isRepeatOrder: false, episode: 1 }];
      s.queueIndex = 0;
      s.wok = [0, 1, 2];
      s.method = 'stirfry';
      s.seasonings.fishsauce = true;
      s.seasonings.oyster = true;
      s.seasonings.sugar = true;
      const rec = engine.serveCurrentDish(s, data, rng);
      check(rec.feedbackKey === 'twinLeaf' && rec.stars === expectedStars, `twinLeaf on ${custId} yields ${expectedStars} stars`, `got key=${rec.feedbackKey} stars=${rec.stars}`);
    }
  }

  // 4.7 Weird ingredient & Spoiled ingredient & Empty dish
  {
    const rng = makeRng(606);
    // Weird on Beam (5*) vs Dr. Ton (4*) vs Pa Toi (1*)
    for (const [custId, expStars] of [['beam', 5], ['dr_ton', 4], ['pa_toi', 1]]) {
      const s = engine.createInitialState(data);
      s.day = 3;
      s.fridge = [{ uid: 1, id: 'durian', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 3 }];
      s.queue = [{ customerId: custId, recipeId: 'kaprao_pork', orderIdx: 0, isRepeatOrder: false, episode: 1 }];
      s.wok = [0];
      const rec = engine.serveCurrentDish(s, data, rng);
      check(rec.feedbackKey === 'weird' && rec.stars === expStars, `weird item on ${custId} -> ${expStars} stars`, `got ${rec.stars}`);
    }
    // Spoiled -> 1 star, pay 0, dead mood
    {
      const s = engine.createInitialState(data);
      s.day = 3;
      s.fridge = [{ uid: 1, id: 'squid', stage: 'spoil', freshBuffer: 0, frozen: false, addedDay: 1 }];
      s.queue = [{ customerId: 'oracle', recipeId: 'kaprao_squid', orderIdx: 0, isRepeatOrder: false, episode: 1 }];
      s.wok = [0];
      const rec = engine.serveCurrentDish(s, data, rng);
      check(rec.stars === 1 && rec.pay === 0 && rec.mood === 'dead' && rec.aura === 'spoil', 'spoiled dish -> 1 star, 0 pay, dead mood, spoil aura');
      check(!rec.review.th.includes('โยม'), 'oracle spoiled review has no "โยม"');
    }
    // Empty dish -> 1 star, pay 0
    {
      const s = engine.createInitialState(data);
      s.day = 1;
      s.queue = [{ customerId: 'lung_chai', recipeId: 'kaprao_pork', orderIdx: 0, isRepeatOrder: false, episode: 1 }];
      s.wok = [];
      const rec = engine.serveCurrentDish(s, data, rng);
      check(rec.stars === 1 && rec.pay === 0 && rec.feedbackKey === 'empty', 'empty dish -> 1 star, 0 pay, empty feedback');
    }
  }

  // 4.8 Rider is on call from Day 1; premium upgrade = cheaper fee + more calls
  {
    const s = engine.createInitialState(data);
    s.money = 1000;
    check(s.riderCallsLeft === 3, 'Day 1 rider has 3 calls without buying anything');
    check(engine.getRiderFee(s, data) === 25, 'rider fee is 25 at Lv0');
    const meat0 = engine.orderRiderItem(s, data, 'pork');
    const porkCost = data.ingredients.find((i) => i.id === 'pork').baseCost || 15;
    check(meat0.ok && meat0.cost === porkCost + 25 && s.money === 1000 - meat0.cost && s.riderCallsLeft === 2, 'Lv0 rider can deliver meat for base+25 and uses 1 call');
    check(engine.buyUpgrade(s, data, 'helper_phone').ok, 'buy helper_phone Lv1');
    check(engine.getRiderFee(s, data) === 15 && engine.getRiderCallsMax(s, data) === 4, 'Lv1 fee 15 and 4 calls/day');
    check(s.riderCallsLeft === 3, 'Lv1 purchase hands out the bonus call right away');
    const veg = engine.orderRiderItem(s, data, 'basil');
    const basilCost = data.ingredients.find((i) => i.id === 'basil').baseCost || 15;
    check(veg.ok && veg.cost === basilCost + 15, 'Lv1 delivery costs base+15');
    check(engine.buyUpgrade(s, data, 'helper_phone').ok, 'buy helper_phone Lv2');
    check(engine.getRiderFee(s, data) === 5 && engine.getRiderCallsMax(s, data) === 5, 'Lv2 fee 5 and 5 calls/day');
    s.riderCallsLeft = 0;
    check(engine.orderRiderItem(s, data, 'chili').reason === 'no_calls_left', 'rider blocks orders once calls run out');
    engine.advanceToNextDay(s, data, makeRng(808));
    check(s.riderCallsLeft === 5, 'calls refill every morning');
  }

  // 4.9 Prank event locks & Clue Board
  {
    const rng = makeRng(707);
    const s = engine.createInitialState(data);
    s.prankEvent = data.prankEvents.find((p) => p.effect === 'lock_stirfry');
    check(engine.setMethod(s, 'stirfry').reason === 'locked', 'lock_stirfry prank blocks stirfry');
    check(engine.setMethod(s, 'boil').ok, 'lock_stirfry prank allows boil');

    s.prankEvent = data.prankEvents.find((p) => p.effect === 'lock_fishsauce');
    check(engine.toggleSeasoning(s, 'fishsauce').reason === 'locked', 'lock_fishsauce prank blocks fishsauce');

    // Clue board saves clue on <5 star dish
    s.prankEvent = null;
    s.money = 500;
    engine.buyUpgrade(s, data, 'helper_hintboard');
    s.fridge = [{ uid: 1, id: 'pork', stage: 'fresh', freshBuffer: 0, frozen: false, addedDay: 1 }];
    s.queue = [{ customerId: 'lung_chai', recipeId: 'kaprao_pork', orderIdx: 0, isRepeatOrder: false, episode: 1 }];
    s.wok = [0];
    s.method = 'stirfry';
    engine.serveCurrentDish(s, data, rng);
    check((s.recipeBook.kaprao_pork?.clues?.length || 0) >= 1, 'helper_hintboard stores clue after <5 star dish');
  }

  // 4.10 Full 14-day run -> Ending -> Endless Mode -> Day 15
  {
    const rng = makeRng(808);
    const s = engine.createInitialState(data);
    engine.startDay(s, data, rng);
    for (let day = 1; day <= 14; day++) {
      check(s.day === day, `14-day progression day === ${day}`);
      s.phase = 'stove';
      for (let q = 0; q < s.queue.length; q++) {
        if (s.fridge.length > 0) engine.toggleWokItem(s, 0);
        engine.serveCurrentDish(s, data, rng);
        const nxt = engine.nextCustomer(s, data);
        if (day < 14 && q === s.queue.length - 1) {
          check(nxt.phase === 'night', `Day ${day} ends in night phase`);
        }
        if (day === 14 && q === s.queue.length - 1) {
          check(nxt.phase === 'ending' && Boolean(s.endingId), 'Day 14 ends in ending phase with endingId');
        }
      }
      if (day < 14) {
        engine.advanceToNextDay(s, data, rng);
      }
    }
    engine.enterEndlessMode(s);
    check(s.endless === true && s.phase === 'night', 'enterEndlessMode enables endless & enters night shop');
    const d15 = engine.advanceToNextDay(s, data, rng);
    check(!d15.ended && s.day === 15 && s.phase === 'fridge', 'Day 15 starts cleanly in endless mode');
  }

  // 4.11 Save/Load sanitizeLoadedState
  {
    const rng = makeRng(909);
    const s = engine.createInitialState(data);
    engine.startDay(s, data, rng);
    s.wok = [0, 999, -1];
    const cloned = JSON.parse(JSON.stringify(s));
    const loaded = engine.sanitizeLoadedState(cloned, data);
    check(loaded && loaded.day === 1 && loaded.wok.length === 1 && loaded.wok[0] === 0, 'sanitizeLoadedState strips out-of-bounds wok indices');
    const badVer = engine.sanitizeLoadedState({ ...cloned, saveVersion: 999 }, data);
    check(badVer === null, 'sanitizeLoadedState rejects mismatched saveVersion');
  }

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------
  console.log('\n----------------------------------------');
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log(`WARNINGS: ${warnings.length}`);
  if (warnings.length > 0) {
    console.log('\nWarnings:');
    warnings.forEach((w) => console.log(`  - ${w}`));
  }
  if (failures.length > 0) {
    console.log('\nFailures:');
    failures.forEach((f) => console.log(`  - ${f}`));
    process.exit(1);
  }
  console.log('\nALL RULE & DATA INTEGRITY TESTS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
