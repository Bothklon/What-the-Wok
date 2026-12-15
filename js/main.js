// Main controller, event routing, and localStorage persistence
// for "ครัววุ่นวายของไอเฮียต้อม (What the Wok, Hia Tom!)"

import {
  SAVE_VERSION,
  createInitialState,
  sanitizeLoadedState,
  startDay,
  trashFridgeItem,
  toggleFreezeItem,
  getFreezerCapacity,
  orderRiderItem,
  toggleWokItem,
  toggleSeasoning,
  setMethod,
  autoFillFromBook,
  getCurrentOrder,
  serveCurrentDish,
  nextCustomer,
  buyUpgrade,
  advanceToNextDay,
  enterEndlessMode
} from './engine.js';
import {
  createFallbackArt,
  initArtSprites,
  renderApp,
  showToast,
  clearToast,
  exportReceiptCard,
  t
} from './ui.js';

const SAVE_KEY = 'wtw_hia_tom_save_v1';
const META_KEY = 'wtw_hia_tom_meta_v1';

// GoatCounter web analytics: daily visits, referrers, devices, and versioned run events,
// loaded only on the public GitHub Pages site so local QA and offline builds stay silent.
const GC_ENDPOINT = 'https://bothklon.goatcounter.com/count';
const GC_SRC = 'https://gc.zgo.at/count.js';
const gcQueue = [];
let gcReady = false;
let gcFailed = false;

function isPublicSite() {
  try {
    return /\.github\.io$/.test(window.location.hostname);
  } catch {
    return false;
  }
}

function initGoatCounter() {
  try {
    if (!isPublicSite() || document.querySelector('script[data-goatcounter]')) return;
    const s = document.createElement('script');
    s.async = true;
    s.dataset.goatcounter = GC_ENDPOINT;
    s.src = GC_SRC;
    s.onload = () => {
      gcReady = true;
      while (gcQueue.length) {
        const ev = gcQueue.shift();
        try {
          if (window.goatcounter && typeof window.goatcounter.count === 'function') {
            window.goatcounter.count(ev);
          }
        } catch {
          // ignore analytics errors
        }
      }
    };
    s.onerror = () => {
      gcFailed = true;
      gcQueue.length = 0;
    };
    (document.head || document.documentElement).appendChild(s);
  } catch {
    // ignore analytics errors
  }
}

function getVersionTag() {
  return 'v' + String(app.data?.meta?.gameVersion || '1.0.0').replace(/[^a-zA-Z0-9.-]/g, '');
}

function countEvent(path, title) {
  try {
    if (!isPublicSite() || gcFailed || !path) return;
    const ev = { path: String(path), title: String(title || path), event: true };
    if (gcReady && window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count(ev);
    } else if (gcQueue.length < 20) {
      gcQueue.push(ev);
    }
  } catch {
    // ignore analytics errors
  }
}

function createFallbackAudio() {
  let muted = false;
  return {
    unlockAudio() {},
    playSfx() {},
    setMuted(val) { muted = Boolean(val); },
    isMuted() { return muted; }
  };
}

