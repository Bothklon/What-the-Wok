// DOM rendering layer for "ครัววุ่นวายของไอเฮียต้อม (What the Wok, Hia Tom!)"
import {
  formatTemplate,
  getCurrentOrder,
  getFridgeCapacity,
  getFreezerCapacity,
  getRiderCallsMax,
  getRiderFee,
  canAutoFillRecipe,
  getUpgradeCost,
  getUpgradeLevel,
  evaluateEnding
} from './engine.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function t(data, lang, key, vars = {}) {
  const dict = data?.ui?.[lang] || data?.ui?.th || {};
  const fallback = data?.ui?.th?.[key] || key;
  return formatTemplate(dict[key] ?? fallback, vars);
}

export function createFallbackArt() {
  return {
    getSvgSpriteDefs() {
      return `<svg style="display:none" aria-hidden="true"><defs>
        <symbol id="s-bottle" viewBox="0 0 32 32">
          <rect x="12" y="3" width="8" height="5" fill="#B8332A" stroke="#231A14" stroke-width="1.5"/>
          <path d="M12 8 L9 14 L9 28 L23 28 L23 14 L20 8 Z" fill="currentColor" stroke="#231A14" stroke-width="1.8"/>
          <rect x="11" y="16" width="10" height="7" fill="#F6EFE0"/>
        </symbol>
        <symbol id="s-lime" viewBox="0 0 32 32">
          <path d="M5 18 A11 11 0 0 0 27 18 Z" fill="#5DA148" stroke="#231A14" stroke-width="1.8"/>
          <path d="M8 18 A8 8 0 0 0 24 18 Z" fill="#D5E884"/>
        </symbol>
        <symbol id="hia-tom" viewBox="0 0 64 74">
          <rect width="64" height="74" fill="#F6EFE0"/>
          <path d="M9 74 L13 46 L51 46 L55 74 Z" fill="#FFFDF7"/>
          <path d="M12 31 Q9 14 23 11 Q32 8 41 11 Q55 14 52 31 Q51 48 32 48 Q13 48 12 31 Z" fill="#FFFDF7"/>
          <path d="M16 74 L20 49 L27 49 Q32 57 37 49 L44 49 L48 74 Z" fill="#FFFDF7"/>
          <path d="M38 48 L51 48 L49 74 L36 74 Z" fill="#D13B32"/>
          <path d="M22 50 Q32 61 42 50" fill="none" stroke="#F7D147" stroke-width="3"/>
          <path d="M12.5 29 Q9.5 18 20 14 L23 28 Z M51.5 29 Q54.5 18 44 14 L41 28 Z" fill="#B9B2A5"/>
          <circle cx="32" cy="30" r="14.5" fill="#E5B58B"/>
          <path d="M20 25 Q25 23 29 26 M35 24 Q40 19 45 22" fill="none" stroke="#EAE4D8" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="25.5" cy="28" r="1.7" fill="#231A14"/>
          <circle cx="38.5" cy="27.2" r="1.8" fill="#231A14"/>
          <ellipse cx="25.2" cy="33.2" rx="4.7" ry="3.2" fill="none" stroke="#B88322" stroke-width="1.5"/>
          <ellipse cx="38.8" cy="33.2" rx="4.7" ry="3.2" fill="none" stroke="#B88322" stroke-width="1.5"/>
          <path d="M23 38.2 Q32 36 41 38.2" fill="none" stroke="#CFC8BA" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M25.5 41 Q33.5 43.4 41.5 38" fill="none" stroke="#231A14" stroke-width="2" stroke-linecap="round"/>
          <rect x="35.2" y="39.2" width="2.5" height="2.2" rx="0.5" fill="#F8CA3A"/>
          <line x1="40.2" y1="39.2" x2="53.5" y2="33.2" stroke="#B57522" stroke-width="2" stroke-linecap="round"/>
        </symbol>
      </defs></svg>`;
    },
    renderCustomerPuppet(_id, mood = 'normal') {
      const skin = mood === 'dead' ? '#B9C8A6' : (mood === 'angry' ? '#EBA088' : '#EBC39D');
      return `<svg viewBox="0 0 150 185" width="100%" height="100%">
        <path d="M28 185 L38 112 L112 112 L122 185 Z" fill="#8B3A2E" stroke="#231A14" stroke-width="2.5"/>
        <circle cx="75" cy="70" r="32" fill="${skin}" stroke="#231A14" stroke-width="2.5"/>
        <circle cx="62" cy="68" r="3" fill="#231A14"/><circle cx="88" cy="68" r="3" fill="#231A14"/>
        <path d="M65 82 Q75 88 85 82" fill="none" stroke="#231A14" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
    },
    renderStoveVisual(method) {
      const bg = method === 'boil' ? '#9CA6A8' : (method === 'fry' ? '#EBB434' : '#3A3734');
      return `<svg viewBox="0 0 140 108" width="140" height="108">
        <path d="M18 48 Q24 86 70 86 Q116 86 122 48 Z" fill="${bg}" stroke="#231A14" stroke-width="2.5"/>
        <ellipse cx="70" cy="48" rx="52" ry="16" fill="#5A5550" stroke="#231A14" stroke-width="2.2"/>
      </svg>`;
    },
    renderServeDish(method) {
      const fill = method === 'boil' ? '#C94B38' : '#F6EFE0';
      return `<svg viewBox="0 0 144 92" width="100%" height="92">
        <ellipse cx="72" cy="54" rx="56" ry="26" fill="${fill}" stroke="#231A14" stroke-width="2.5"/>
      </svg>`;
    }
  };
}

export function initArtSprites(art) {
  const host = document.getElementById('svg-defs-host');
  if (!host || !art?.getSvgSpriteDefs) return;
  host.innerHTML = art.getSvgSpriteDefs();
}

let toastTimer = null;
export function clearToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  const el = document.getElementById('toast');
  if (el) el.classList.remove('show');
}

export function showToast(msg, duration = 2200) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

function getIngMap(data) {
  const map = Object.create(null);
  for (const ing of data.ingredients || []) map[ing.id] = ing;
  return map;
}

function renderItemCard(item, index, data, lang, opts = {}) {
  const ingMap = getIngMap(data);
  const ing = ingMap[item.id] || { name: { th: item.id, en: item.id }, isWeird: false };
  const name = ing.name?.[lang] || item.id;

  const isSelected = Boolean(opts.isSelected);
  const isInWok = Boolean(opts.isInWok);
  const cardStateClass = item.stage === 'spoil'
    ? 'spoil'
    : (item.stage === 'warn' ? 'warn' : (ing.isWeird ? 'weird' : 'fresh'));

  let badgeText = t(data, lang, 'badgeFresh');
  let badgeClass = 'badge-fresh';

  if (isInWok) {
    badgeText = t(data, lang, 'badgeSelected');
    badgeClass = 'badge-selected';
  } else if (item.stage === 'spoil') {
    badgeText = t(data, lang, 'badgeSpoil');
    badgeClass = 'badge-spoil';
  } else if (item.stage === 'warn') {
    badgeText = t(data, lang, 'badgeWarn');
    badgeClass = 'badge-warn';
  } else if (ing.isWeird) {
    badgeText = t(data, lang, 'badgeWeird');
    badgeClass = 'badge-weird';
  }

  const freezeTag = item.frozen
    ? `<span class="freeze-tag" aria-label="frozen"><svg><use href="#ui-snow"/></svg></span>`
    : '';
  const stinkFx = item.stage === 'spoil'
    ? `<svg class="stink-fx" viewBox="0 0 48 24" aria-hidden="true"><use href="#fx-stink"/></svg>`
    : '';

  const actionAttr = opts.mode === 'drawer'
    ? `data-action="toggle-wok" data-index="${index}"`
    : `data-action="select-fridge" data-index="${index}"`;

  return `
    <button type="button" class="ing-card ${cardStateClass} ${item.frozen ? 'frozen' : ''} ${isSelected || isInWok ? 'selected' : ''}" ${actionAttr}>
      ${stinkFx}
      ${freezeTag}
      <span class="ing-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
      <svg class="ing-svg" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${escapeHtml(item.id)}"/></svg>
      <div class="ing-name">${escapeHtml(name)}</div>
    </button>`;
}

function renderShelfZones(state, data, lang, opts = {}) {
  const ingMap = getIngMap(data);
  const itemsWithIdx = state.fridge.map((item, idx) => ({ item, idx, ing: ingMap[item.id] }));

  const frozenList = itemsWithIdx.filter((x) => x.item.frozen);
  const vegList = itemsWithIdx.filter((x) => !x.item.frozen && x.ing?.category === 'veg');
  const mainList = itemsWithIdx.filter((x) => !x.item.frozen && x.ing?.category !== 'veg');

  const renderCard = ({ item, idx }) => renderItemCard(item, idx, data, lang, {
    mode: opts.mode,
    isSelected: opts.mode === 'morning' && idx === opts.selectedFridgeIdx,
    isInWok: opts.mode === 'drawer' && state.wok.includes(idx)
  });

  const sections = [];
  const hasFreezer = getFreezerCapacity(state, data) > 0;
  if (hasFreezer || frozenList.length > 0) {
    const fCards = frozenList.map(renderCard);
    const freeFreezeSlots = Math.max(0, getFreezerCapacity(state, data) - frozenList.length);
    for (let i = 0; i < freeFreezeSlots; i++) {
      fCards.push(`<div class="ing-card empty-slot">${escapeHtml(t(data, lang, 'emptySlot'))}</div>`);
    }
    sections.push(`
      <div class="shelf-zone zone-freezer">
        <div class="zone-label"><svg class="ic" aria-hidden="true"><use href="#ui-snow"/></svg>${escapeHtml(t(data, lang, 'fridgeZoneFreezer'))}</div>
        <div class="shelf-row-grid">${fCards.join('')}</div>
      </div>`);
  }

  const mainCards = mainList.map(renderCard);
  const emptyCount = Math.max(0, opts.emptySlots || 0);
  for (let i = 0; i < emptyCount; i++) {
    mainCards.push(`<div class="ing-card empty-slot">${escapeHtml(t(data, lang, 'emptySlot'))}</div>`);
  }
  if (mainCards.length > 0) {
    sections.push(`
      <div class="shelf-zone zone-main">
        <div class="zone-label">${escapeHtml(t(data, lang, 'fridgeZoneMain'))}</div>
        <div class="shelf-row-grid">${mainCards.join('')}</div>
      </div>`);
  }

  if (vegList.length > 0) {
    sections.push(`
      <div class="shelf-zone zone-crisper">
        <div class="zone-label">${escapeHtml(t(data, lang, 'fridgeZoneCrisper'))}</div>
        <div class="shelf-row-grid">${vegList.map(renderCard).join('')}</div>
      </div>`);
  }

  if (sections.length === 0) {
    return `<div class="shelf-zone zone-main"><div class="shelf-row-grid"><div class="ing-card empty-slot" style="grid-column:1/-1">${escapeHtml(t(data, lang, 'emptySlot'))}</div></div></div>`;
  }
  return sections.join('');
}

function renderHud(ctx) {
  const { state, data, lang, muted, view } = ctx;
  const hud = document.getElementById('hud');
  if (!hud) return;

  const showHud = state.phase !== 'title' && !(view?.introStep > 0);
  hud.classList.toggle('hidden', !showHud);
  if (!showHud) return;

  document.getElementById('hud-day-label').textContent = t(data, lang, 'dayShort');
  document.getElementById('hud-day-num').textContent = String(state.day);
  document.getElementById('hud-money').textContent = `฿${state.money}`;
  const ratingVal = Number(state.rating || 0);
  document.getElementById('hud-rating').textContent = ratingVal.toFixed(1);
  const starFill = document.getElementById('hud-star-fill');
  if (starFill) {
    starFill.style.width = `${Math.min(100, Math.max(8, (ratingVal / 5) * 100))}%`;
    starFill.classList.toggle('low', ratingVal < 3.0);
  }

  const qTotal = state.queue.length || 3;
  const qCur = Math.min(state.queueIndex + 1, qTotal);
  document.getElementById('hud-queue').textContent = t(data, lang, 'queueLabel', { cur: qCur, max: qTotal });

  const legendTarget = (data.endings || []).find((e) => e.id === 'legend') || {};
  const goalMoney = legendTarget.minMoney ?? 5100;
  const goalStars = legendTarget.minStars ?? 4.5;
  const showGoal = !state.endless && data.config?.showLegendGoalBar !== false;
  let subText = t(data, lang, 'hudShopShort');
  if (state.endless) {
    subText = t(data, lang, 'endlessBadge');
  } else if (showGoal) {
    if (state.money < goalMoney) {
      subText = t(data, lang, 'goalNeedMoney', { gap: goalMoney - state.money });
    } else if (ratingVal < goalStars) {
      subText = t(data, lang, 'goalNeedStars', { stars: goalStars });
    } else {
      subText = t(data, lang, 'goalDone');
    }
  }
  document.getElementById('hud-sub').textContent = subText;
  const goalFill = document.getElementById('hud-goal-fill');
  if (goalFill) {
    const moneyPct = Math.min(100, Math.max(0, (state.money / goalMoney) * 100));
    goalFill.style.width = `${showGoal ? moneyPct : 0}%`;
    goalFill.classList.toggle('done', showGoal && state.money >= goalMoney && ratingVal >= goalStars);
  }

  document.getElementById('btn-book-label').textContent = t(data, lang, 'bookShort');
  document.getElementById('btn-lang').textContent = t(data, lang, 'langShort');
  const soundUse = document.querySelector('#hud-sound-ic use');
  if (soundUse) soundUse.setAttribute('href', muted ? '#ui-sound-off' : '#ui-sound-on');
}

function getShopSignHtml(data, lang) {
  const title = t(data, lang, 'gameTitle');
  if (title.includes('วุ่นวาย')) {
    return `ครัว<span class="patch">วุ่นวาย</span>ของ<span class="patch p2">ไอ</span>เฮียต้อม`;
  }
  return `What the <span class="patch">Wok</span>, <span class="patch p2">Hia</span> Tom!`;
}

function renderTitle(ctx) {
  const { data, lang, muted, art, hasSave, meta, savedPreview, view } = ctx;
  const signEl = document.getElementById('title-sign-html');
  signEl.innerHTML = getShopSignHtml(data, lang);
  document.getElementById('title-slogan').textContent = t(data, lang, 'gameSub');

  document.getElementById('title-sound-btn').textContent = t(data, lang, muted ? 'soundOff' : 'soundOn');
  document.getElementById('title-lang-btn').textContent = t(data, lang, 'langBtn');
  document.getElementById('title-book-btn').textContent = t(data, lang, 'menuBookBtn');
  document.getElementById('title-settings-btn').textContent = t(data, lang, 'settingsBtn');
  document.getElementById('title-alley-tag').textContent = `✦ ${t(data, lang, 'alleyCrossTag')} ✦`;

  const hasDonateQr = Boolean(data?.config?.donateQr);
  const titleDonateBtn = document.getElementById('btn-title-donate');
  if (titleDonateBtn) {
    titleDonateBtn.classList.toggle('hidden', !hasDonateQr);
    document.getElementById('title-donate-btn-label').textContent = t(data, lang, 'donateBtn');
    document.getElementById('title-donate-sub').textContent = t(data, lang, 'donateSub');
  }

  const earnedEndings = Array.isArray(meta?.earnedEndings) ? meta.earnedEndings : [];
  for (const dot of document.querySelectorAll('#title-seals .seal-dot')) {
    dot.classList.toggle('earned', earnedEndings.includes(dot.dataset.seal));
  }
  document.getElementById('title-seals-label').textContent = t(data, lang, 'titleSealsLabel', { count: earnedEndings.length });

  const metaRecipes = new Set(meta?.discoveredRecipes || []);
  for (const [rid, rec] of Object.entries(savedPreview?.recipeBook || {})) {
    if (rec?.discovered) metaRecipes.add(rid);
  }
  document.getElementById('title-recipes-badge').textContent = t(data, lang, 'titleRecipesLabel', { count: metaRecipes.size });

  const contBtn = document.getElementById('btn-continue');
  contBtn.classList.toggle('hidden', !hasSave);
  contBtn.textContent = hasSave && savedPreview?.day
    ? `${t(data, lang, 'continueRun')} · ${t(data, lang, 'dayShort')} ${savedPreview.day}`
    : t(data, lang, 'continueRun');
  document.getElementById('btn-start-new').textContent = t(data, lang, 'startNew');

  const puppetHost = document.getElementById('title-puppet');
  if (puppetHost) {
    const mood = view?.titleMood || 'normal';
    puppetHost.setAttribute('aria-label', t(data, lang, 'titlePokeAria'));
    if (puppetHost.dataset.mood !== mood) {
      puppetHost.innerHTML = art.renderTitleHero
        ? art.renderTitleHero(mood)
        : art.renderCustomerPuppet('hia_tom', mood);
      puppetHost.dataset.mood = mood;
    }
  }

  const quipEl = document.getElementById('title-quip');
  if (quipEl) {
    const quipText = view?.titleQuipText || '';
    quipEl.classList.toggle('hidden', !quipText);
    quipEl.textContent = quipText;
  }
}

function renderIntroScreen(ctx) {
  const { data, lang, art, view } = ctx;
  if (!(view.introStep > 0)) return;
  document.getElementById('intro-brand').textContent = t(data, lang, 'gameTitle');
  document.getElementById('btn-skip-intro').textContent = t(data, lang, 'skipBtn');

  const panels = data.introComic || [];
  const grid = document.getElementById('intro-panels');
  grid.innerHTML = [1, 2, 3, 4].map((num) => {
    const shown = num <= view.introStep;
    const item = panels[num - 1];
    if (!shown) {
      return `<button type="button" class="comic-panel" data-action="advance-intro"><span class="comic-locked-num">${num}</span></button>`;
    }
    const svg = art.renderComicPanelSvg ? art.renderComicPanelSvg(num) : '';
    const cap = item?.[lang] || '';
    return `
      <button type="button" class="comic-panel shown" data-action="advance-intro">
        <span class="comic-num">${num}</span>
        <div class="comic-art">${svg}</div>
        <div class="comic-cap">${escapeHtml(cap)}</div>
      </button>`;
  }).join('');

  document.getElementById('btn-intro-next').textContent = view.introStep < 4
    ? t(data, lang, 'comicTapNext')
    : t(data, lang, 'comicStartBtn');
}

function renderFridgeScreen(ctx) {
  const { state, data, lang, view } = ctx;
  const cap = getFridgeCapacity(state, data);
  const ingMap = getIngMap(data);

  const cabinet = document.getElementById('fridge-cabinet');
  cabinet.classList.toggle('open', Boolean(view.fridgeDoorOpen));
  cabinet.classList.toggle('has-seal', getUpgradeLevel(state, 'fridge_seal') > 0);
  cabinet.classList.toggle('has-freezer', getFreezerCapacity(state, data) > 0);

  document.getElementById('fridge-door-title').textContent = t(data, lang, 'fridgeDoorTitle');
  document.getElementById('fridge-door-tap').textContent = t(data, lang, 'fridgeDoorTap');

  // Hia Tom sticky note (on fridge door) + mini banner (when door is swung open)
  const noteBox = document.getElementById('hia-note-box');
  const prankPill = document.getElementById('prank-pill');
  const noteTitle = document.getElementById('hia-note-title');
  const noteText = document.getElementById('hia-note-text');
  const avatarHost = document.getElementById('hia-note-avatar');
  const miniStrip = document.getElementById('hia-mini-strip');
  const prankPillOpen = document.getElementById('prank-pill-open');
  const openTextEl = document.getElementById('hia-open-text');

  if (avatarHost && !avatarHost.dataset.rendered) {
    avatarHost.innerHTML = `<svg viewBox="0 0 64 74" aria-hidden="true"><use href="#hia-tom"/></svg>`;
    avatarHost.dataset.rendered = '1';
  }

  let bodyQuote = '';
  if (state.prankEvent) {
    noteBox.classList.add('prank');
    miniStrip.classList.add('prank');
    prankPill.classList.remove('hidden');
    prankPillOpen.classList.remove('hidden');
    prankPill.textContent = t(data, lang, 'prankBanner');
    prankPillOpen.textContent = t(data, lang, 'prankBanner');
    noteTitle.textContent = state.prankEvent.name?.[lang] || '';
    bodyQuote = `"${state.prankEvent.note?.[lang] || ''}"`;
  } else {
    noteBox.classList.remove('prank');
    miniStrip.classList.remove('prank');
    prankPill.classList.add('hidden');
    prankPillOpen.classList.add('hidden');
    noteTitle.textContent = state.morningNote?.title?.[lang] || '';
    bodyQuote = `"${state.morningNote?.text?.[lang] || ''}"`;
  }
  noteText.textContent = bodyQuote;
  openTextEl.textContent = `${noteTitle.textContent}: ${bodyQuote}`;
  miniStrip.classList.toggle('hidden', !view.fridgeDoorOpen);

  document.getElementById('fridge-cap-text').textContent = t(data, lang, 'fridgeTitle', {
    count: state.fridge.length,
    max: cap
  });
  document.getElementById('leg-fresh').textContent = t(data, lang, 'badgeFresh');
  document.getElementById('leg-warn').textContent = t(data, lang, 'badgeWarn');
  document.getElementById('leg-spoil').textContent = t(data, lang, 'badgeSpoil');

  // Ensure selected index stays valid
  if (view.selectedFridgeIdx >= state.fridge.length) {
    view.selectedFridgeIdx = state.fridge.findIndex((it) => it.stage === 'spoil');
  }

  const emptyCount = Math.max(0, cap - state.fridge.length);
  document.getElementById('morning-grid').innerHTML = renderShelfZones(state, data, lang, {
    mode: 'morning',
    selectedFridgeIdx: view.selectedFridgeIdx,
    emptySlots: emptyCount
  });

  const scrollFade = document.getElementById('fridge-scroll-fade');
  document.getElementById('fridge-scroll-hint').textContent = t(data, lang, 'fridgeScrollHint');
  scrollFade.classList.toggle('hidden', !(view.fridgeDoorOpen && cap > 9));

  // Selected item caption
  const selBar = document.getElementById('fridge-select-bar');
  if (!view.fridgeDoorOpen) {
    selBar.textContent = t(data, lang, 'fridgeDoorTap');
  } else if (view.selectedFridgeIdx >= 0 && state.fridge[view.selectedFridgeIdx]) {
    const sel = state.fridge[view.selectedFridgeIdx];
    const selName = ingMap[sel.id]?.name?.[lang] || sel.id;
    const stageKey = sel.stage === 'spoil' ? 'badgeSpoil' : (sel.stage === 'warn' ? 'badgeWarn' : 'badgeFresh');
    selBar.textContent = t(data, lang, 'fridgeSelectedBar', { name: selName, stage: t(data, lang, stageKey) });
  } else {
    selBar.textContent = t(data, lang, 'fridgeIdleBar');
  }

  // Trash button label
  const trashBtn = document.getElementById('btn-fridge-trash');
  const trashLabel = document.getElementById('btn-fridge-trash-label');
  const hasSelection = view.fridgeDoorOpen && view.selectedFridgeIdx >= 0 && Boolean(state.fridge[view.selectedFridgeIdx]);
  trashBtn.disabled = !hasSelection;
  if (state.day <= (data.config?.trashFreeDays ?? 3)) {
    trashLabel.textContent = t(data, lang, 'trashWaivedBtn');
  } else if (state.freeTrashLeft > 0) {
    trashLabel.textContent = t(data, lang, 'trashFreeBtn', { left: state.freeTrashLeft });
  } else {
    trashLabel.textContent = t(data, lang, 'trashBtn', { cost: data.config?.trashPenalty ?? 20 });
  }

  // Freezer toggle button (only if fridge_freezer owned)
  const freezeCap = getFreezerCapacity(state, data);
  const freezeBtn = document.getElementById('btn-fridge-freeze');
  const freezeLabel = document.getElementById('btn-fridge-freeze-label');
  if (freezeCap > 0) {
    freezeBtn.classList.remove('hidden');
    freezeBtn.disabled = !hasSelection;
    const sel = hasSelection ? state.fridge[view.selectedFridgeIdx] : null;
    const frozenCount = state.fridge.filter((it) => it.frozen).length;
    freezeLabel.textContent = sel?.frozen
      ? t(data, lang, 'unfreezeBtnLabel')
      : t(data, lang, 'freezeBtnLabel', { used: frozenCount, max: freezeCap });
  } else {
    freezeBtn.classList.add('hidden');
  }

  document.getElementById('btn-open-stove').textContent = t(data, lang, 'openStoveBtn');
}

function renderStoveScreen(ctx) {
  const { state, data, lang, art, view } = ctx;
  const order = getCurrentOrder(state);
  if (!order) return;

  const ingMap = getIngMap(data);
  const customer = (data.customers || []).find((c) => c.id === order.customerId) || data.customers[0];
  const recipe = (data.recipes || []).find((r) => r.id === order.recipeId) || data.recipes[0];

  // Stall Diorama Backdrop (with alley view + night shift + shopfront upgrades)
  const backdropHost = document.getElementById('stall-backdrop');
  if (backdropHost && art.renderStallBackdrop) {
    backdropHost.innerHTML = art.renderStallBackdrop({
      hasSign: getUpgradeLevel(state, 'front_sign') > 0,
      hasChairs: getUpgradeLevel(state, 'front_chairs') > 0,
      isNight: state.queueIndex >= (state.queue.length || 3) - 1
    });
  }

  // Shop sign
  const signEl = document.getElementById('stove-shop-sign');
  signEl.innerHTML = getShopSignHtml(data, lang);

  // Top-right stage badges (episode, repeat order, prank)
  const badges = [];
  if (order.episode >= 1) {
    badges.push(`<span class="stage-badge">${escapeHtml(t(data, lang, 'storyEpisodeTag', { ep: order.episode }))}</span>`);
  }
  if (order.isRepeatOrder) {
    badges.push(`<span class="stage-badge alert">${escapeHtml(t(data, lang, 'repeatOrderTag'))}</span>`);
  }
  if (state.prankEvent) {
    badges.push(`<span class="stage-badge alert">${escapeHtml(state.prankEvent.name?.[lang] || '')}</span>`);
  }
  document.getElementById('stage-badges').innerHTML = badges.join('');

  // Customer bubble + traits + puppet
  const custName = customer.name?.[lang] || customer.id;
  const custTitle = customer.title?.[lang] || '';
  document.getElementById('cust-name').textContent = custTitle ? `${custName} · ${custTitle}` : custName;

  const orderPool = customer.orders?.[lang] || customer.orders?.th || ['"{dish}"'];
  const rawOrder = orderPool[order.orderIdx % orderPool.length] || orderPool[0];
  document.getElementById('order-slip-label').textContent = t(data, lang, 'orderSlipLabel');
  // Days 1-2, customers 2+: show the cooking method as a hint (customer 1 is taught by the spotlight)
  const methodHintOn = state.day <= 2 && state.queueIndex >= 1;
  const methodHintLabel = data.methods?.[recipe.method]?.stoveLabel?.[lang] || '';
  document.getElementById('cust-order-dish').textContent = methodHintOn && methodHintLabel
    ? `${recipe.name?.[lang] || recipe.id} · ${methodHintLabel}`
    : (recipe.name?.[lang] || recipe.id);
  document.getElementById('cust-order').textContent = `"${formatTemplate(rawOrder, { dish: recipe.name?.[lang] || recipe.id })}"`;

  const storyObj = (customer.storyArc || []).find((s) => s.episode === order.episode);
  const storyEl = document.getElementById('cust-story');
  if (storyObj?.intro?.[lang]) {
    storyEl.classList.remove('hidden');
    storyEl.textContent = storyObj.intro[lang];
  } else {
    storyEl.classList.add('hidden');
  }

  const traitsHtml = [];
  if (customer.originTag?.[lang]) {
    traitsHtml.push(`<span class="trait-pill origin">${escapeHtml(customer.originTag[lang])}</span>`);
  }
  for (const tr of (customer.traits || []).slice(0, 2)) {
    traitsHtml.push(`<span class="trait-pill">${escapeHtml(tr[lang] || tr.th)}</span>`);
  }
  document.getElementById('cust-traits').innerHTML = traitsHtml.join('');

  document.getElementById('puppet-stage').innerHTML = art.renderCustomerPuppet(customer.id, 'normal');

  // Stove SVG & Wok Slots
  const wokItemsForArt = state.wok
    .map((idx) => state.fridge[idx])
    .filter(Boolean)
    .map((it) => ({ id: it.id, state: it.stage, freshness: it.stage }));

  document.getElementById('stove-area').classList.toggle('cooking', Boolean(view.isCooking));
  document.getElementById('stove-svg').innerHTML = art.renderStoveVisual(state.method, wokItemsForArt, state.seasonings);

  const methodObj = data.methods?.[state.method];
  document.getElementById('wok-mode-text').textContent = methodObj?.stoveLabel?.[lang] || state.method;
  document.getElementById('wok-count').textContent = t(data, lang, 'wokCount', {
    cur: state.wok.length,
    max: data.config?.wokMaxSlots ?? 4
  });

  const maxWok = data.config?.wokMaxSlots ?? 4;
  let slotsHtml = '';
  for (let i = 0; i < maxWok; i++) {
    const fridgeIdx = state.wok[i];
    const item = fridgeIdx !== undefined ? state.fridge[fridgeIdx] : null;
    if (item) {
      const ing = ingMap[item.id];
      const cls = item.stage === 'spoil' ? 'spoil' : (item.stage === 'warn' ? 'warn' : (ing?.isWeird ? 'weird' : ''));
      const nm = ing?.name?.[lang] || item.id;
      slotsHtml += `<button type="button" class="wok-chip ${cls}" data-action="toggle-wok" data-index="${fridgeIdx}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${escapeHtml(item.id)}"/></svg><span>${escapeHtml(nm)} ×</span></button>`;
    } else {
      slotsHtml += `<div class="wok-chip empty">${escapeHtml(t(data, lang, 'emptySlot'))}</div>`;
    }
  }
  document.getElementById('wok-slots').innerHTML = slotsHtml;
  document.getElementById('wok-hint').textContent = t(data, lang, 'wokHint');

  // One-tap "cook from my recipe book": only for recipes the player has already cooked once
  const autoBtn = document.getElementById('btn-autofill');
  if (autoBtn) {
    const knownIds = new Set(ctx.meta?.discoveredRecipes || []);
    const canAuto = state.spotlightStep === 0 && !view.isCooking && canAutoFillRecipe(state, order.recipeId, knownIds);
    autoBtn.classList.toggle('hidden', !canAuto);
    document.getElementById('wok-hint').classList.toggle('hidden', canAuto);
    document.getElementById('btn-autofill-label').textContent = t(data, lang, 'autoFillBtn');
  }

  // Rider is on call every day from Day 1 (the phone upgrade adds calls and lowers the fee)
  const riderBtn = document.getElementById('btn-rider');
  riderBtn.classList.remove('hidden', 'locked');
  riderBtn.disabled = state.riderCallsLeft <= 0;
  document.getElementById('btn-rider-label').textContent = t(data, lang, 'riderBtn', { left: state.riderCallsLeft });

  // Method buttons
  const stirLocked = state.prankEvent?.effect === 'lock_stirfry';
  for (const m of ['stirfry', 'boil', 'fry']) {
    const btn = document.getElementById(`m-${m}`);
    const label = data.methods?.[m]?.name?.[lang] || m;
    const isLocked = m === 'stirfry' && stirLocked;
    btn.classList.toggle('active', state.method === m);
    btn.classList.toggle('locked', isLocked);
    btn.innerHTML = isLocked
      ? `<svg class="ic" aria-hidden="true"><use href="#ui-lock"/></svg>${escapeHtml(label)}`
      : escapeHtml(label);
  }

  const drawerBtn = document.getElementById('btn-fridge-drawer');
  drawerBtn.textContent = t(data, lang, 'fridgeOpenBtn', { count: state.fridge.length });

  // 6 Seasonings row
  const fishLocked = state.prankEvent?.effect === 'lock_fishsauce';
  document.getElementById('season-row').innerHTML = (data.seasonings || []).map((s) => {
    const isLocked = s.id === 'fishsauce' && fishLocked;
    const isOn = Boolean(state.seasonings[s.id]) && !isLocked;
    const label = s.name?.[lang] || s.id;
    return `
      <button type="button" class="s-btn ${isOn ? 'on' : ''} ${isLocked ? 'locked' : ''}" data-action="toggle-seasoning" data-id="${escapeHtml(s.id)}">
        <svg style="color:${escapeHtml(s.color)}" aria-hidden="true"><use href="#${escapeHtml(s.icon || 's-bottle')}"/></svg>
        ${escapeHtml(label)}
      </button>`;
  }).join('');

  document.getElementById('btn-serve').textContent = view.isCooking
    ? t(data, lang, 'cookingLabel')
    : t(data, lang, 'serveBtn');

  // Fridge Drawer
  const drawerEl = document.getElementById('fridge-drawer');
  drawerEl.classList.toggle('open', view.drawerOpen);
  drawerEl.setAttribute('aria-hidden', view.drawerOpen ? 'false' : 'true');
  document.getElementById('drawer-title').textContent = t(data, lang, 'drawerTitle', { max: maxWok });
  document.getElementById('btn-drawer-close').textContent = t(data, lang, 'closeBtn');
  const drawerTipEl = document.getElementById('drawer-tip');
  if (drawerTipEl) {
    let tipText = '';
    const tutorialOn = state.phase === 'stove' && state.day === 1 && state.queueIndex === 0 && state.spotlightStep > 0;
    if (tutorialOn && recipe?.ingredients?.length) {
      const names = recipe.ingredients.map((id) => ingMap[id]?.name?.[lang] || id).join(' + ');
      tipText = t(data, lang, 'tutorialDrawerTip', { items: names });
    } else if (state.fridge.length === 0) {
      tipText = t(data, lang, 'drawerEmptyTip');
    } else if (state.spotlightStep === 0 && recipe?.ingredients?.length) {
      const fridgeIds = new Set(state.fridge.map((it) => it.id));
      if (recipe.ingredients.some((id) => !fridgeIds.has(id))) {
        tipText = t(data, lang, 'drawerImprovTip');
      }
    }
    drawerTipEl.classList.toggle('hidden', !tipText);
    if (tipText) drawerTipEl.textContent = tipText;
  }
  if (view.drawerOpen) {
    document.getElementById('drawer-grid').innerHTML = renderShelfZones(state, data, lang, { mode: 'drawer' });
  }

  // Live Hia Tom kitchen peek (never during Day 1 spotlight or drawer open)
  const peekEl = document.getElementById('hia-peek');
  const peekTextEl = document.getElementById('hia-peek-text');
  if (peekEl && peekTextEl) {
    const showPeek = Boolean(view.cookPeekText && state.spotlightStep === 0 && !view.drawerOpen);
    peekEl.classList.toggle('hidden', !showPeek);
    peekEl.setAttribute('aria-hidden', showPeek ? 'false' : 'true');
    if (showPeek) peekTextEl.textContent = view.cookPeekText;
  }

  // Day 1 Queue 1 Spotlight 3-step visual guidance
  renderSpotlight(ctx);
}

function renderSpotlight(ctx) {
  const { state, data, lang, view } = ctx;
  const bar = document.getElementById('spotlight-bar');
  const veil = document.getElementById('spotlight-veil');
  const textEl = document.getElementById('spotlight-text');

  // Clear previous focus rings
  for (const el of document.querySelectorAll('.spotlight-focus')) {
    el.classList.remove('spotlight-focus');
  }

  const active = state.phase === 'stove' && state.day === 1 && state.queueIndex === 0 && state.spotlightStep > 0;
  bar.classList.toggle('hidden', !active);
  veil.classList.toggle('hidden', !active);
  if (!active) return;

  const skipTutBtn = document.getElementById('btn-skip-tut');
  if (skipTutBtn) skipTutBtn.textContent = t(data, lang, 'skipTutBtn');

  const step = state.spotlightStep;
  if (step === 1) {
    textEl.textContent = t(data, lang, 'spotlight1');
    const target = view.drawerOpen
      ? document.getElementById('fridge-drawer')
      : document.getElementById('btn-fridge-drawer');
    if (target) target.classList.add('spotlight-focus');
  } else if (step === 2) {
    if (view.drawerOpen) {
      textEl.textContent = t(data, lang, 'closeFridgeFirst');
      const closeBtn = document.getElementById('btn-drawer-close');
      if (closeBtn) closeBtn.classList.add('spotlight-focus');
    } else {
      const spotOrder = getCurrentOrder(state);
      const spotRecipe = (data.recipes || []).find((r) => r.id === spotOrder?.recipeId);
      const seaNames = (spotRecipe?.seasonings || [])
        .map((id) => (data.seasonings || []).find((s) => s.id === id)?.name?.[lang] || id)
        .join(', ');
      textEl.textContent = seaNames
        ? t(data, lang, 'tutorialSeasonTip', { seasonings: seaNames })
        : t(data, lang, 'spotlight2');
      const mRow = document.querySelector('.method-row');
      const sRow = document.getElementById('season-row');
      if (mRow) mRow.classList.add('spotlight-focus');
      if (sRow) sRow.classList.add('spotlight-focus');
    }
  } else if (step === 3) {
    textEl.textContent = t(data, lang, 'spotlight3');
    const serveBtn = document.getElementById('btn-serve');
    if (serveBtn) serveBtn.classList.add('spotlight-focus');
  }
}

function highlightReviewHtml(reviewText, term) {
  const safe = escapeHtml(reviewText || '');
  if (!term) return `"${safe}"`;
  const safeTerm = escapeHtml(term);
  const idx = safe.indexOf(safeTerm);
  if (idx < 0) return `"${safe}"`;
  return `"${safe.slice(0, idx)}<b>${safeTerm}</b>${safe.slice(idx + safeTerm.length)}"`;
}

function renderReceiptScreen(ctx) {
  const { state, data, lang, art } = ctx;
  const rec = state.lastReceipt;
  if (!rec) return;

  const ingMap = getIngMap(data);
  const seaMap = Object.create(null);
  for (const s of data.seasonings || []) seaMap[s.id] = s;
  const cust = (data.customers || []).find((c) => c.id === rec.customerId);
  const methodLabel = data.methods?.[rec.method]?.stoveLabel?.[lang] || rec.method;
  const qTag = t(data, lang, 'receiptQueueTag', { cur: rec.queueNum || 1, max: rec.queueTotal || 3 });

  document.getElementById('rec-brand').textContent = t(data, lang, 'gameTitle');
  document.getElementById('rec-meta').textContent = `${t(data, lang, 'receiptTitle', { day: rec.day })} · ${qTag} · ${t(data, lang, 'gameSub')}`;
  document.getElementById('rec-method-pill').textContent = methodLabel;

  const stamp = document.getElementById('rec-stamp');
  const starWord = t(data, lang, 'starSuffix', { stars: rec.stars });
  stamp.textContent = `${'★'.repeat(rec.stars)} ${starWord}`;
  stamp.className = 'stamp' + (rec.stars >= 4 ? ' gold' : '');

  const prankStamp = document.getElementById('rec-prank-stamp');
  if (rec.prankBadge?.[lang]) {
    prankStamp.classList.remove('hidden');
    prankStamp.textContent = rec.prankBadge[lang];
  } else {
    prankStamp.classList.add('hidden');
  }

  const artWok = (rec.wokSnapshot || []).map((it) => ({ id: it.id, state: it.stage, freshness: it.stage }));
  document.getElementById('rec-dish-svg').innerHTML = art.renderServeDish(rec.method, artWok, rec.aura, {
    seasonings: rec.seasoningsSnapshot || {}
  });
  document.getElementById('rec-face-svg').innerHTML = art.renderCustomerPuppet(rec.customerId, rec.mood);

  document.getElementById('rec-dish-name').textContent = rec.dishName?.[lang] || '';
  const payPill = document.getElementById('rec-pay');
  payPill.textContent = `+฿${rec.pay}`;
  payPill.classList.toggle('zero', rec.pay <= 0);

  // Itemized receipt ledger (ingredients + seasonings + shop rating & book progress)
  const ingChips = (rec.wokSnapshot || []).map((it) => {
    const ing = ingMap[it.id];
    const name = escapeHtml(ing?.name?.[lang] || it.id);
    const cls = it.stage === 'spoil' ? 'spoil' : (it.stage === 'warn' ? 'warn' : '');
    return `<span class="rec-chip ${cls}"><svg aria-hidden="true"><use href="#i-${escapeHtml(it.id)}"/></svg>${name}</span>`;
  }).join('');
  const ingHtml = ingChips || `<span class="rec-chip-muted">${escapeHtml(t(data, lang, 'receiptEmptyWok'))}</span>`;

  const activeSeasonings = Object.entries(rec.seasoningsSnapshot || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([sid]) => seaMap[sid])
    .filter(Boolean);
  const sauceChips = activeSeasonings.map((s) => {
    const sym = s.icon === 'lime' ? '#s-lime' : '#s-bottle';
    const name = escapeHtml(s.name?.[lang] || s.id);
    return `<span class="rec-chip"><svg style="color:${escapeHtml(s.color || '#8B2626')}" aria-hidden="true"><use href="${sym}"/></svg>${name}</span>`;
  }).join('');
  const sauceHtml = sauceChips || `<span class="rec-chip-muted">${escapeHtml(t(data, lang, 'receiptNoSauce'))}</span>`;

  const ratingBefore = Number(rec.ratingBefore ?? state.rating ?? 4).toFixed(1);
  const ratingAfter = Number(rec.ratingAfter ?? state.rating ?? 4).toFixed(1);
  const ratingDiff = Number(ratingAfter) - Number(ratingBefore);
  const deltaHtml = Math.abs(ratingDiff) >= 0.05
    ? `<span class="rec-delta ${ratingDiff > 0 ? 'up' : 'down'}">${ratingDiff > 0 ? '▲' : '▼'}</span>`
    : '';
  const discoveredCount = Object.values(state.recipeBook || {}).filter((r) => r.discovered).length;
  const totalRecipes = (data.recipes || []).length || 20;

  document.getElementById('rec-ledger').innerHTML = `
    <div class="rec-ledger-row">
      <span class="rec-ledger-label">${escapeHtml(t(data, lang, 'receiptIngLabel'))}</span>
      <div class="rec-chip-list">${ingHtml}</div>
    </div>
    <div class="rec-ledger-row">
      <span class="rec-ledger-label">${escapeHtml(t(data, lang, 'receiptSauceLabel'))}</span>
      <div class="rec-chip-list">${sauceHtml}</div>
    </div>
    ${rec.starReason?.[lang] ? `
    <div class="rec-ledger-row">
      <span class="rec-ledger-label">${escapeHtml(t(data, lang, 'starReasonLabel'))}</span>
      <div class="rec-chip-list"><span class="rec-chip-muted">${escapeHtml(rec.starReason[lang])}</span></div>
    </div>` : ''}
    <div class="rec-ledger-foot">
      <span>${escapeHtml(t(data, lang, 'receiptRatingLabel'))}: ★ ${ratingAfter} ${deltaHtml}</span>
      <span>${escapeHtml(t(data, lang, 'receiptBookProgress', { cur: discoveredCount, max: totalRecipes }))}</span>
    </div>`;

  const custName = cust?.name?.[lang] || rec.customerId;
  const epBadge = rec.episode ? t(data, lang, 'storyEpisodeTag', { ep: rec.episode }) : '';
  document.getElementById('rec-cust-meta').innerHTML = `<span>${escapeHtml(custName)}</span><span>${escapeHtml(epBadge)}</span>`;

  const reviewEl = document.getElementById('rec-review');
  reviewEl.className = 'review-box' + (rec.stars >= 4 ? ' good' : '');
  reviewEl.innerHTML = highlightReviewHtml(rec.review?.[lang], rec.highlightTerm?.[lang]);

  const storyAfterEl = document.getElementById('rec-story-after');
  if (rec.storyAfter?.[lang]) {
    storyAfterEl.classList.remove('hidden');
    storyAfterEl.textContent = rec.storyAfter[lang];
  } else {
    storyAfterEl.classList.add('hidden');
  }

  const hiaAvatar = document.getElementById('rec-hia-avatar');
  if (hiaAvatar && !hiaAvatar.dataset.rendered) {
    hiaAvatar.innerHTML = `<svg viewBox="0 0 64 74" aria-hidden="true"><use href="#hia-tom"/></svg>`;
    hiaAvatar.dataset.rendered = '1';
  }
  const hiaPrefix = t(data, lang, 'hiaPrefix');
  document.getElementById('rec-hia').textContent = `${hiaPrefix}: "${rec.hiaComment?.[lang] || ''}"`;
  document.getElementById('rec-hashtag').textContent = t(data, lang, 'hashtagShort');

  document.getElementById('btn-save-receipt-label').textContent = t(data, lang, 'receiptSaveBtn');
  const isLast = state.queueIndex + 1 >= state.queue.length;
  document.getElementById('btn-next-queue').textContent = t(data, lang, isLast ? 'closeShopBtn' : 'nextQueueBtn');
}

function renderNightScreen(ctx) {
  const { state, data, lang, view, art } = ctx;
  const hasSign = getUpgradeLevel(state, 'front_sign') > 0;
  const hasChairs = getUpgradeLevel(state, 'front_chairs') > 0;

  const backdropHost = document.getElementById('night-backdrop');
  if (backdropHost) {
    const key = `${hasSign ? 1 : 0}-${hasChairs ? 1 : 0}`;
    if (backdropHost.dataset.nightKey !== key) {
      backdropHost.innerHTML = art?.renderStallBackdrop
        ? art.renderStallBackdrop({ isNight: true, hasSign, hasChairs })
        : '';
      backdropHost.dataset.nightKey = key;
    }
  }

  const nightMood = state.todayEarnings >= 160 ? 'happy' : 'normal';
  const puppetHost = document.getElementById('night-puppet');
  if (puppetHost && puppetHost.dataset.mood !== nightMood) {
    puppetHost.innerHTML = art?.renderCustomerPuppet ? art.renderCustomerPuppet('hia_tom', nightMood) : '';
    puppetHost.dataset.mood = nightMood;
  }

  document.getElementById('night-title').textContent = t(data, lang, 'nightTitle', { day: state.day });
  document.getElementById('night-summary').textContent = t(data, lang, 'nightSurviveSummary', {
    served: state.servedToday,
    money: state.money
  });
  document.getElementById('night-stats-row').innerHTML = `
    <span class="night-stat-chip">${escapeHtml(t(data, lang, 'nightStatsGuests', { n: state.servedToday }))}</span>
    <span class="night-stat-chip good">${escapeHtml(t(data, lang, 'nightStatsEarned', { earn: state.todayEarnings || 0 }))}</span>
    <span class="night-stat-chip">${escapeHtml(t(data, lang, 'nightStatsCash', { money: state.money }))}</span>`;
  document.getElementById('night-warn').textContent = t(data, lang, 'nightSpoilWarn');

  const trackLabels = {
    fridge: t(data, lang, 'trackFridge'),
    stove: t(data, lang, 'trackStove'),
    helper: t(data, lang, 'trackHelper'),
    front: t(data, lang, 'trackFront')
  };

  for (const btn of document.querySelectorAll('#track-tabs .track-tab')) {
    const tr = btn.dataset.track;
    const hasAffordable = (data.upgrades || []).some((u) => {
      if (u.track !== tr) return false;
      const lv = getUpgradeLevel(state, u.id);
      return lv < (u.maxLevel || 1) && state.money >= getUpgradeCost(u, lv);
    });
    const label = escapeHtml(trackLabels[tr] || tr);
    const dot = hasAffordable ? `<span class="tab-dot" aria-hidden="true"></span>` : '';
    btn.innerHTML = `${label}${dot}`;
    btn.classList.toggle('active', tr === view.activeTrack);
  }

  const nightHia = document.getElementById('night-hia-line');
  const defaultHiaLine = state.todayEarnings >= 160
    ? t(data, lang, 'nightHiaDefaultGood')
    : t(data, lang, 'nightHiaDefaultMid');
  nightHia.textContent = view.nightHiaMsg || defaultHiaLine;

  const list = (data.upgrades || []).filter((u) => u.track === view.activeTrack);
  document.getElementById('upgrade-list').innerHTML = list.map((u) => {
    const lv = getUpgradeLevel(state, u.id);
    const maxLv = u.maxLevel || 1;
    const isMax = lv >= maxLv;
    const cost = getUpgradeCost(u, lv);
    const canAfford = state.money >= cost;
    const lvTag = maxLv > 1 ? ` (${lv}/${maxLv})` : '';
    const pipsHtml = maxLv > 1
      ? `<span class="upg-lv-pips" aria-hidden="true">${Array.from({ length: maxLv }, (_, idx) => `<i class="upg-pip ${idx < lv ? 'on' : ''}"></i>`).join('')}</span>`
      : '';
    const btnText = isMax ? t(data, lang, 'installedStamp') : t(data, lang, 'upgradeBuy', { cost });

    return `
      <div class="upg-card ${isMax ? 'owned' : (canAfford ? 'can-buy' : '')}">
        <div class="upg-icon"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#u-${escapeHtml(u.id)}"/></svg></div>
        <div class="upg-info">
          <div class="upg-name">${escapeHtml((u.name?.[lang] || u.id) + lvTag)}${pipsHtml}</div>
          <div class="upg-desc">${escapeHtml(u.desc?.[lang] || '')}</div>
        </div>
        <button type="button" class="upg-btn ${isMax ? 'owned' : ''}" data-action="buy-upgrade" data-id="${escapeHtml(u.id)}" ${isMax || !canAfford ? 'disabled' : ''}>
          ${escapeHtml(btnText)}
        </button>
      </div>`;
  }).join('');

  // Fridge overnight peek strip
  const fridgeCap = getFridgeCapacity(state, data);
  const freezerMax = getFreezerCapacity(state, data);
  const freshCnt = state.fridge.filter((it) => it.stage === 'fresh').length;
  const warnCnt = state.fridge.filter((it) => it.stage === 'warn').length;
  const spoilCnt = state.fridge.filter((it) => it.stage === 'spoil').length;
  const frozenCnt = state.fridge.filter((it) => it.frozen).length;

  document.getElementById('night-fridge-head').textContent = t(data, lang, 'nightFridgeHead', {
    cur: state.fridge.length,
    max: fridgeCap
  });
  const peekPills = [
    `<span class="nf-pill fresh">${escapeHtml(t(data, lang, 'nightFridgeFresh', { n: freshCnt }))}</span>`,
    `<span class="nf-pill warn">${escapeHtml(t(data, lang, 'nightFridgeWarn', { n: warnCnt }))}</span>`,
    `<span class="nf-pill spoil">${escapeHtml(t(data, lang, 'nightFridgeSpoil', { n: spoilCnt }))}</span>`
  ];
  if (freezerMax > 0) {
    peekPills.push(`<span class="nf-pill freeze">${escapeHtml(t(data, lang, 'nightFridgeFreezer', { cur: frozenCnt, max: freezerMax }))}</span>`);
  }
  document.getElementById('night-fridge-pills').innerHTML = peekPills.join('');

  const iconsHost = document.getElementById('night-fridge-icons');
  if (iconsHost) {
    iconsHost.innerHTML = state.fridge.map((it) => {
      const cls = `${it.stage === 'spoil' ? 'spoil' : (it.stage === 'warn' ? 'warn' : '')} ${it.frozen ? 'frozen' : ''}`.trim();
      return `<span class="nf-mini ${cls}"><svg aria-hidden="true"><use href="#i-${escapeHtml(it.id)}"/></svg></span>`;
    }).join('');
    iconsHost.classList.toggle('hidden', state.fridge.length === 0);
  }

  document.getElementById('btn-next-day').textContent = t(data, lang, 'nextDayBtn');
}

function renderEndingScreen(ctx) {
  const { state, data, lang, art } = ctx;
  const ending = (data.endings || []).find((e) => e.id === state.endingId) || evaluateEnding(state, data);
  const discovered = Object.values(state.recipeBook || {}).filter((r) => r.discovered).length;
  const totalRecipes = (data.recipes || []).length || 20;

  document.getElementById('ending-seal').textContent = ending.seal?.[lang] || '';
  document.getElementById('ending-title').textContent = ending.title?.[lang] || '';
  document.getElementById('ending-puppet').innerHTML = art.renderCustomerPuppet(
    'hia_tom',
    ending.id === 'bankrupt' ? 'angry' : 'happy'
  );
  document.getElementById('ending-stats').innerHTML = `
    <div class="stat-box"><small>${escapeHtml(t(data, lang, 'moneyLabel'))}</small><b>฿${state.money}</b></div>
    <div class="stat-box"><small>${escapeHtml(t(data, lang, 'starLabel'))}</small><b>★ ${Number(state.rating || 0).toFixed(1)}</b></div>
    <div class="stat-box"><small>${escapeHtml(t(data, lang, 'menuBookBtn'))}</small><b>${discovered}/${totalRecipes}</b></div>
  `;
  document.getElementById('ending-summary').textContent = ending.summary?.[lang] || '';
  document.getElementById('ending-hia').textContent = ending.hiaLine?.[lang] || '';

  document.getElementById('btn-endless').textContent = t(data, lang, 'endlessBtn');
  document.getElementById('btn-restart-ending').textContent = t(data, lang, 'restartBtn');
  const endDonateBtn = document.getElementById('btn-ending-donate');
  if (endDonateBtn) {
    endDonateBtn.classList.toggle('hidden', !data?.config?.donateQr);
    document.getElementById('ending-donate-label').textContent = t(data, lang, 'donateBtn');
  }
}

function renderBookModal(ctx) {
  const { state, data, lang, muted, view, art, meta, savedPreview } = ctx;
  const modal = document.getElementById('modal-book');
  modal.classList.toggle('hidden', !view.bookOpen);
  if (!view.bookOpen) return;

  const bookSource = state.phase === 'title' && savedPreview ? savedPreview : state;
  const tab = view.bookTab === 'customers' ? 'customers' : 'recipes';

  document.getElementById('book-title').textContent = t(data, lang, 'menuBookTitle');
  document.getElementById('book-sub').textContent = t(data, lang, 'menuBookSub');
  document.getElementById('btn-book-close').textContent = t(data, lang, 'closeBtn');
  document.getElementById('book-sound-btn').textContent = t(data, lang, muted ? 'soundOff' : 'soundOn');
  document.getElementById('book-lang-btn').textContent = t(data, lang, 'langBtn');
  document.getElementById('book-restart-btn').textContent = view.confirmResetArmed
    ? t(data, lang, 'confirmRestartBtn')
    : t(data, lang, 'restartBtn');
  document.getElementById('book-restart-btn').classList.toggle('hidden', state.phase === 'title');

  const discoveredSet = new Set(meta?.discoveredRecipes || []);
  for (const [rid, rec] of Object.entries(bookSource.recipeBook || {})) {
    if (rec?.discovered) discoveredSet.add(rid);
  }
  const metCustSet = new Set(meta?.metCustomers || []);
  for (const [cid, ep] of Object.entries(bookSource.customerEpisodes || {})) {
    if ((ep?.visits || 0) > 0) metCustSet.add(cid);
  }

  const tabRecEl = document.getElementById('book-tab-recipes');
  const tabCustEl = document.getElementById('book-tab-customers');
  tabRecEl.textContent = t(data, lang, 'bookTabRecipes', { count: discoveredSet.size });
  tabCustEl.textContent = t(data, lang, 'bookTabCustomers', { count: metCustSet.size });
  tabRecEl.classList.toggle('active', tab === 'recipes');
  tabCustEl.classList.toggle('active', tab === 'customers');

  if (tab === 'customers') {
    const custHtml = (data.customers || []).map((c) => {
      const epState = bookSource.customerEpisodes?.[c.id];
      const visits = epState?.visits || 0;
      const met = visits > 0 || metCustSet.has(c.id);
      const epNum = Math.min(3, Math.max(1, epState?.episode || 1));
      const mood = epState?.completed ? 'happy' : 'normal';
      const portrait = art?.renderCustomerPuppet?.(c.id, mood) || '';
      const name = met ? (c.name?.[lang] || c.id) : '???';
      const sub = met ? `${c.title?.[lang] || ''} · ${c.originTag?.[lang] || ''}` : t(data, lang, 'customerNotMet');
      const epLabel = met
        ? t(data, lang, 'customerVisits', { visits: Math.max(1, visits), ep: t(data, lang, 'storyEpisodeTag', { ep: epNum }) })
        : '';

      return `
        <div class="cust-row ${met ? '' : 'locked'}">
          <div class="cust-av">${portrait}</div>
          <div>
            <div class="cust-meta-name">${escapeHtml(name)}</div>
            <div class="cust-meta-sub">${escapeHtml(sub)}</div>
            ${epLabel ? `<div class="cust-meta-ep">${escapeHtml(epLabel)}</div>` : ''}
          </div>
        </div>`;
    }).join('');
    document.getElementById('book-list').innerHTML = custHtml;
    return;
  }

  const currentOrder = state.phase === 'stove' ? getCurrentOrder(state) : null;
  const activeRecipeId = currentOrder?.recipeId || null;
  const hasClueBoard = getUpgradeLevel(bookSource, 'helper_hintboard') > 0;
  const groups = ['stirfry', 'boil', 'fry'];
  const html = [];

  const renderRecipeRow = (r, isActiveOrder = false) => {
    const rec = bookSource.recipeBook?.[r.id];
    const discovered = Boolean(rec?.discovered) || discoveredSet.has(r.id);
    const unlocked = (r.unlockDay || 1) <= (bookSource.day || 1) || discovered || isActiveOrder;
    const best = rec?.bestStars || 0;
    const starText = best > 0
      ? t(data, lang, 'menuBestStars', { stars: best })
      : t(data, lang, 'menuLocked');

    let cluesHtml = '';
    if (hasClueBoard && rec?.clues?.length > 0) {
      const joined = rec.clues.map((c) => c[lang] || c.th).join(' · ');
      cluesHtml = `<div class="book-clues">${escapeHtml(t(data, lang, 'cluePrefix'))} ${escapeHtml(joined)}</div>`;
    }
    const orderTag = isActiveOrder
      ? `<span class="book-order-tag">${escapeHtml(t(data, lang, 'bookCurrentOrder'))}</span>`
      : '';
    const dishIco = (discovered || isActiveOrder) && art?.renderServeDish
      ? `<div class="book-dish-ico">${art.renderServeDish(r.method, (r.ingredients || []).slice(0, 3).map((id) => ({ id, state: 'fresh' })), best >= 4 ? 'gold' : 'mid')}</div>`
      : '';

    return `
      <div class="book-row ${isActiveOrder ? 'current-order' : ''}">
        <div class="book-row-main">
          ${dishIco}
          <div class="book-row-body">
            <div class="book-row-top">
              <span class="book-name">${orderTag}${escapeHtml(unlocked ? (r.name?.[lang] || r.id) : '???')}</span>
              <span class="book-stars ${best > 0 ? '' : 'locked'}">${escapeHtml(starText)}</span>
            </div>
            ${cluesHtml}
          </div>
        </div>
      </div>`;
  };

  if (activeRecipeId) {
    const activeRec = (data.recipes || []).find((r) => r.id === activeRecipeId);
    if (activeRec) html.push(renderRecipeRow(activeRec, true));
  }

  for (const m of groups) {
    const groupTitle = data.methods?.[m]?.stoveLabel?.[lang] || m;
    html.push(`<div class="book-group-title">${escapeHtml(groupTitle)}</div>`);
    const recipes = (data.recipes || []).filter((r) => r.method === m);

    for (const r of recipes) {
      if (r.id === activeRecipeId) continue;
      html.push(renderRecipeRow(r, false));
    }
  }

  document.getElementById('book-list').innerHTML = html.join('');
}

function renderSettingsModal(ctx) {
  const { state, data, lang, muted, view } = ctx;
  const modal = document.getElementById('modal-settings');
  if (!modal) return;
  modal.classList.toggle('hidden', !view.settingsOpen);
  if (!view.settingsOpen) return;

  document.getElementById('settings-title').textContent = t(data, lang, 'settingsTitle');
  document.getElementById('settings-sub').textContent = t(data, lang, 'settingsSub');
  document.getElementById('btn-settings-close').textContent = t(data, lang, 'closeBtn');
  document.getElementById('set-sound-btn').textContent = t(data, lang, muted ? 'soundOff' : 'soundOn');
  document.getElementById('set-lang-btn').textContent = t(data, lang, 'langBtn');
  document.getElementById('set-transfer-title').textContent = t(data, lang, 'transferSectionTitle');
  document.getElementById('set-transfer-hint').textContent = t(data, lang, 'transferHint');
  document.getElementById('btn-copy-save').textContent = t(data, lang, 'copySaveBtn');
  document.getElementById('btn-import-save').textContent = t(data, lang, 'importSaveBtn');
  document.getElementById('set-save-code').placeholder = t(data, lang, 'saveCodePlaceholder');
  document.getElementById('btn-replay-tut').textContent = t(data, lang, 'replayTutBtn');
  document.getElementById('btn-replay-tut').classList.toggle('hidden', state.phase === 'title');
  document.getElementById('set-restart-btn').textContent = view.confirmResetArmed
    ? t(data, lang, 'confirmRestartBtn')
    : t(data, lang, 'restartBtn');
  document.getElementById('set-restart-btn').classList.toggle('hidden', state.phase === 'title');

  const curVer = data?.meta?.gameVersion || '1.0.0';
  const openUpdatesBtn = document.getElementById('btn-open-updates');
  if (openUpdatesBtn) {
    openUpdatesBtn.textContent = t(data, lang, 'whatsNewBtn', { ver: curVer });
  }
  const checkUpdateBtn = document.getElementById('btn-check-update');
  if (checkUpdateBtn) {
    checkUpdateBtn.textContent = t(data, lang, 'updateCheckBtn');
  }

  const setDonateBtn = document.getElementById('btn-settings-donate');
  if (setDonateBtn) {
    setDonateBtn.classList.toggle('hidden', !data?.config?.donateQr);
    document.getElementById('settings-donate-label').textContent = t(data, lang, 'donateBtn');
  }
}

function renderDonateModal(ctx) {
  const { data, lang, view } = ctx;
  const modal = document.getElementById('modal-donate');
  if (!modal) return;
  const qrSrc = data?.config?.donateQr || '';
  const open = Boolean(view.donateOpen && qrSrc);
  modal.classList.toggle('hidden', !open);
  const qrImg = document.getElementById('donate-qr-img');
  if (!open) {
    if (qrImg && qrImg.getAttribute('src')) qrImg.setAttribute('src', '');
    return;
  }

  document.getElementById('donate-title').textContent = t(data, lang, 'donateTitle');
  document.getElementById('donate-sub').textContent = t(data, lang, 'donateSub');
  document.getElementById('donate-hint').textContent = t(data, lang, 'donateHint');
  document.getElementById('btn-donate-close').textContent = t(data, lang, 'closeBtn');
  document.getElementById('btn-donate-done').textContent = t(data, lang, 'closeBtn');
  if (qrImg) {
    if (qrImg.getAttribute('src') !== qrSrc) qrImg.setAttribute('src', qrSrc);
    qrImg.setAttribute('alt', t(data, lang, 'donateQrAlt'));
  }
}

function renderRiderModal(ctx) {
  const { state, data, lang, view } = ctx;
  const modal = document.getElementById('modal-rider');
  modal.classList.toggle('hidden', !view.riderOpen);
  if (!view.riderOpen) return;


  document.getElementById('rider-title').textContent = t(data, lang, 'riderTitle');
  document.getElementById('rider-sub').textContent = t(data, lang, 'riderSub');
  document.getElementById('btn-rider-close').textContent = t(data, lang, 'closeBtn');
  document.getElementById('rider-chat-hello').textContent = t(data, lang, 'riderChatHello', { fee: getRiderFee(state, data) });

  const deliveryFee = getRiderFee(state, data);
  const eligible = (data.ingredients || []).filter((i) => !i.isWeird);

  const curOrder = getCurrentOrder(state);
  const curRecipe = curOrder ? (data.recipes || []).find((r) => r.id === curOrder.recipeId) : null;
  const orderIngs = new Set(curRecipe?.ingredients || []);

  const catOrder = ['veg', 'pantry', 'meat'];
  const chunks = [];
  for (const cat of catOrder) {
    const groupItems = eligible.filter((i) => i.category === cat);
    if (groupItems.length === 0) continue;
    const catTitle = data.categories?.[cat]?.[lang] || cat;
    chunks.push(`<div class="rider-cat-title">${escapeHtml(catTitle)}</div>`);
    for (const ing of groupItems) {
      const cost = (ing.baseCost || 15) + deliveryFee;
      const cantAfford = state.money < cost;
      const disabled = cantAfford || state.riderCallsLeft <= 0;
      const name = ing.name?.[lang] || ing.id;
      const isMatch = orderIngs.has(ing.id);
      const matchBadge = isMatch ? `<span class="rider-match-tag">${escapeHtml(t(data, lang, 'riderOrderMatch'))}</span>` : '';

      chunks.push(`
        <button type="button" class="rider-card ${disabled ? 'locked' : ''} ${isMatch ? 'match' : ''}" data-action="order-rider" data-id="${escapeHtml(ing.id)}" ${disabled ? 'disabled' : ''}>
          ${matchBadge}
          <svg class="ing-svg" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${escapeHtml(ing.id)}"/></svg>
          <div class="ing-name">${escapeHtml(name)}</div>
          <div class="rider-cost">฿${cost}</div>
        </button>`);
    }
  }

  document.getElementById('rider-grid').innerHTML = chunks.join('');
}

function renderUpdateNotice(ctx) {
  const { data, lang, view } = ctx;
  const banner = document.getElementById('update-banner');
  if (banner) {
    const showBanner = Boolean(view.updateAvailableVer && !view.updateBannerDismissed);
    banner.classList.toggle('hidden', !showBanner);
    if (showBanner) {
      document.getElementById('update-banner-text').textContent = t(data, lang, 'updateBannerText', {
        ver: view.updateAvailableVer
      });
      document.getElementById('btn-update-refresh').textContent = t(data, lang, 'updateRefreshBtn');
      document.getElementById('btn-update-dismiss').setAttribute('aria-label', t(data, lang, 'updateDismissAria'));
    }
  }

  const modal = document.getElementById('modal-updates');
  if (!modal) return;
  const open = Boolean(view.updatesOpen);
  modal.classList.toggle('hidden', !open);
  if (!open) return;

  const curVer = data?.meta?.gameVersion || '1.0.0';
  document.getElementById('updates-title').textContent = t(data, lang, 'whatsNewTitle');
  document.getElementById('updates-sub').textContent = t(data, lang, 'whatsNewSub', { ver: curVer });
  document.getElementById('btn-updates-close').textContent = t(data, lang, 'closeBtn');
  document.getElementById('updates-safe-note').textContent = t(data, lang, 'whatsNewNote');
  document.getElementById('btn-updates-done').textContent = t(data, lang, 'whatsNewDoneBtn');

  const entries = Array.isArray(data?.updates) ? data.updates : [];
  document.getElementById('updates-list').innerHTML = entries.map((entry, idx) => {
    const verLabel = t(data, lang, 'versionTag', { ver: entry.version || curVer });
    const title = entry.title?.[lang] || '';
    const bullets = Array.isArray(entry.items?.[lang]) ? entry.items[lang] : [];
    const itemsHtml = bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join('');
    return `
      <div class="update-entry ${idx === 0 ? 'latest' : ''}">
        <div class="update-entry-head">
          <span class="update-ver-pill">${escapeHtml(verLabel)}</span>
          <span class="update-entry-title">${escapeHtml(title)}</span>
        </div>
        <ul class="update-entry-bullets">${itemsHtml}</ul>
      </div>`;
  }).join('');
}

export function renderApp(ctx) {
  const { state, lang, view } = ctx;
  document.documentElement.lang = lang;

  renderHud(ctx);

  const inIntro = Boolean(view?.introStep > 0);
  const screens = ['title', 'intro', 'fridge', 'stove', 'receipt', 'night', 'ending'];
  for (const s of screens) {
    const el = document.getElementById(`scr-${s}`);
    if (!el) continue;
    const isAct = inIntro ? s === 'intro' : state.phase === s;
    el.classList.toggle('active', isAct);
  }

  if (inIntro || state.phase !== 'stove') {
    const veil = document.getElementById('spotlight-veil');
    if (veil) veil.classList.add('hidden');
  }

  if (inIntro) {
    renderIntroScreen(ctx);
  } else {
    switch (state.phase) {
      case 'title':
        renderTitle(ctx);
        break;
      case 'fridge':
        renderFridgeScreen(ctx);
        break;
      case 'stove':
        renderStoveScreen(ctx);
        break;
      case 'receipt':
        renderReceiptScreen(ctx);
        break;
      case 'night':
        renderNightScreen(ctx);
        break;
      case 'ending':
        renderEndingScreen(ctx);
        break;
    }
  }

  renderBookModal(ctx);
  renderRiderModal(ctx);
  renderSettingsModal(ctx);
  renderDonateModal(ctx);
  renderUpdateNotice(ctx);
}

export function wrapCanvasLines(g, text, maxWidth, lang = 'th') {
  const raw = String(text || '');
  if (!raw) return [];

  let units;
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter(lang === 'en' ? 'en' : 'th', { granularity: 'word' });
    units = [...seg.segment(raw)].map((s) => s.segment);
  } else {
    units = raw.split(/(\s+)/);
  }

  const lines = [];
  let line = '';
  for (const unit of units) {
    const candidate = line + unit;
    if (g.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else if (line.trim()) {
      lines.push(line.trim());
      line = unit.trimStart();
    } else {
      // Single long word/token: split by character
      for (const ch of Array.from(unit)) {
        if (g.measureText(line + ch).width <= maxWidth) {
          line += ch;
        } else {
          if (line) lines.push(line);
          line = ch;
        }
      }
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function loadSvgAsImage(svgMarkup, extraDefsMarkup = '') {
  return new Promise((resolve) => {
    if (!svgMarkup || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    let markup = svgMarkup.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
    if (extraDefsMarkup && markup.includes('<use ')) {
      const defsMatch = extraDefsMarkup.match(/<defs>[\s\S]*?<\/defs>/);
      if (defsMatch) {
        markup = markup.replace(/(<svg[^>]*>)/, `$1${defsMatch[0]}`);
      }
    }
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 750);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  });
}

// Export a clean 9:16 PNG share card from the current receipt (with Dish SVG + Customer Face + Thai wrap)
export async function exportReceiptCard(ctx) {
  const { state, data, lang, art } = ctx;
  const rec = state.lastReceipt;
  if (!rec) return;

  try {
    const w = 540;
    const h = 960;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('no-canvas');

    const artWok = (rec.wokSnapshot || []).map((it) => ({ id: it.id, state: it.stage, freshness: it.stage }));
    const dishSvg = art?.renderServeDish?.(rec.method, artWok, rec.aura, {
      seasonings: rec.seasoningsSnapshot || {}
    }) || '';
    const faceSvg = art?.renderCustomerPuppet?.(rec.customerId, rec.mood) || '';
    const defsSvg = art?.getSvgSpriteDefs?.() || '';
    const [dishImg, faceImg] = await Promise.all([
      loadSvgAsImage(dishSvg, defsSvg),
      loadSvgAsImage(faceSvg)
    ]);

    const ingMap = getIngMap(data);
    const seaMap = Object.create(null);
    for (const s of data.seasonings || []) seaMap[s.id] = s;
    const methodLabel = data.methods?.[rec.method]?.stoveLabel?.[lang] || rec.method;
    const ingSummary = (rec.wokSnapshot || []).map((it) => ingMap[it.id]?.name?.[lang] || it.id).join(' · ')
      || t(data, lang, 'receiptEmptyWok');
    const sauceSummary = Object.entries(rec.seasoningsSnapshot || {})
      .filter(([, cnt]) => Number(cnt) > 0)
      .map(([sid]) => seaMap[sid]?.name?.[lang] || sid)
      .join(' · ');

    // Wood background
    g.fillStyle = '#2E2017';
    g.fillRect(0, 0, w, h);

    // Cream paper receipt body
    g.fillStyle = '#F6EFE0';
    g.fillRect(36, 44, w - 72, h - 104);
    g.strokeStyle = '#C6B28B';
    g.lineWidth = 4;
    g.strokeRect(48, 56, w - 96, h - 128);

    // Header
    g.fillStyle = '#87211A';
    g.font = 'bold 26px "Noto Sans Thai", Tahoma, sans-serif';
    g.textAlign = 'center';
    g.fillText(t(data, lang, 'gameTitle'), w / 2, 108);

    g.fillStyle = '#5E4D3E';
    g.font = '16px "Noto Sans Thai", Tahoma, sans-serif';
    g.fillText(`${t(data, lang, 'receiptTitle', { day: rec.day })} · ${methodLabel}`, w / 2, 138);

    // Stage Card Box (Dish SVG + Customer Face + Star Stamp)
    g.fillStyle = '#E6D6B4';
    g.fillRect(72, 162, w - 144, 210);
    g.strokeStyle = '#C6B28B';
    g.lineWidth = 2;
    g.strokeRect(72, 162, w - 144, 210);

    if (dishImg) g.drawImage(dishImg, 86, 206, 218, 140);
    if (faceImg) g.drawImage(faceImg, 312, 178, 148, 182);

    // Stars stamp
    g.fillStyle = rec.stars >= 4 ? '#357A4F' : '#B8332A';
    g.font = 'bold 27px "Noto Sans Thai", Tahoma, sans-serif';
    g.fillText('★'.repeat(rec.stars) + '☆'.repeat(5 - rec.stars), 196, 198);

    // Dish name + Earnings
    g.fillStyle = '#231A14';
    g.font = 'bold 26px "Noto Sans Thai", Tahoma, sans-serif';
    g.fillText(rec.dishName?.[lang] || '', w / 2, 418, w - 120);

    g.fillStyle = rec.pay > 0 ? '#357A4F' : '#6F3C7C';
    g.font = 'bold 22px "Noto Sans Thai", Tahoma, sans-serif';
    g.fillText(`+฿${rec.pay}`, w / 2, 452);

    // Ingredient & seasoning ledger line
    g.fillStyle = '#5E4D3E';
    g.font = '15px "Noto Sans Thai", Tahoma, sans-serif';
    const ledgerText = sauceSummary ? `${ingSummary}  |  ${sauceSummary}` : ingSummary;
    const ledgerLines = wrapCanvasLines(g, ledgerText, w - 140, lang);
    let ly = 488;
    for (const ll of ledgerLines.slice(0, 2)) {
      g.fillText(ll, w / 2, ly);
      ly += 22;
    }

    // Wrapped review quote (Thai-safe word/grapheme wrap)
    g.fillStyle = '#231A14';
    g.font = '20px "Noto Sans Thai", Tahoma, sans-serif';
    const reviewLines = wrapCanvasLines(g, `"${rec.review?.[lang] || ''}"`, w - 136, lang);
    let y = 556;
    for (const ln of reviewLines.slice(0, 5)) {
      g.fillText(ln, w / 2, y);
      y += 32;
    }

    // Hia Tom comment (wrapped) + Hashtag
    g.fillStyle = '#5E4D3E';
    g.font = '18px "Noto Sans Thai", Tahoma, sans-serif';
    const hiaPrefix = t(data, lang, 'hiaPrefix');
    const hiaLines = wrapCanvasLines(g, `${hiaPrefix}: "${rec.hiaComment?.[lang] || ''}"`, w - 130, lang);
    let hy = 758;
    for (const hln of hiaLines.slice(0, 2)) {
      g.fillText(hln, w / 2, hy);
      hy += 26;
    }

    g.fillStyle = '#87211A';
    g.font = 'bold 22px "Noto Sans Thai", Tahoma, sans-serif';
    g.fillText(data.meta?.hashtags?.[lang] || '#ไอเฮียต้อม #WhatTheWok', w / 2, 842);

    const link = document.createElement('a');
    link.download = `what-the-wok-day${rec.day}-q${rec.queueNum}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast(t(data, lang, 'receiptSavedToast'));
  } catch {
    showToast(t(data, lang, 'receiptSavedToast'));
  }
}
