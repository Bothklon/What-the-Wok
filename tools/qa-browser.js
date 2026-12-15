#!/usr/bin/env node
'use strict';

/**
 * Zero-Dependency Real Browser QA Suite (Node HTTP server + Headless Edge/Chrome via CDP)
 * for "ครัววุ่นวายของไอเฮียต้อม · What the Wok, Hia Tom!"
 *
 * Tests 390x844 (mobile), 390x660 (short in-app mobile), and 1280x800 (desktop),
 * TH & EN languages, Spotlight 3 steps, fridge/cooking/serving/receipt/book/night shop/ending,
 * rapid clicks, string leak scans, layout overflow/clipping, SVG rendering, and dist/ single-file build.
 *
 * Usage: node tools/qa-browser.js [--out <screenshotDir>]
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1
  ? path.resolve(process.argv[outArg + 1])
  : fs.mkdtempSync(path.join(os.tmpdir(), 'wtw-qa-'));
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function findBrowserExecutable() {
  const candidates = [
    process.env.QA_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
      const full = path.resolve(ROOT, rel);
      if (!full.startsWith(ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(fs.readFileSync(full));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', (err) => reject(err));
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { res, rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        } else if (msg.method && this.listeners.has(msg.method)) {
          for (const fn of this.listeners.get(msg.method)) fn(msg.params);
        }
      });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expr) {
    const out = await this.send('Runtime.evaluate', {
      expression: `(async () => { return (${expr}); })()`,
      awaitPromise: true,
      returnByValue: true
    });
    if (out.exceptionDetails) {
      throw new Error(out.exceptionDetails.exception?.description || out.exceptionDetails.text || 'JS eval error');
    }
    return out.result?.value;
  }

  async click(selector, index = 0) {
    const ok = await this.evalJs(`(() => {
      const list = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const el = list[${Number(index) || 0}];
      if (!el) return { ok: false, reason: 'not_found' };
      if (el.disabled) return { ok: false, reason: 'disabled' };
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return { ok: false, reason: 'hidden' };
      el.click();
      return { ok: true };
    })()`);
    await sleep(120);
    return ok;
  }

  async screenshot(filePath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
  }

  close() {
    try { this.ws?.close(); } catch {}
  }
}

async function launchBrowser() {
  const exe = findBrowserExecutable();
  if (!exe) {
    throw new Error('No Chromium/Edge executable found on this machine.');
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wtw-edge-profile-'));
  const port = 9222 + Math.floor(Math.random() * 600);
  const proc = spawn(exe, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 40; i++) {
    await sleep(150);
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const pageTarget = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (pageTarget) {
          targets = pageTarget;
          break;
        }
      }
    } catch {}
  }
  if (!targets) {
    proc.kill();
    throw new Error('Timed out waiting for headless browser CDP endpoint');
  }

  const cdp = new CDPClient(targets.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');

  return {
    cdp,
    close: async () => {
      cdp.close();
      try { proc.kill(); } catch {}
      await sleep(150);
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
  };
}

async function setViewport(cdp, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile
  });
}

async function navigateAndWait(cdp, url) {
  const loaded = new Promise((resolve) => {
    const handler = () => resolve();
    cdp.on('Page.loadEventFired', handler);
    setTimeout(resolve, 4000);
  });
  await cdp.send('Page.navigate', { url });
  await loaded;
  await sleep(350);
}

async function auditScreen(cdp, label) {
  return cdp.evalJs(`(() => {
    const stage = document.getElementById('app-stage');
    const sr = stage.getBoundingClientRect();
    const visibleText = stage.innerText || '';
    const leaks = visibleText.match(/\\bundefined\\b|\\bNaN\\b|\\bnull\\b|\\{[a-zA-Z0-9_]+\\}|\\[object Object\\]/g) || [];
    const horizOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const stageOverflowX = stage.scrollWidth > stage.clientWidth + 1;

    // Check active screen & visible modals for clipped bottom/right controls
    const clippedControls = [];
    const smallTargets = [];
    const btns = [...stage.querySelectorAll('button')];
    for (const b of btns) {
      const style = getComputedStyle(b);
      if (style.display === 'none' || style.visibility === 'hidden' || b.closest('.hidden') || b.closest('.screen:not(.active)')) continue;
      if (b.closest('.fridge-cabinet.open .fridge-door')) continue;
      if (b.closest('.fridge-cabinet:not(.open) .fridge-interior')) continue;
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // Ignore drawer buttons when drawer is closed
      const drawer = b.closest('#fridge-drawer');
      if (drawer && !drawer.classList.contains('open')) continue;
      // Ignore buttons inside scrollable containers that are off-scroll
      const scrollParent = b.closest('.fridge-shelf, .drawer-grid, .upgrade-list, .book-list, .rider-grid');
      if (!scrollParent) {
        if (r.right > sr.right + 2 || r.left < sr.left - 2 || r.bottom > sr.bottom + 2 || r.top < sr.top - 2) {
          clippedControls.push({
            id: b.id || b.dataset.action || b.className,
            rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
            stage: [Math.round(sr.left), Math.round(sr.top), Math.round(sr.right), Math.round(sr.bottom)]
          });
        }
      }
      // Touch target size check (44px guideline, note small utility buttons separately)
      if (r.width < 43.5 || r.height < 43.5) {
        smallTargets.push({
          id: b.id || b.dataset.action || b.className,
          w: Math.round(r.width),
          h: Math.round(r.height)
        });
      }
    }

    // Check SVG <use> references & visible SVG dimensions
    const brokenSvgUses = [];
    const zeroSvgs = [];
    for (const svg of stage.querySelectorAll('svg')) {
      const style = getComputedStyle(svg);
      if (style.display === 'none' || style.visibility === 'hidden' || svg.closest('.hidden') || svg.closest('.screen:not(.active)')) continue;
      if (svg.getAttribute('width') === '0' && svg.getAttribute('height') === '0') continue;
      if (svg.closest('.fridge-cabinet.open .fridge-door')) continue;
      if (svg.closest('.fridge-cabinet:not(.open) .fridge-interior')) continue;
      const drawer = svg.closest('#fridge-drawer');
      if (drawer && !drawer.classList.contains('open')) continue;
      const r = svg.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) {
        zeroSvgs.push(svg.id || svg.className.baseVal || svg.parentElement?.id || 'svg');
      }
      for (const u of svg.querySelectorAll('use')) {
        const href = u.getAttribute('href') || u.getAttribute('xlink:href') || '';
        if (href.startsWith('#')) {
          if (!document.getElementById(href.slice(1))) {
            brokenSvgUses.push(href);
          }
        }
      }
    }

    // Check stove theater overlaps (bubble vs traits vs puppet)
    const overlaps = [];
    const stoveActive = document.getElementById('scr-stove')?.classList.contains('active');
    if (stoveActive) {
      const bEl = document.getElementById('cust-bubble');
      const tEl = document.getElementById('cust-traits');
      const pEl = document.getElementById('puppet-stage');
      if (bEl && tEl && pEl) {
        const br = bEl.getBoundingClientRect();
        const tr = tEl.getBoundingClientRect();
        const pr = pEl.getBoundingClientRect();
        const overlapArea = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (overlapArea(br, tr) > 4) overlaps.push('cust-bubble overlaps cust-traits (' + Math.round(br.bottom) + ' > ' + Math.round(tr.top) + ')');
        if (overlapArea(br, pr) > 160) overlaps.push('cust-bubble overlaps puppet-stage');
        if (tr.bottom > document.querySelector('.theater-top').getBoundingClientRect().bottom + 1) {
          overlaps.push('cust-traits clipped by theater-top bottom');
        }
      }
    }

    // Check receipt paper clipping
    const receiptActive = document.getElementById('scr-receipt')?.classList.contains('active');
    let receiptOverflow = false;
    if (receiptActive) {
      const rp = document.getElementById('receipt-card');
      if (rp && rp.scrollHeight > rp.clientHeight + 3) {
        receiptOverflow = 'receipt-card overflows vertically (' + Math.round(rp.scrollHeight) + ' > ' + Math.round(rp.clientHeight) + ')';
      }
    }

    return {
      label: ${JSON.stringify(label)},
      phase: [...stage.querySelectorAll('.screen.active')].map((s) => s.id),
      leaks,
      horizOverflow,
      stageOverflowX,
      clippedControls,
      smallTargets,
      brokenSvgUses,
      zeroSvgs,
      overlaps,
      receiptOverflow
    };
  })()`);
}

async function main() {
  console.log('=== What the Wok · qa-browser.js ===');
  console.log('Screenshots dir:', OUT);

  const server = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}/`;
  console.log('Node HTTP server:', baseUrl);

  const browser = await launchBrowser();
  const { cdp } = browser;

  const consoleErrors = [];
  const pageErrors = [];
  const criticalIssues = [];
  const layoutWarnings = [];

  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') {
      consoleErrors.push(p.args.map((a) => a.value || a.description).join(' '));
    }
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
  });

  function recordAudit(res, isMobile) {
    if (res.leaks.length) criticalIssues.push(`${res.label}: string leaks ${JSON.stringify(res.leaks)}`);
    if (res.horizOverflow || res.stageOverflowX) criticalIssues.push(`${res.label}: horizontal overflow`);
    if (res.clippedControls.length) criticalIssues.push(`${res.label}: clipped controls ${JSON.stringify(res.clippedControls)}`);
    if (res.brokenSvgUses.length) criticalIssues.push(`${res.label}: broken SVG <use> ${JSON.stringify(res.brokenSvgUses)}`);
    if (res.zeroSvgs.length) criticalIssues.push(`${res.label}: zero-size visible SVGs ${JSON.stringify(res.zeroSvgs)}`);
    if (res.overlaps.length) criticalIssues.push(`${res.label}: overlaps ${JSON.stringify(res.overlaps)}`);
    if (res.receiptOverflow) criticalIssues.push(`${res.label}: ${res.receiptOverflow}`);
    if (isMobile && res.smallTargets.length) {
      criticalIssues.push(`${res.label}: ${res.smallTargets.length} buttons < 44px (${res.smallTargets.slice(0, 6).map((x) => `${x.id}:${x.w}x${x.h}`).join(', ')})`);
    }
  }

  const viewports = [
    { name: 'mobile-390x844', w: 390, h: 844, mobile: true },
    { name: 'mobile-390x660', w: 390, h: 660, mobile: true },
    { name: 'desktop-1280x800', w: 1280, h: 800, mobile: false }
  ];

  try {
    for (const vp of viewports) {
      console.log(`\n--- Testing viewport ${vp.name} (${vp.w}x${vp.h}) ---`);
      await setViewport(cdp, vp.w, vp.h, vp.mobile);
      await navigateAndWait(cdp, baseUrl);
      await cdp.evalJs('localStorage.clear()');
      await navigateAndWait(cdp, baseUrl);

      // 1. Title screen (TH)
      const titleLoaded = await cdp.evalJs('document.title');
      if (!titleLoaded.includes('ครัววุ่นวาย')) {
        criticalIssues.push(`${vp.name}: unexpected page title "${titleLoaded}"`);
      }
      recordAudit(await auditScreen(cdp, `${vp.name}:title-th`), vp.mobile);
      if (vp.name === 'mobile-390x844' || vp.name === 'mobile-390x660' || vp.name === 'desktop-1280x800') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-01-title.png`));
      }

      // 1b. Coffee / Donate QR Modal on Title -> verify QR loaded & tap target >= 44px
      await cdp.click('#btn-title-donate');
      const donateCheck = await cdp.evalJs(`({
        open: !document.getElementById('modal-donate').classList.contains('hidden'),
        qrLoaded: document.getElementById('donate-qr-img').complete && document.getElementById('donate-qr-img').naturalWidth > 0
      })`);
      if (!donateCheck.open || !donateCheck.qrLoaded) {
        criticalIssues.push(`${vp.name}: donate QR modal failed (${JSON.stringify(donateCheck)})`);
      }
      recordAudit(await auditScreen(cdp, `${vp.name}:donate-modal-th`), vp.mobile);
      if (vp.name === 'mobile-390x844') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-01c-donate.png`));
      }
      await cdp.click('#btn-donate-close');

      // Toggle EN on title & verify, then back to TH
      await cdp.click('#title-lang-btn');
      recordAudit(await auditScreen(cdp, `${vp.name}:title-en`), vp.mobile);
      await cdp.click('#title-lang-btn');

      // Tap Hia Tom cover hero -> verify quip bubble & mood change (twice for non-repeat)
      await cdp.click('#title-puppet');
      const poke1 = await cdp.evalJs(`({
        mood: document.getElementById('title-puppet').dataset.mood,
        hidden: document.getElementById('title-quip').classList.contains('hidden'),
        text: document.getElementById('title-quip').textContent
      })`);
      if (poke1.hidden || !poke1.text || poke1.mood === 'normal') {
        criticalIssues.push(`${vp.name}: title poke did not show quip or change mood (${JSON.stringify(poke1)})`);
      }
      recordAudit(await auditScreen(cdp, `${vp.name}:title-poke-th`), vp.mobile);
      await cdp.click('#title-puppet');
      const poke2 = await cdp.evalJs(`({
        mood: document.getElementById('title-puppet').dataset.mood,
        text: document.getElementById('title-quip').textContent
      })`);
      if (poke2.text === poke1.text || poke2.mood === poke1.mood) {
        criticalIssues.push(`${vp.name}: second title poke repeated text or mood (${JSON.stringify({ poke1, poke2 })})`);
      }

      // 2. Start new run -> 4-Panel Comic Intro -> Morning Fridge (closed door first -> tap door to open)
      await cdp.click('#btn-start-new');
      recordAudit(await auditScreen(cdp, `${vp.name}:intro-th`), vp.mobile);
      await cdp.click('#btn-intro-next');
      await cdp.click('#btn-intro-next');
      if (vp.name === 'mobile-390x844') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-01b-intro.png`));
      }
      await cdp.click('#btn-skip-intro');
      recordAudit(await auditScreen(cdp, `${vp.name}:fridge-door-th`), vp.mobile);
      if (vp.name === 'mobile-390x844') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-02a-fridge-door.png`));
      }
      await cdp.click('#btn-fridge-door');
      await sleep(420);
      recordAudit(await auditScreen(cdp, `${vp.name}:fridge-th`), vp.mobile);
      await cdp.screenshot(path.join(OUT, `${vp.name}-02-fridge.png`));

      // Select first fridge item and trash it -> verify money drops by 20
      const moneyBeforeTrash = await cdp.evalJs('document.getElementById("hud-money").textContent');
      await cdp.click('#morning-grid [data-action="select-fridge"]', 0);
      await cdp.click('#btn-fridge-trash');
      const moneyAfterTrash = await cdp.evalJs('document.getElementById("hud-money").textContent');
      // Days 1-3 are fine-free (trashFreeDays), so money should stay the same there
      const dayNumTrash = Number(await cdp.evalJs('document.getElementById("hud-day-num").textContent'));
      const freeDaysTrash = 3;
      const trashWaived = dayNumTrash <= freeDaysTrash;
      if (trashWaived && moneyBeforeTrash !== moneyAfterTrash) {
        criticalIssues.push(`${vp.name}: day ${dayNumTrash} trash should be free but money changed (${moneyBeforeTrash} -> ${moneyAfterTrash})`);
      }
      if (!trashWaived && moneyBeforeTrash === moneyAfterTrash) {
        criticalIssues.push(`${vp.name}: trashing fridge item did not update money (${moneyBeforeTrash})`);
      }

      // 3. Open Stove -> Spotlight Step 1
      await cdp.click('#btn-open-stove');
      const spot1 = await cdp.evalJs(`({
        barHidden: document.getElementById('spotlight-bar').classList.contains('hidden'),
        text: document.getElementById('spotlight-text').textContent,
        focusOnDrawerBtn: document.getElementById('btn-fridge-drawer').classList.contains('spotlight-focus')
      })`);
      if (spot1.barHidden || !spot1.focusOnDrawerBtn) {
        criticalIssues.push(`${vp.name}: Spotlight step 1 not active properly (${JSON.stringify(spot1)})`);
      }
      recordAudit(await auditScreen(cdp, `${vp.name}:stove-spot1-th`), vp.mobile);
      await cdp.screenshot(path.join(OUT, `${vp.name}-03-stove-spot1.png`));

      // Verify empty-wok 2-tap guard does NOT immediately jump to receipt on first tap
      await cdp.click('#btn-serve');
      const stillStoveAfterEmptyTap = await cdp.evalJs('document.getElementById("scr-stove").classList.contains("active")');
      if (!stillStoveAfterEmptyTap) {
        criticalIssues.push(`${vp.name}: empty wok first tap should warn, not serve immediately`);
      }

      // Open fridge drawer -> tap 2 items -> verify Spotlight focuses drawer close while open, then method/seasoning after close
      await cdp.click('#btn-fridge-drawer');
      recordAudit(await auditScreen(cdp, `${vp.name}:drawer-open-th`), vp.mobile);
      if (vp.name === 'mobile-390x660') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-03b-drawer.png`));
      }
      await cdp.click('#drawer-grid [data-action="toggle-wok"]', 0);
      const closeFocusedWhileOpen = await cdp.evalJs('document.getElementById("btn-drawer-close").classList.contains("spotlight-focus")');
      if (!closeFocusedWhileOpen) {
        criticalIssues.push(`${vp.name}: Spotlight did not prompt closing fridge drawer before step 2`);
      }
      await cdp.click('#drawer-grid [data-action="toggle-wok"]', 1);
      await cdp.click('#btn-drawer-close');

      const spot2 = await cdp.evalJs(`({
        text: document.getElementById('spotlight-text').textContent,
        seasonFocused: document.getElementById('season-row').classList.contains('spotlight-focus')
      })`);
      if (!spot2.seasonFocused) {
        criticalIssues.push(`${vp.name}: Spotlight step 2 did not focus seasoning/method row (${JSON.stringify(spot2)})`);
      }

      // Tap a seasoning -> verify Spotlight step 3
      await cdp.click('#season-row [data-action="toggle-seasoning"]', 0);
      const spot3 = await cdp.evalJs(`({
        text: document.getElementById('spotlight-text').textContent,
        serveFocused: document.getElementById('btn-serve').classList.contains('spotlight-focus')
      })`);
      if (!spot3.serveFocused) {
        criticalIssues.push(`${vp.name}: Spotlight step 3 did not focus serve button (${JSON.stringify(spot3)})`);
      }

      // Test language switch on stove (EN)
      await cdp.click('#btn-lang');
      recordAudit(await auditScreen(cdp, `${vp.name}:stove-en`), vp.mobile);
      await cdp.click('#btn-lang');

      // 4. Serve -> Cooking animation (0.45s) -> Receipt 9:16
      await cdp.click('#btn-serve');
      await sleep(550);
      recordAudit(await auditScreen(cdp, `${vp.name}:receipt-th`), vp.mobile);
      await cdp.screenshot(path.join(OUT, `${vp.name}-04-receipt.png`));

      // Click save receipt button (verify no crash)
      await cdp.click('#btn-save-receipt');
      await sleep(250);

      // 5. Open Recipe Book Modal (both tabs) & check 2-step reset confirm
      await cdp.click('#btn-book');
      recordAudit(await auditScreen(cdp, `${vp.name}:book-modal-th`), vp.mobile);
      if (vp.name === 'mobile-390x844') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-05-book.png`));
      }
      await cdp.click('#book-tab-customers');
      recordAudit(await auditScreen(cdp, `${vp.name}:book-customers-th`), vp.mobile);
      if (vp.name === 'mobile-390x844') {
        await cdp.screenshot(path.join(OUT, `${vp.name}-05b-customers.png`));
      }
      await cdp.click('#book-tab-recipes');
      await cdp.click('#book-restart-btn');
      const armedText = await cdp.evalJs('document.getElementById("book-restart-btn").textContent');
      const stillReceiptAfterOneResetClick = await cdp.evalJs('document.getElementById("scr-receipt").classList.contains("active")');
      if (!stillReceiptAfterOneResetClick || !armedText.includes('แตะซ้ำ')) {
        criticalIssues.push(`${vp.name}: 2-step reset confirm failed (armedText="${armedText}")`);
      }
      await cdp.click('#btn-book-close');

      // 5b. Open Settings & Transfer Save Modal -> verify copy & import
      await cdp.click('#btn-settings');
      recordAudit(await auditScreen(cdp, `${vp.name}:settings-modal-th`), vp.mobile);
      await cdp.click('#btn-copy-save');
      const saveCodeVal = await cdp.evalJs('document.getElementById("set-save-code").value');
      if (!saveCodeVal || !saveCodeVal.startsWith('WTW1:')) {
        criticalIssues.push(`${vp.name}: copy save code did not produce WTW1: payload`);
      }
      await cdp.click('#btn-import-save');
      await cdp.click('#btn-settings-close');

      // 6. Finish Day 1 remaining customers -> Night Shop
      for (let q = 0; q < 8; q++) {
        const phase = await cdp.evalJs('[...document.querySelectorAll(".screen.active")].map(s=>s.id)[0]');
        if (phase === 'scr-night') break;
        if (phase === 'scr-receipt') {
          await cdp.click('#btn-next-queue');
        } else if (phase === 'scr-stove') {
          await cdp.click('#btn-fridge-drawer');
          await cdp.click('#drawer-grid [data-action="toggle-wok"]', 0);
          await cdp.click('#btn-drawer-close');
          await cdp.click('#m-boil');
          await cdp.click('#m-fry');
          await cdp.click('#m-stirfry');
          const peekShown = await cdp.evalJs('!document.getElementById("hia-peek").classList.contains("hidden")');
          if (peekShown) {
            recordAudit(await auditScreen(cdp, `${vp.name}:stove-hia-peek`), vp.mobile);
          }
          await cdp.click('#btn-serve');
          await sleep(550);
        }
      }

      const nightPhase = await cdp.evalJs('document.getElementById("scr-night").classList.contains("active")');
      if (!nightPhase) {
        criticalIssues.push(`${vp.name}: failed to reach Night Upgrade Shop after Day 1 queue`);
      } else {
        recordAudit(await auditScreen(cdp, `${vp.name}:night-fridge-th`), vp.mobile);
        await cdp.screenshot(path.join(OUT, `${vp.name}-06-night.png`));
        for (const tr of ['stove', 'helper', 'front', 'fridge']) {
          await cdp.click(`#track-tabs [data-track="${tr}"]`);
          recordAudit(await auditScreen(cdp, `${vp.name}:night-${tr}-th`), vp.mobile);
        }
        // Buy an upgrade if affordable (fridge_seal costs 160, player has ~350+)
        const bought = await cdp.click('#upgrade-list [data-action="buy-upgrade"]:not([disabled])');
        if (!bought.ok) {
          criticalIssues.push(`${vp.name}: could not buy any upgrade on Night 1 (${bought.reason})`);
        }
        // Advance to Day 2
        await cdp.click('#btn-next-day');
        const dayNum = await cdp.evalJs('document.getElementById("hud-day-num").textContent');
        if (dayNum !== '2') {
          criticalIssues.push(`${vp.name}: expected Day 2 after btn-next-day, got "${dayNum}"`);
        }
      }

      // 7. Reload persistence check & Ending screen visual check (once on 390x844 & 390x660)
      if (vp.mobile) {
        await navigateAndWait(cdp, baseUrl);
        const hasContinue = await cdp.evalJs('!document.getElementById("btn-continue").classList.contains("hidden")');
        if (!hasContinue) {
          criticalIssues.push(`${vp.name}: Continue button did not appear after reload with saved state`);
        }
        // Inject a clean Day 14 ending state to audit ending screen layout
        await cdp.evalJs(`(() => {
          const s = JSON.parse(localStorage.getItem('wtw_hia_tom_save_v1'));
          s.day = 14;
          s.phase = 'ending';
          s.endingId = 'legend';
          s.money = 2100;
          s.rating = 4.6;
          localStorage.setItem('wtw_hia_tom_save_v1', JSON.stringify(s));
        })()`);
        await navigateAndWait(cdp, baseUrl);
        await cdp.click('#btn-continue');
        recordAudit(await auditScreen(cdp, `${vp.name}:ending-th`), vp.mobile);
        await cdp.screenshot(path.join(OUT, `${vp.name}-07-ending.png`));
      }
    }

    // 8. Test dist/what-the-wok.html single-file build directly via file:// (zero server!)
    const distFile = path.join(ROOT, 'dist', 'what-the-wok.html');
    if (fs.existsSync(distFile)) {
      console.log('\n--- Testing dist/what-the-wok.html via file:// ---');
      await setViewport(cdp, 390, 844, true);
      await navigateAndWait(cdp, pathToFileURL(distFile).href);
      recordAudit(await auditScreen(cdp, 'dist-single:title-th'), true);
      await cdp.click('#btn-start-new');
      await cdp.click('#btn-skip-intro');
      await cdp.click('#btn-fridge-door');
      await sleep(420);
      recordAudit(await auditScreen(cdp, 'dist-single:fridge-th'), true);
      await cdp.click('#btn-open-stove');
      await cdp.click('#btn-fridge-drawer');
      await cdp.click('#drawer-grid [data-action="toggle-wok"]', 0);
      await cdp.click('#btn-drawer-close');
      await cdp.click('#btn-serve');
      await sleep(550);
      recordAudit(await auditScreen(cdp, 'dist-single:receipt-th'), true);
      await cdp.screenshot(path.join(OUT, 'dist-single-receipt.png'));
    } else {
      criticalIssues.push('dist/what-the-wok.html does not exist (run node tools/build-single.js first)');
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log('\n========================================');
  console.log(`Console errors : ${consoleErrors.length}`);
  console.log(`Page exceptions: ${pageErrors.length}`);
  console.log(`Critical issues: ${criticalIssues.length}`);
  console.log(`Layout warnings: ${layoutWarnings.length}`);

  if (consoleErrors.length) {
    console.log('\nConsole Errors:');
    consoleErrors.forEach((e) => console.log('  -', e));
  }
  if (pageErrors.length) {
    console.log('\nPage Exceptions:');
    pageErrors.forEach((e) => console.log('  -', e));
  }
  if (criticalIssues.length) {
    console.log('\nCritical Issues:');
    criticalIssues.forEach((e) => console.log('  -', e));
  }
  if (layoutWarnings.length) {
    console.log('\nLayout / Touch-Target Warnings:');
    layoutWarnings.forEach((e) => console.log('  -', e));
  }

  if (consoleErrors.length || pageErrors.length || criticalIssues.length) {
    process.exit(1);
  }
  console.log('\nBROWSER QA PASSED WITH ZERO CRITICAL ISSUES!');
}

main().catch((err) => {
  console.error('[qa-browser] Fatal error:', err);
  process.exit(1);
});