function safeStorageGet(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function safeStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

async function loadOptionalModule(path, fallbackFactory) {
  try {
    const mod = await import(path);
    return mod || fallbackFactory();
  } catch {
    return fallbackFactory();
  }
}

const app = {
  data: null,
  state: null,
  art: null,
  audio: null,
  lang: 'th',
  muted: false,
  hasSave: false,
  meta: {
    lang: 'th',
    muted: false,
    bestMoney: 0,
    bestRating: 0,
    runsCompleted: 0,
    earnedEndings: [],
    discoveredRecipes: [],
    metCustomers: [],
    lastSeenVersion: '',
    saveVersion: SAVE_VERSION
  },
  savedPreview: null,
  view: {
    introStep: 0,
    fridgeDoorOpen: false,
    selectedFridgeIdx: -1,
    drawerOpen: false,
    isCooking: false,
    cookingTimer: null,
    emptyServeArmed: false,
    emptyServeTimer: null,
    confirmResetArmed: false,
    confirmResetTimer: null,
    nightHiaMsg: '',
    titleMood: 'normal',
    titleQuipText: '',
    titleQuipTimer: null,
    lastTitlePokeIdx: -1,
    titlePokeStep: 0,
    cookPeekText: '',
    cookPeekTimer: null,
    lastCookPeekIdx: -1,
    lastCookPeekAt: 0,
    cookActionCount: 0,
    pendingCookPeekForce: false,
    activeTrack: 'fridge',
    bookOpen: false,
    bookTab: 'recipes',
    settingsOpen: false,
    riderOpen: false,
    donateOpen: false,
    updatesOpen: false,
    updateAvailableVer: '',
    updateBannerDismissed: false,
    lastUpdateCheckAt: 0
  }
};

function persistSave() {
  if (!app.state || app.state.phase === 'title') return;
  safeStorageSet(SAVE_KEY, app.state);
  app.hasSave = true;
  app.savedPreview = app.state;

  if (app.state.money > (app.meta.bestMoney || 0)) {
    app.meta.bestMoney = app.state.money;
  }
  if (app.state.rating > (app.meta.bestRating || 0)) {
    app.meta.bestRating = app.state.rating;
  }
  const disc = new Set(app.meta.discoveredRecipes || []);
  for (const [rid, rec] of Object.entries(app.state.recipeBook || {})) {
    if (rec?.discovered) disc.add(rid);
  }
  app.meta.discoveredRecipes = Array.from(disc);
  const met = new Set(app.meta.metCustomers || []);
  for (const [cid, ep] of Object.entries(app.state.customerEpisodes || {})) {
    if ((ep?.visits || 0) > 0) met.add(cid);
  }
  app.meta.metCustomers = Array.from(met);
  if (app.state.endingId) {
    const seals = new Set(app.meta.earnedEndings || []);
    seals.add(app.state.endingId);
    app.meta.earnedEndings = Array.from(seals);
  }
  persistMeta();
}

function encodeSaveTransfer() {
  const payload = {
    v: SAVE_VERSION,
    save: app.state && app.state.phase !== 'title' ? app.state : app.savedPreview,
    meta: app.meta
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return 'WTW1:' + btoa(bin);
}

function decodeSaveTransfer(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return null;
  let jsonStr = txt;
  if (txt.startsWith('WTW1:')) {
    const bin = atob(txt.slice(5).trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    jsonStr = new TextDecoder().decode(bytes);
  }
  const parsed = JSON.parse(jsonStr);
  if (!parsed || typeof parsed !== 'object') return null;
  const rawSave = parsed.save && typeof parsed.save === 'object' ? parsed.save : parsed;
  const cleanSave = sanitizeLoadedState(rawSave, app.data);
  if (!cleanSave || cleanSave.phase === 'title') return null;
  return { save: cleanSave, meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : null };
}

function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

function fetchRemoteGameMeta() {
  if (typeof window === 'undefined' || location.protocol === 'file:' || typeof window.__GAME_DATA__ !== 'undefined') {
    return Promise.resolve(null);
  }
  const url = `./data/game_data.json?t=${Date.now()}`;
  return fetch(url, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d?.meta || null)
    .catch(() => null);
}

async function checkForRemoteUpdate({ manual = false } = {}) {
  const now = Date.now();
  if (!manual && now - (app.view.lastUpdateCheckAt || 0) < 180000) return;
  app.view.lastUpdateCheckAt = now;

  const currentVer = app.data?.meta?.gameVersion || '1.0.0';
  const remoteMeta = await fetchRemoteGameMeta();
  if (!remoteMeta || !remoteMeta.gameVersion) {
    if (manual) {
      showToast(t(app.data, app.lang, 'updateOfflineToast'));
    }
    return;
  }

  if (compareVersions(remoteMeta.gameVersion, currentVer) > 0) {
    app.view.updateAvailableVer = remoteMeta.gameVersion;
    app.view.updateBannerDismissed = false;
    rerender();
    if (manual) {
      sfx('coin');
      showToast(t(app.data, app.lang, 'updateFoundToast', { ver: remoteMeta.gameVersion }), 3200);
    }
  } else if (manual) {
    sfx('click');
    showToast(t(app.data, app.lang, 'updateUpToDateToast', { ver: currentVer }));
  }
}

function applyGameUpdateReload() {
  persistSave();
  persistMeta();
  try {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('v', app.view.updateAvailableVer || String(Date.now()));
    window.location.replace(nextUrl.toString());
  } catch {
    window.location.reload();
  }
}

function markUpdatesSeen() {
  const curVer = app.data?.meta?.gameVersion || '1.0.0';
  if (app.meta.lastSeenVersion !== curVer) {
    app.meta.lastSeenVersion = curVer;
    persistMeta();
  }
}

function persistMeta() {
  app.meta.lang = app.lang;
  app.meta.muted = app.muted;
  app.meta.saveVersion = SAVE_VERSION;
  safeStorageSet(META_KEY, app.meta);
}

function rerender() {
  renderApp(app);
}

function sfx(name) {
  try {
    app.audio?.playSfx?.(name);
  } catch {
    // Audio errors must never break gameplay
  }
}

function toggleMute() {
  app.muted = !app.muted;
  try {
    app.audio?.setMuted?.(app.muted);
  } catch {
    // ignore
  }
  persistMeta();
  if (!app.muted) sfx('click');
  rerender();
}

function pickNonRepeatingQuip(list, lastIdx) {
  if (!Array.isArray(list) || list.length === 0) return null;
  let idx = Math.floor(Math.random() * list.length);
  if (list.length > 1 && idx === lastIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
  }
  return { idx, text: list[idx] };
}

function clearTitleQuip() {
  clearTimeout(app.view.titleQuipTimer);
  app.view.titleQuipTimer = null;
  app.view.titleQuipText = '';
  app.view.titleMood = 'normal';
}

function clearCookPeek() {
  clearTimeout(app.view.cookPeekTimer);
  app.view.cookPeekTimer = null;
  app.view.cookPeekText = '';
  app.view.pendingCookPeekForce = false;
}

function pokeTitleHia() {
  const list = app.data?.hiaQuips?.titlePoke?.[app.lang];
  const picked = pickNonRepeatingQuip(list, app.view.lastTitlePokeIdx);
  if (!picked) return;

  const moods = ['happy', 'angry'];
  const nextMood = moods[app.view.titlePokeStep % moods.length];
  app.view.titlePokeStep += 1;
  app.view.lastTitlePokeIdx = picked.idx;
  app.view.titleMood = nextMood;
  app.view.titleQuipText = picked.text;

  sfx(nextMood === 'angry' ? 'serve_bad' : 'click');
  rerender();

  const btn = document.getElementById('title-puppet');
  if (btn) {
    btn.classList.remove('poked');
    void btn.offsetWidth;
    btn.classList.add('poked');
  }

  clearTimeout(app.view.titleQuipTimer);
  app.view.titleQuipTimer = setTimeout(() => {
    clearTitleQuip();
    rerender();
  }, 3200);
}

function maybeTriggerCookPeek({ force = false } = {}) {
  if (!app.state || app.state.phase !== 'stove') return;
  if (app.state.spotlightStep > 0 || app.view.drawerOpen || app.view.isCooking) return;

  app.view.cookActionCount += 1;
  const now = Date.now();
  if (now - app.view.lastCookPeekAt < 9000) return;
  if (!force && app.view.cookActionCount % 3 !== 1) return;

  const list = app.data?.hiaQuips?.cookPeek?.[app.lang];
  const picked = pickNonRepeatingQuip(list, app.view.lastCookPeekIdx);
  if (!picked) return;

  app.view.lastCookPeekIdx = picked.idx;
  app.view.lastCookPeekAt = now;
  app.view.cookPeekText = picked.text;

  clearTimeout(app.view.cookPeekTimer);
  app.view.cookPeekTimer = setTimeout(() => {
    clearCookPeek();
    rerender();
  }, 2800);
}

function toggleLang() {
  sfx('click');
  app.lang = app.lang === 'en' ? 'th' : 'en';
  clearTitleQuip();
  clearCookPeek();
  persistMeta();
  rerender();
}

function resetEphemeralViewFlags() {
  clearTimeout(app.view.cookingTimer);
  app.view.cookingTimer = null;
  app.view.isCooking = false;
  clearTimeout(app.view.emptyServeTimer);
  app.view.emptyServeTimer = null;
  app.view.emptyServeArmed = false;
  clearTimeout(app.view.confirmResetTimer);
  app.view.confirmResetTimer = null;
  app.view.confirmResetArmed = false;
  app.view.nightHiaMsg = '';
  clearTitleQuip();
  clearCookPeek();
}

function finalizeServe() {
  clearToast();
  clearCookPeek();
  clearTimeout(app.view.cookingTimer);
  app.view.cookingTimer = null;
  app.view.isCooking = false;
  app.view.emptyServeArmed = false;
  const receipt = serveCurrentDish(app.state, app.data);
  if (!receipt) {
    rerender();
    return;
  }
  sfx(receipt.stars >= 4 ? 'serve_good' : 'serve_bad');
  if (receipt.pay > 0) setTimeout(() => sfx('coin'), 180);
  persistSave();
  rerender();
}

function finishIntro() {
  clearToast();
  app.view.introStep = 0;
  sfx('fridge_open');
  rerender();
  if (app.state?.crushedOnMorning) {
    showToast(t(app.data, app.lang, 'crushedToast'));
  }
}

function startNewRun() {
  sfx('click');
  clearToast();
  resetEphemeralViewFlags();
  app.state = createInitialState(app.data);
  startDay(app.state, app.data);
  app.view.introStep = 1;
  app.view.fridgeDoorOpen = false;
  app.view.selectedFridgeIdx = app.state.fridge.findIndex((it) => it.stage === 'spoil');
  app.view.drawerOpen = false;
  app.view.bookOpen = false;
  app.view.settingsOpen = false;
  app.view.riderOpen = false;
  app.view.donateOpen = false;
  persistSave();
  const ver = getVersionTag();
  countEvent(`wtw/start/${ver}`, `WTW Start ${ver}`);
  rerender();
}

function continueSavedRun() {
  const loaded = sanitizeLoadedState(safeStorageGet(SAVE_KEY), app.data);
  if (!loaded || loaded.phase === 'title') {
    startNewRun();
    return;
  }
  sfx('click');
  clearToast();
  resetEphemeralViewFlags();
  app.state = loaded;
  app.view.introStep = 0;
  app.view.fridgeDoorOpen = true;
  app.view.selectedFridgeIdx = app.state.fridge.findIndex((it) => it.stage === 'spoil');
  app.view.drawerOpen = false;
  app.view.bookOpen = false;
  app.view.settingsOpen = false;
  app.view.riderOpen = false;
  app.view.donateOpen = false;
  rerender();
}

function bindEvents() {
  // Unlock Web Audio on first gesture
  const unlockOnce = () => {
    try {
      app.audio?.unlockAudio?.();
    } catch {
      // ignore
    }
    window.removeEventListener('pointerdown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });

  const openOverlayModal = (modalKey) => {
    clearToast();
    clearTitleQuip();
    clearCookPeek();
    sfx('click');
    app.view[modalKey] = true;
    if (modalKey === 'settingsOpen') {
      const codeBox = document.getElementById('set-save-code');
      if (codeBox) codeBox.value = (app.hasSave || app.state?.phase !== 'title') ? encodeSaveTransfer() : '';
    }
    rerender();
  };

  // Title controls
  document.getElementById('title-puppet')?.addEventListener('click', pokeTitleHia);
  document.getElementById('btn-start-new')?.addEventListener('click', startNewRun);
  document.getElementById('btn-continue')?.addEventListener('click', continueSavedRun);
  document.getElementById('title-sound-btn')?.addEventListener('click', toggleMute);
  document.getElementById('title-lang-btn')?.addEventListener('click', toggleLang);
  document.getElementById('title-book-btn')?.addEventListener('click', () => openOverlayModal('bookOpen'));
  document.getElementById('title-settings-btn')?.addEventListener('click', () => openOverlayModal('settingsOpen'));

  const openDonateModal = () => {
    if (!app.data?.config?.donateQr) return;
    openOverlayModal('donateOpen');
    const ver = getVersionTag();
    countEvent(`wtw/coffee/${ver}`, `WTW Coffee ${ver}`);
  };
  const closeDonateModal = () => {
    sfx('click');
    app.view.donateOpen = false;
    rerender();
  };
  document.getElementById('btn-title-donate')?.addEventListener('click', openDonateModal);
  document.getElementById('btn-settings-donate')?.addEventListener('click', openDonateModal);
  document.getElementById('btn-ending-donate')?.addEventListener('click', openDonateModal);
  document.getElementById('btn-donate-close')?.addEventListener('click', closeDonateModal);
  document.getElementById('btn-donate-done')?.addEventListener('click', closeDonateModal);
  document.getElementById('modal-donate')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeDonateModal();
  });

  // 4-Panel Comic Intro controls
  document.getElementById('btn-skip-intro')?.addEventListener('click', finishIntro);
  document.getElementById('btn-intro-next')?.addEventListener('click', () => {
    if (app.view.introStep < 4) {
      sfx('click');
      app.view.introStep += 1;
      rerender();
    } else {
      finishIntro();
    }
  });

  // HUD controls
  document.getElementById('btn-book')?.addEventListener('click', () => openOverlayModal('bookOpen'));
  document.getElementById('btn-sound')?.addEventListener('click', toggleMute);
  document.getElementById('btn-lang')?.addEventListener('click', toggleLang);
  document.getElementById('btn-settings')?.addEventListener('click', () => openOverlayModal('settingsOpen'));

  // Skip Day 1 Tutorial button
  document.getElementById('btn-skip-tut')?.addEventListener('click', () => {
    sfx('click');
    if (app.state) {
      app.state.spotlightStep = 0;
      persistSave();
      rerender();
    }
  });

  // Morning fridge controls
  document.getElementById('btn-fridge-door')?.addEventListener('click', () => {
    if (app.view.fridgeDoorOpen) return;
    sfx('fridge_open');
    app.view.fridgeDoorOpen = true;
    rerender();
  });

  document.getElementById('btn-fridge-trash')?.addEventListener('click', () => {
    const idx = app.view.selectedFridgeIdx;
    const res = trashFridgeItem(app.state, app.data, idx);
    if (!res.ok) return;
    sfx('trash');
    app.view.selectedFridgeIdx = app.state.fridge.findIndex((it) => it.stage === 'spoil');
    persistSave();
    rerender();
    if (res.waived) {
      showToast(t(app.data, app.lang, 'trashWaivedToast'));
    } else if (res.usedFreeBag) {
      showToast(t(app.data, app.lang, 'trashFreeBtn', { left: app.state.freeTrashLeft }));
    } else {
      const hiaTrash = app.data.hiaComments?.trash?.[app.lang]?.[0] || '';
      showToast(hiaTrash.replace('{penalty}', String(res.cost)));
    }
  });

  document.getElementById('btn-fridge-freeze')?.addEventListener('click', () => {
    const res = toggleFreezeItem(app.state, app.data, app.view.selectedFridgeIdx);
    if (!res.ok) {
      if (res.reason === 'freezer_full') {
        showToast(t(app.data, app.lang, 'freezerFullToast', { max: getFreezerCapacity(app.state, app.data) }));
      } else if (res.reason === 'already_spoiled') {
        showToast(t(app.data, app.lang, 'freezerSpoilToast'));
      }
      return;
    }
    sfx('click');
    persistSave();
    rerender();
  });

  document.getElementById('btn-open-stove')?.addEventListener('click', () => {
    clearToast();
    sfx('fridge_close');
    app.state.phase = 'stove';
    app.view.fridgeDoorOpen = false;
    app.view.drawerOpen = false;
    persistSave();
    rerender();
  });

  // Stove method buttons
  for (const method of ['stirfry', 'boil', 'fry']) {
    document.getElementById(`m-${method}`)?.addEventListener('click', () => {
      const res = setMethod(app.state, method);
      if (!res.ok) {
        if (res.reason === 'locked') {
          showToast(t(app.data, app.lang, 'methodLockedToast'));
        }
        return;
      }
      sfx(method);
      persistSave();
      maybeTriggerCookPeek();
      rerender();
    });
  }

  // One-tap fill from a recipe the player already cooked (recipe book)
  document.getElementById('btn-autofill')?.addEventListener('click', () => {
    const order = getCurrentOrder(app.state);
    if (!order || app.view.isCooking) return;
    const known = new Set(app.meta?.discoveredRecipes || []);
    const res = autoFillFromBook(app.state, app.data, order.recipeId, known);
    if (!res.ok) {
      if (res.reason === 'locked') showToast(t(app.data, app.lang, 'methodLockedToast'));
      return;
    }
    sfx('drop_item');
    persistSave();
    rerender();
    if (res.missing.length > 0) {
      const ingMap = new Map((app.data.ingredients || []).map((i) => [i.id, i]));
      const names = res.missing.map((id) => ingMap.get(id)?.name?.[app.lang] || id).join(', ');
      showToast(t(app.data, app.lang, 'autoFillMissingToast', { list: names }), 3200);
    } else {
      showToast(t(app.data, app.lang, 'autoFillDoneToast'));
    }
  });

  // Fridge drawer open/close
  document.getElementById('btn-fridge-drawer')?.addEventListener('click', () => {
    clearToast();
    clearCookPeek();
    sfx('fridge_open');
    app.view.drawerOpen = true;
    rerender();
  });

  document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
    clearToast();
    sfx('fridge_close');
    app.view.drawerOpen = false;
    const forcePeek = app.view.pendingCookPeekForce;
    app.view.pendingCookPeekForce = false;
    maybeTriggerCookPeek({ force: forcePeek });
    rerender();
  });

  // Serve dish (with 0.45s cooking sizzle animation, tap again to skip, and empty-wok 2-tap guard)
  document.getElementById('btn-serve')?.addEventListener('click', () => {
    if (app.view.isCooking) {
      finalizeServe();
      return;
    }
    app.view.drawerOpen = false;
    if (app.state.wok.length === 0 && !app.view.emptyServeArmed) {
      app.view.emptyServeArmed = true;
      clearTimeout(app.view.emptyServeTimer);
      app.view.emptyServeTimer = setTimeout(() => {
        app.view.emptyServeArmed = false;
      }, 3000);
      sfx('click');
      showToast(t(app.data, app.lang, 'emptyServeWarn'));
      rerender();
      return;
    }

    app.view.isCooking = true;
    sfx(app.state.method);
    rerender();
    app.view.cookingTimer = setTimeout(finalizeServe, 450);
  });

  // Receipt actions
  document.getElementById('btn-save-receipt')?.addEventListener('click', () => {
    sfx('click');
    exportReceiptCard(app);
    const ver = getVersionTag();
    countEvent(`wtw/receipt-share/${ver}`, `WTW Receipt Share ${ver}`);
  });

  document.getElementById('btn-next-queue')?.addEventListener('click', () => {
    clearToast();
    const res = nextCustomer(app.state, app.data);
    if (res.phase === 'ending') {
      app.meta.runsCompleted = (app.meta.runsCompleted || 0) + 1;
      sfx('day_end');
      const ver = getVersionTag();
      const eid = app.state.endingId || 'unknown';
      countEvent(`wtw/finish/${ver}/${eid}`, `WTW Finish ${ver} - ${eid}`);
    } else if (res.phase === 'night') {
      sfx('day_end');
    } else {
      sfx('click');
    }
    persistSave();
    rerender();
  });

  // Night shop track tabs
  document.getElementById('track-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.track-tab');
    if (!btn) return;
    sfx('click');
    app.view.activeTrack = btn.dataset.track || 'fridge';
    rerender();
  });

  document.getElementById('btn-next-day')?.addEventListener('click', () => {
    clearToast();
    const res = advanceToNextDay(app.state, app.data);
    sfx(res.ended ? 'day_end' : 'fridge_open');
    app.view.fridgeDoorOpen = false;
    app.view.nightHiaMsg = '';
    app.view.selectedFridgeIdx = app.state.fridge.findIndex((it) => it.stage === 'spoil');
    app.view.drawerOpen = false;
    persistSave();
    rerender();
    if (!res.ended && app.state.crushedOnMorning) {
      showToast(t(app.data, app.lang, 'crushedToast'));
    } else if (!res.ended && res.binned > 0) {
      showToast(t(app.data, app.lang, 'hiaBinToast', { n: res.binned }));
    }
  });

  // Ending actions
  document.getElementById('btn-endless')?.addEventListener('click', () => {
    sfx('coin');
    enterEndlessMode(app.state);
    persistSave();
    const ver = getVersionTag();
    countEvent(`wtw/endless/${ver}`, `WTW Endless ${ver}`);
    rerender();
  });

  document.getElementById('btn-restart-ending')?.addEventListener('click', () => {
    safeStorageRemove(SAVE_KEY);
    startNewRun();
  });

  // Modals (Book, Settings & Rider) + backdrop tap to close + 2-step reset confirm
  document.getElementById('book-tabs')?.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.book-tab');
    if (!tabBtn) return;
    sfx('click');
    app.view.bookTab = tabBtn.dataset.bookTab === 'customers' ? 'customers' : 'recipes';
    rerender();
  });
  document.getElementById('btn-book-close')?.addEventListener('click', () => {
    sfx('click');
    app.view.bookOpen = false;
    app.view.confirmResetArmed = false;
    rerender();
  });
  document.getElementById('modal-book')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      sfx('click');
      app.view.bookOpen = false;
      app.view.confirmResetArmed = false;
      rerender();
    }
  });
  document.getElementById('book-sound-btn')?.addEventListener('click', toggleMute);
  document.getElementById('book-lang-btn')?.addEventListener('click', toggleLang);

  const handleTwoStepReset = () => {
    if (!app.view.confirmResetArmed) {
      app.view.confirmResetArmed = true;
      clearTimeout(app.view.confirmResetTimer);
      app.view.confirmResetTimer = setTimeout(() => {
        app.view.confirmResetArmed = false;
        if (app.view.bookOpen || app.view.settingsOpen) rerender();
      }, 3200);
      sfx('click');
      rerender();
      return;
    }
    safeStorageRemove(SAVE_KEY);
    startNewRun();
  };
  document.getElementById('book-restart-btn')?.addEventListener('click', handleTwoStepReset);
  document.getElementById('set-restart-btn')?.addEventListener('click', handleTwoStepReset);

  // Settings & Transfer Save modal
  document.getElementById('btn-settings-close')?.addEventListener('click', () => {
    sfx('click');
    app.view.settingsOpen = false;
    app.view.confirmResetArmed = false;
    rerender();
  });
  document.getElementById('modal-settings')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      sfx('click');
      app.view.settingsOpen = false;
      app.view.confirmResetArmed = false;
      rerender();
    }
  });
  document.getElementById('set-sound-btn')?.addEventListener('click', toggleMute);
  document.getElementById('set-lang-btn')?.addEventListener('click', toggleLang);
  document.getElementById('btn-replay-tut')?.addEventListener('click', () => {
    sfx('click');
    if (app.state && app.state.phase !== 'title') {
      app.state.spotlightStep = 1;
      app.view.settingsOpen = false;
      persistSave();
      rerender();
      showToast(t(app.data, app.lang, 'replayTutToast'));
    }
  });
  document.getElementById('btn-copy-save')?.addEventListener('click', () => {
    const code = encodeSaveTransfer();
    const box = document.getElementById('set-save-code');
    if (box) {
      box.value = code;
      box.select();
    }
    try {
      const p = navigator.clipboard?.writeText?.(code);
      if (p && typeof p.catch === 'function') p.catch(() => {});
      if (box && document.execCommand) document.execCommand('copy');
    } catch {
      // ignore clipboard errors
    }
    sfx('click');
    showToast(t(app.data, app.lang, 'saveCopiedToast'));
  });
  document.getElementById('btn-import-save')?.addEventListener('click', () => {
    const box = document.getElementById('set-save-code');
    let imported = null;
    try {
      imported = decodeSaveTransfer(box?.value || '');
    } catch {
      imported = null;
    }
    if (!imported) {
      sfx('serve_bad');
      showToast(t(app.data, app.lang, 'saveInvalidToast'));
      return;
    }
    app.state = imported.save;
    if (imported.meta) {
      app.meta = { ...app.meta, ...imported.meta, saveVersion: SAVE_VERSION };
    }
    app.view.settingsOpen = false;
    app.view.introStep = 0;
    app.view.fridgeDoorOpen = true;
    persistSave();
    sfx('coin');
    rerender();
    showToast(t(app.data, app.lang, 'saveImportedToast'));
  });

  document.getElementById('btn-rider')?.addEventListener('click', () => openOverlayModal('riderOpen'));
  document.getElementById('btn-rider-close')?.addEventListener('click', () => {
    sfx('click');
    app.view.riderOpen = false;
    rerender();
  });
  document.getElementById('modal-rider')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      sfx('click');
      app.view.riderOpen = false;
      rerender();
    }
  });

  // Update notice banner & What's New modal
  const closeUpdatesModal = () => {
    sfx('click');
    app.view.updatesOpen = false;
    markUpdatesSeen();
    rerender();
  };
  document.getElementById('btn-open-updates')?.addEventListener('click', () => {
    app.view.settingsOpen = false;
    openOverlayModal('updatesOpen');
  });
  document.getElementById('btn-check-update')?.addEventListener('click', () => {
    checkForRemoteUpdate({ manual: true });
  });
  document.getElementById('btn-updates-close')?.addEventListener('click', closeUpdatesModal);
  document.getElementById('btn-updates-done')?.addEventListener('click', closeUpdatesModal);
  document.getElementById('modal-updates')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeUpdatesModal();
  });
  document.getElementById('btn-update-refresh')?.addEventListener('click', () => {
    sfx('click');
    applyGameUpdateReload();
  });
  document.getElementById('btn-update-dismiss')?.addEventListener('click', () => {
    sfx('click');
    app.view.updateBannerDismissed = true;
    rerender();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForRemoteUpdate({ manual: false });
    }
  });
  window.addEventListener('focus', () => {
    checkForRemoteUpdate({ manual: false });
  });

  // Delegated dynamic actions inside app stage + outside-tap closes fridge drawer
  document.getElementById('app-stage')?.addEventListener('click', (e) => {
    if (app.view.drawerOpen && !e.target.closest('#fridge-drawer') && !e.target.closest('#btn-fridge-drawer')) {
      app.view.drawerOpen = false;
      sfx('fridge_close');
      const forcePeek = app.view.pendingCookPeekForce;
      app.view.pendingCookPeekForce = false;
      maybeTriggerCookPeek({ force: forcePeek });
      rerender();
      return;
    }
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'select-fridge') {
      sfx('click');
      const idx = Number(target.dataset.index);
      app.view.selectedFridgeIdx = app.view.selectedFridgeIdx === idx ? -1 : idx;
      rerender();
    } else if (action === 'toggle-wok') {
      const idx = Number(target.dataset.index);
      const res = toggleWokItem(app.state, idx);
      if (!res.ok) {
        if (res.reason === 'wok_full') {
          showToast(t(app.data, app.lang, 'wokFullToast', { max: app.data.config?.wokMaxSlots ?? 4 }));
        }
        return;
      }
      sfx('drop_item');
      if (res.action === 'added') {
        const addedItem = app.state.fridge[idx];
        const ing = app.data.ingredients?.find((it) => it.id === addedItem?.id);
        const isSpicyPick = addedItem?.stage !== 'fresh' || Boolean(ing?.isWeird);
        if (app.view.drawerOpen) {
          if (isSpicyPick) app.view.pendingCookPeekForce = true;
        } else {
          maybeTriggerCookPeek({ force: isSpicyPick });
        }
      }
      persistSave();
      rerender();
      // Wok full while the drawer is open: close the drawer for the player (one tap fewer)
      const wokMax = app.data.config?.wokMaxSlots ?? 4;
      if (res.action === 'added' && app.view.drawerOpen && app.state.wok.length >= wokMax) {
        setTimeout(() => {
          if (app.view.drawerOpen && app.state.wok.length >= wokMax) {
            document.getElementById('btn-drawer-close')?.click();
          }
        }, 350);
      }
    } else if (action === 'toggle-seasoning') {
      const id = target.dataset.id;
      const res = toggleSeasoning(app.state, id);
      if (!res.ok) {
        if (res.reason === 'locked') {
          showToast(t(app.data, app.lang, 'sauceLockedToast'));
        }
        return;
      }
      sfx('season');
      if (res.active) maybeTriggerCookPeek();
      persistSave();
      rerender();
    } else if (action === 'buy-upgrade') {
      const id = target.dataset.id;
      const res = buyUpgrade(app.state, app.data, id);
      if (!res.ok) return;
      sfx('coin');
      app.view.nightHiaMsg = t(app.data, app.lang, 'nightUpgradeBuyToast');
      persistSave();
      rerender();
    } else if (action === 'advance-intro') {
      if (app.view.introStep < 4) {
        sfx('click');
        app.view.introStep += 1;
        rerender();
      } else {
        finishIntro();
      }
    } else if (action === 'order-rider') {
      const id = target.dataset.id;
      const res = orderRiderItem(app.state, app.data, id);
      if (!res.ok) return;
      sfx('coin');
      app.view.riderOpen = false;
      persistSave();
      rerender();
      const riderLine = app.data.hiaComments?.riderUsed?.[app.lang]?.[0];
      if (riderLine) showToast(riderLine);
    }
  });
}

function loadGameData() {
  const url = `./data/game_data.json?t=${Date.now()}`;
  return fetch(url, { cache: 'no-store' }).then((r) => {
    if (!r.ok) throw new Error(`Failed to load game_data.json (${r.status})`);
    return r.json();
  });
}

async function boot() {
  const [dataRes, artMod, audioMod] = await Promise.all([
    loadGameData(),
    loadOptionalModule('./art.js', createFallbackArt),
    loadOptionalModule('./audio.js', createFallbackAudio)
  ]);

  app.data = dataRes;
  app.art = { ...createFallbackArt(), ...artMod };
  app.audio = { ...createFallbackAudio(), ...audioMod };

  // Clean cache-busting ?v= param from URL bar after an update reload
  try {
    const curUrl = new URL(window.location.href);
    if (curUrl.searchParams.has('v')) {
      curUrl.searchParams.delete('v');
      window.history.replaceState({}, '', curUrl.pathname + curUrl.search + curUrl.hash);
    }
  } catch {
    // ignore on file:// or restricted origins
  }

  // Restore saved meta preferences
  const savedMeta = safeStorageGet(META_KEY);
  const hadPriorMeta = Boolean(savedMeta && typeof savedMeta === 'object');
  if (hadPriorMeta) {
    app.meta = { ...app.meta, ...savedMeta };
    app.lang = savedMeta.lang === 'en' ? 'en' : 'th';
    app.muted = Boolean(savedMeta.muted);
    app.audio.setMuted(app.muted);
  }

  // Inject SVG sprite definitions once
  initArtSprites(app.art);

  // Check if a valid saved run exists
  const savedRun = sanitizeLoadedState(safeStorageGet(SAVE_KEY), app.data);
  app.hasSave = Boolean(savedRun && savedRun.phase !== 'title');
  app.savedPreview = app.hasSave ? savedRun : null;
  app.state = createInitialState(app.data);

  // Show What's New once to returning players after a version bump
  const curVer = app.data?.meta?.gameVersion || '1.0.0';
  const hasUpdatesList = Array.isArray(app.data?.updates) && app.data.updates.length > 0;
  if ((hadPriorMeta || app.hasSave) && hasUpdatesList && app.meta.lastSeenVersion !== curVer) {
    app.view.updatesOpen = true;
  } else if (!app.meta.lastSeenVersion) {
    app.meta.lastSeenVersion = curVer;
  }

  app.view.lastUpdateCheckAt = Date.now();
  if (typeof window !== 'undefined' && location.protocol !== 'file:' && typeof window.__GAME_DATA__ === 'undefined') {
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkForRemoteUpdate({ manual: false });
      }
    }, 600000);
  }

  bindEvents();
  rerender();
  initGoatCounter();
}

boot().catch((err) => {
  console.error('[What the Wok] Boot error:', err);
  showToast(t(app.data, app.lang, 'bootError'), 5000);
});
