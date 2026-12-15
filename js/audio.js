/*
 * ครัววุ่นวายของไอเฮียต้อม (What the Wok, Hia Tom!)
 * Pure Web Audio API Synthesizer Module (ES Module, zero external audio files, mobile & Node safe)
 *
 * Exports:
 * - unlockAudio()
 * - setMuted(muted)
 * - isMuted()
 * - playSfx(name)
 */

const MASTER_VOLUME = 0.72;
const MIN_EXP_GAIN = 0.0001;
const DUPLICATE_GUARD_MS = 24;

const AUDIO_STATE = {
  ctx: null,
  masterGain: null,
  compressor: null,
  noiseBuffers: null,
  muted: false,
  unlocked: false,
  gestureHooked: false,
  dropStep: 0,
  noiseCursor: 0.13,
  lastPlayedAt: Object.create(null),
};

const SFX_ALIASES = {
  tap: 'click',
  button: 'click',
  open_fridge: 'fridge_open',
  close_fridge: 'fridge_close',
  pickup: 'drop_item',
  add_item: 'drop_item',
  remove_item: 'drop_item',
  seasoning: 'season',
  stir_fry: 'stirfry',
  wok: 'stirfry',
  soup: 'boil',
  deepfry: 'fry',
  good: 'serve_good',
  win: 'serve_good',
  bad: 'serve_bad',
  spoil: 'serve_bad',
  discard: 'trash',
  money: 'coin',
  upgrade: 'coin',
  close_shop: 'day_end',
};

function getNowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function getAudioContextConstructor() {
  if (typeof window === 'undefined' || !window) return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function clampAudioFreq(ctx, hz) {
  const sr = (ctx && ctx.sampleRate) ? ctx.sampleRate : 44100;
  const maxHz = Math.max(1800, sr * 0.44);
  return Math.min(maxHz, Math.max(24, Number(hz) || 440));
}

function resumeContextSafely(ctx) {
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const maybePromise = ctx.resume();
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then(() => {
            if (ctx.state === 'running') AUDIO_STATE.unlocked = true;
          })
          .catch(() => {});
      }
    } else if (ctx.state === 'running') {
      AUDIO_STATE.unlocked = true;
    }
  } catch (_) {
    // Ignore restricted autoplay / WebView resume rejections safely
  }
}

function buildNoiseBuffers(ctx) {
  const sr = ctx.sampleRate || 44100;
  const length = Math.max(4096, Math.floor(sr * 1.2));
  const white = ctx.createBuffer(1, length, sr);
  const crackle = ctx.createBuffer(1, length, sr);

  const whiteData = white.getChannelData(0);
  const crackleData = crackle.getChannelData(0);

  let seed = 0x6d2b79f5;
  let pinkState = 0;

  for (let i = 0; i < length; i++) {
    seed = (seed + 0x9e3779b9) | 0;
    let t = seed ^ (seed >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t = t ^ (t >>> 15);
    t = Math.imul(t, 0x735a2d97);
    const rnd = (((t ^ (t >>> 15)) >>> 0) / 2147483648) - 1;

    whiteData[i] = rnd;

    // Warm wok/oil crackle texture: gentle hiss bed + crisp oil droplet impulses
    pinkState = pinkState * 0.82 + rnd * 0.18;
    const popGate = Math.abs(rnd) > 0.962 ? (rnd > 0 ? 0.95 : -0.95) : 0;
    crackleData[i] = Math.max(-1, Math.min(1, pinkState * 0.42 + rnd * 0.18 + popGate));
  }

  return { white, crackle };
}

function ensureAudioEngine() {
  if (typeof window === 'undefined') return null;

  if (AUDIO_STATE.ctx && AUDIO_STATE.ctx.state !== 'closed') {
    return AUDIO_STATE.ctx;
  }

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;

  try {
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = AUDIO_STATE.muted ? 0 : MASTER_VOLUME;

    let compressor = null;
    if (typeof ctx.createDynamicsCompressor === 'function') {
      try {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -10;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } catch (_) {
        compressor = null;
        masterGain.connect(ctx.destination);
      }
    } else {
      masterGain.connect(ctx.destination);
    }

    AUDIO_STATE.ctx = ctx;
    AUDIO_STATE.masterGain = masterGain;
    AUDIO_STATE.compressor = compressor;
    AUDIO_STATE.noiseBuffers = buildNoiseBuffers(ctx);
    return ctx;
  } catch (_) {
    AUDIO_STATE.ctx = null;
    AUDIO_STATE.masterGain = null;
    AUDIO_STATE.compressor = null;
    AUDIO_STATE.noiseBuffers = null;
    return null;
  }
}

function scheduleTone(ctx, dest, opts) {
  try {
    const t0 = Math.max(ctx.currentTime, ctx.currentTime + (opts.start || 0));
    const dur = Math.max(0.014, opts.duration || 0.08);
    const atk = Math.min(dur * 0.45, Math.max(0.002, opts.attack || 0.004));
    const peak = Math.max(0.0003, opts.gain || 0.16);

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = opts.type || 'sine';

    const fStart = clampAudioFreq(ctx, opts.freq || 440);
    osc.frequency.setValueAtTime(fStart, t0);

    if (opts.endFreq) {
      const fEnd = clampAudioFreq(ctx, opts.endFreq);
      if (opts.curve === 'linear') {
        osc.frequency.linearRampToValueAtTime(fEnd, t0 + dur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
      }
    }

    if (opts.detune && osc.detune) {
      osc.detune.setValueAtTime(opts.detune, t0);
    }

    gainNode.gain.setValueAtTime(MIN_EXP_GAIN, t0);
    gainNode.gain.linearRampToValueAtTime(peak, t0 + atk);

    if (opts.hold && opts.hold > 0) {
      const holdEnd = Math.min(t0 + dur - 0.006, t0 + atk + opts.hold);
      if (holdEnd > t0 + atk) {
        gainNode.gain.setValueAtTime(peak * (opts.sustainLevel || 0.85), holdEnd);
      }
    }

    gainNode.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, t0 + dur);

    let filterNode = null;
    if (opts.filterFreq && typeof ctx.createBiquadFilter === 'function') {
      filterNode = ctx.createBiquadFilter();
      filterNode.type = opts.filterType || 'lowpass';
      filterNode.frequency.setValueAtTime(clampAudioFreq(ctx, opts.filterFreq), t0);
      if (opts.filterEndFreq) {
        filterNode.frequency.exponentialRampToValueAtTime(
          clampAudioFreq(ctx, opts.filterEndFreq),
          t0 + dur
        );
      }
      if (opts.q) filterNode.Q.setValueAtTime(opts.q, t0);
      osc.connect(filterNode);
      filterNode.connect(gainNode);
    } else {
      osc.connect(gainNode);
    }

    gainNode.connect(dest);

    osc.onended = () => {
      try {
        osc.disconnect();
        if (filterNode) filterNode.disconnect();
        gainNode.disconnect();
      } catch (_) {}
    };

    osc.start(t0);
    osc.stop(t0 + dur + 0.016);
  } catch (_) {}
}

function scheduleNoise(ctx, dest, opts) {
  try {
    const buffers = AUDIO_STATE.noiseBuffers || (AUDIO_STATE.noiseBuffers = buildNoiseBuffers(ctx));
    const buffer = opts.crackle ? buffers.crackle : buffers.white;
    if (!buffer) return;

    const t0 = Math.max(ctx.currentTime, ctx.currentTime + (opts.start || 0));
    const dur = Math.max(0.014, opts.duration || 0.12);
    const atk = Math.min(dur * 0.45, Math.max(0.002, opts.attack || 0.006));
    const peak = Math.max(0.0003, opts.gain || 0.14);

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(clampAudioFreq(ctx, opts.freq || 1400), t0);
    if (opts.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(clampAudioFreq(ctx, opts.endFreq), t0 + dur);
    }
    filter.Q.setValueAtTime(Math.max(0.2, opts.q || 1.0), t0);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(MIN_EXP_GAIN, t0);
    gainNode.gain.linearRampToValueAtTime(peak, t0 + atk);

    if (opts.sustainRatio && opts.sustainRatio > 0) {
      const holdEnd = Math.min(t0 + dur - 0.008, t0 + atk + dur * opts.sustainRatio);
      if (holdEnd > t0 + atk) {
        gainNode.gain.setValueAtTime(peak * 0.82, holdEnd);
      }
    }

    gainNode.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, t0 + dur);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(dest);

    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gainNode.disconnect();
      } catch (_) {}
    };

    const maxOffset = Math.max(0, buffer.duration - dur - 0.04);
    if (maxOffset > 0) {
      AUDIO_STATE.noiseCursor = (AUDIO_STATE.noiseCursor + 0.197) % 1;
      src.start(t0, AUDIO_STATE.noiseCursor * maxOffset);
    } else {
      src.loop = true;
      src.start(t0);
    }
    src.stop(t0 + dur + 0.016);
  } catch (_) {}
}

const SFX_SYNTHS = {
  // ปุ่มกระดาษ/ไม้เคาะเบาๆ คมชัดไม่บาดหู
  click(ctx, out) {
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 520,
      endFreq: 210,
      duration: 0.036,
      attack: 0.002,
      gain: 0.18,
    });
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 2400,
      q: 2.2,
      duration: 0.02,
      attack: 0.002,
      gain: 0.055,
    });
  },

  // ดึงขอบยางประตูตู้เย็นเปิดออก (เสียงยางดูดปึ๊บ + ไอเย็นฟู่)
  fridge_open(ctx, out) {
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 145,
      endFreq: 295,
      duration: 0.068,
      attack: 0.004,
      gain: 0.23,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 330,
      endFreq: 520,
      start: 0.028,
      duration: 0.05,
      attack: 0.004,
      gain: 0.12,
    });
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 460,
      endFreq: 1650,
      q: 1.4,
      start: 0.015,
      duration: 0.2,
      attack: 0.022,
      gain: 0.12,
    });
  },

  // ปิดประตูตู้เย็นขอบยางดูดแน่น
  fridge_close(ctx, out) {
    scheduleNoise(ctx, out, {
      filterType: 'lowpass',
      freq: 920,
      endFreq: 220,
      q: 0.9,
      duration: 0.095,
      attack: 0.004,
      gain: 0.12,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 185,
      endFreq: 66,
      duration: 0.115,
      attack: 0.003,
      gain: 0.3,
    });
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 410,
      endFreq: 150,
      start: 0.032,
      duration: 0.03,
      attack: 0.002,
      gain: 0.085,
    });
  },

  // โยนวัตถุดิบลงกระทะ (ขยับระดับเสียงเล็กน้อยตามจังหวะหยิบต่อเนื่อง)
  drop_item(ctx, out) {
    const step = AUDIO_STATE.dropStep++ % 4;
    const mul = 0.94 + step * 0.045;

    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 235 * mul,
      endFreq: 430 * mul,
      duration: 0.058,
      attack: 0.003,
      gain: 0.23,
    });
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 180 * mul,
      endFreq: 112 * mul,
      start: 0.024,
      duration: 0.068,
      attack: 0.004,
      gain: 0.15,
    });
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 1750 * mul,
      q: 1.8,
      start: 0.018,
      duration: 0.032,
      attack: 0.003,
      gain: 0.055,
    });
  },

  // เหยาะซอส / สะบัดพริกป่น / บีบมะนาว 2 จังหวะ
  season(ctx, out) {
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 3100,
      q: 2.3,
      start: 0,
      duration: 0.048,
      attack: 0.003,
      gain: 0.13,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 760,
      endFreq: 1260,
      start: 0.004,
      duration: 0.042,
      attack: 0.003,
      gain: 0.12,
    });

    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 3750,
      q: 2.5,
      start: 0.072,
      duration: 0.055,
      attack: 0.003,
      gain: 0.15,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 910,
      endFreq: 1510,
      start: 0.076,
      duration: 0.046,
      attack: 0.003,
      gain: 0.14,
    });
  },

  // ผัดกระทะเหล็กไฟลุก (ฉ่าาา + เสียงตะหลิวกระทบขอบกระทะเหล็ก)
  stirfry(ctx, out) {
    scheduleNoise(ctx, out, {
      crackle: true,
      filterType: 'bandpass',
      freq: 1550,
      endFreq: 2850,
      q: 0.85,
      duration: 0.35,
      attack: 0.014,
      sustainRatio: 0.32,
      gain: 0.23,
    });
    scheduleNoise(ctx, out, {
      filterType: 'lowpass',
      freq: 540,
      endFreq: 210,
      q: 1.15,
      duration: 0.24,
      attack: 0.012,
      gain: 0.17,
    });

    // เสียงตะหลิวเหล็กเคาะกระทะ "เคร้ง!"
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 1480,
      endFreq: 1380,
      start: 0.055,
      duration: 0.078,
      attack: 0.002,
      gain: 0.15,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 2740,
      endFreq: 2540,
      start: 0.055,
      duration: 0.055,
      attack: 0.002,
      gain: 0.09,
    });
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 1690,
      endFreq: 1570,
      start: 0.17,
      duration: 0.058,
      attack: 0.002,
      gain: 0.1,
    });
  },

  // ต้มหม้อซุปเดือดปุดๆ (บุ๋ง-บุ๋ง-ปุด)
  boil(ctx, out) {
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 560,
      q: 1.8,
      duration: 0.4,
      attack: 0.035,
      sustainRatio: 0.4,
      gain: 0.095,
    });

    const bubbles = [
      [0.0, 230, 510, 0.058, 0.17],
      [0.07, 290, 640, 0.052, 0.19],
      [0.135, 210, 470, 0.06, 0.16],
      [0.205, 330, 720, 0.048, 0.2],
      [0.28, 255, 590, 0.056, 0.17],
    ];
    for (let i = 0; i < bubbles.length; i++) {
      const [st, f0, f1, dur, gn] = bubbles[i];
      scheduleTone(ctx, out, {
        type: 'sine',
        freq: f0,
        endFreq: f1,
        start: st,
        duration: dur,
        attack: 0.005,
        gain: gn,
      });
    }
  },

  // ทอดน้ำมันร้อนจัด (ซ่าาาา + เปรี๊ยะๆ กรอบชัด)
  fry(ctx, out) {
    scheduleNoise(ctx, out, {
      crackle: true,
      filterType: 'highpass',
      freq: 2050,
      q: 0.75,
      duration: 0.41,
      attack: 0.012,
      sustainRatio: 0.42,
      gain: 0.22,
    });
    scheduleNoise(ctx, out, {
      crackle: true,
      filterType: 'bandpass',
      freq: 1220,
      q: 1.1,
      duration: 0.36,
      attack: 0.016,
      sustainRatio: 0.35,
      gain: 0.14,
    });

    const pops = [
      [0.045, 3600],
      [0.125, 4200],
      [0.215, 3850],
      [0.3, 4450],
    ];
    for (let i = 0; i < pops.length; i++) {
      const [st, pf] = pops[i];
      scheduleNoise(ctx, out, {
        filterType: 'bandpass',
        freq: pf,
        q: 3.2,
        start: st,
        duration: 0.022,
        attack: 0.002,
        gain: 0.13,
      });
      scheduleTone(ctx, out, {
        type: 'triangle',
        freq: 1850,
        endFreq: 880,
        start: st,
        duration: 0.018,
        attack: 0.002,
        gain: 0.06,
      });
    }
  },

  // เสิร์ฟจานเด็ด / ลูกค้าฟิน (กระดิ่งเคาน์เตอร์ + คอร์ดไล่โน้ตสดใส)
  serve_good(ctx, out) {
    // กระดิ่งเคาน์เตอร์ "ติ๊ง!"
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 1567.98,
      duration: 0.26,
      attack: 0.003,
      gain: 0.12,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 3290,
      duration: 0.1,
      attack: 0.002,
      gain: 0.05,
    });

    // เมโลดี้ C5 -> E5 -> G5 -> C6
    const notes = [
      [0.0, 523.25, 0.14, 0.19],
      [0.07, 659.25, 0.14, 0.2],
      [0.14, 783.99, 0.16, 0.21],
      [0.21, 1046.5, 0.36, 0.25],
    ];
    for (let i = 0; i < notes.length; i++) {
      const [st, fn, dur, gn] = notes[i];
      scheduleTone(ctx, out, {
        type: 'triangle',
        freq: fn,
        start: st,
        duration: dur,
        attack: 0.005,
        hold: dur * 0.22,
        gain: gn,
      });
    }
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 1318.51,
      start: 0.21,
      duration: 0.28,
      attack: 0.008,
      gain: 0.085,
    });
  },

  // เสิร์ฟจานพัง / ของบูด / โดนลูกค้าด่า (แปร๋น-แป่ววว อารมณ์ตลกร้านตามสั่ง)
  serve_bad(ctx, out) {
    scheduleTone(ctx, out, {
      type: 'sawtooth',
      freq: 311.13,
      endFreq: 293.66,
      filterType: 'lowpass',
      filterFreq: 1050,
      filterEndFreq: 680,
      start: 0,
      duration: 0.13,
      attack: 0.008,
      hold: 0.04,
      gain: 0.19,
    });
    scheduleTone(ctx, out, {
      type: 'sawtooth',
      freq: 277.18,
      endFreq: 261.63,
      filterType: 'lowpass',
      filterFreq: 960,
      filterEndFreq: 600,
      start: 0.14,
      duration: 0.13,
      attack: 0.008,
      hold: 0.04,
      gain: 0.19,
    });
    scheduleTone(ctx, out, {
      type: 'sawtooth',
      freq: 246.94,
      endFreq: 164.81,
      filterType: 'lowpass',
      filterFreq: 880,
      filterEndFreq: 340,
      start: 0.28,
      duration: 0.35,
      attack: 0.01,
      hold: 0.08,
      gain: 0.23,
    });
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 128,
      endFreq: 58,
      start: 0.28,
      duration: 0.18,
      attack: 0.005,
      gain: 0.17,
    });
  },

  // แอบทิ้งของลงถุงดำ / ถังขยะ (สวบ-ตุ้บ)
  trash(ctx, out) {
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 1550,
      endFreq: 880,
      q: 1.2,
      start: 0,
      duration: 0.085,
      attack: 0.005,
      gain: 0.15,
    });
    scheduleNoise(ctx, out, {
      filterType: 'bandpass',
      freq: 2250,
      endFreq: 1050,
      q: 1.4,
      start: 0.055,
      duration: 0.095,
      attack: 0.005,
      gain: 0.13,
    });
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 175,
      endFreq: 70,
      start: 0.085,
      duration: 0.135,
      attack: 0.004,
      gain: 0.27,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 116,
      endFreq: 82,
      start: 0.09,
      duration: 0.11,
      attack: 0.004,
      gain: 0.13,
    });
  },

  // รับเงินร้าน / ทิปเด้ง / ซื้ออัปเกรด (เหรียญกระทบกันกรุ๊งกริ๊ง โทน C6 -> G6 กลมกลืนกับ serve_good)
  coin(ctx, out) {
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 1046.5,
      start: 0,
      duration: 0.11,
      attack: 0.003,
      gain: 0.21,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 2093.0,
      start: 0,
      duration: 0.065,
      attack: 0.002,
      gain: 0.075,
    });

    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 1567.98,
      start: 0.075,
      duration: 0.28,
      attack: 0.003,
      hold: 0.05,
      gain: 0.24,
    });
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 3135.96,
      start: 0.075,
      duration: 0.13,
      attack: 0.002,
      gain: 0.08,
    });
  },

  // ปิดร้านสรุปยอดท้ายวัน (เคาะป้ายไม้ปิดร้าน + โมบายระฆังลมยามเย็นอบอุ่น)
  day_end(ctx, out) {
    scheduleTone(ctx, out, {
      type: 'triangle',
      freq: 220,
      endFreq: 108,
      start: 0,
      duration: 0.08,
      attack: 0.003,
      gain: 0.15,
    });

    const chime = [
      [0.03, 392.0, 'triangle', 0.36, 0.17],
      [0.13, 493.88, 'triangle', 0.36, 0.17],
      [0.23, 587.33, 'triangle', 0.4, 0.18],
      [0.34, 783.99, 'sine', 0.54, 0.22],
    ];
    for (let i = 0; i < chime.length; i++) {
      const [st, fn, wave, dur, gn] = chime[i];
      scheduleTone(ctx, out, {
        type: wave,
        freq: fn,
        start: st,
        duration: dur,
        attack: 0.008,
        hold: dur * 0.2,
        gain: gn,
      });
    }
    scheduleTone(ctx, out, {
      type: 'sine',
      freq: 1174.66,
      start: 0.34,
      duration: 0.4,
      attack: 0.012,
      gain: 0.07,
    });
  },
};

function playSilentUnlockPulse(ctx) {
  try {
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const src = ctx.createBufferSource();
    src.buffer = silent;
    src.connect(ctx.destination);
    src.onended = () => {
      try {
        src.disconnect();
      } catch (_) {}
    };
    src.start(0);
    if (ctx.state === 'running') {
      AUDIO_STATE.unlocked = true;
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function unlockAudio() {
  if (typeof window === 'undefined') return false;

  const ctx = ensureAudioEngine();
  if (!ctx) return false;

  resumeContextSafely(ctx);

  if (!AUDIO_STATE.unlocked) {
    if (!playSilentUnlockPulse(ctx)) return false;

    // บน iOS Safari / WebView บางรุ่น pointerdown ยังไม่ปลดล็อกเสียง ต้องย้ำที่ touchend / click อีกครั้งอัตโนมัติ
    if (!AUDIO_STATE.unlocked && !AUDIO_STATE.gestureHooked && typeof window.addEventListener === 'function') {
      AUDIO_STATE.gestureHooked = true;
      const events = ['touchend', 'mouseup', 'click', 'keydown'];
      const retryUnlock = () => {
        const activeCtx = ensureAudioEngine();
        if (activeCtx) {
          resumeContextSafely(activeCtx);
          playSilentUnlockPulse(activeCtx);
        }
        if (AUDIO_STATE.unlocked && typeof window.removeEventListener === 'function') {
          for (let i = 0; i < events.length; i++) {
            window.removeEventListener(events[i], retryUnlock, true);
          }
          AUDIO_STATE.gestureHooked = false;
        }
      };
      for (let i = 0; i < events.length; i++) {
        window.addEventListener(events[i], retryUnlock, { capture: true, passive: true });
      }
    }
  }

  return true;
}

export function setMuted(muted) {
  AUDIO_STATE.muted = Boolean(muted);

  const ctx = AUDIO_STATE.ctx;
  const master = AUDIO_STATE.masterGain;
  if (ctx && master && ctx.state !== 'closed') {
    try {
      const now = ctx.currentTime;
      const target = AUDIO_STATE.muted ? 0 : MASTER_VOLUME;
      if (typeof master.gain.cancelScheduledValues === 'function') {
        master.gain.cancelScheduledValues(now);
      }
      if (typeof master.gain.setTargetAtTime === 'function') {
        master.gain.setTargetAtTime(target, now, 0.012);
      } else {
        master.gain.value = target;
      }
    } catch (_) {
      try {
        master.gain.value = AUDIO_STATE.muted ? 0 : MASTER_VOLUME;
      } catch (_) {}
    }
  }

  return AUDIO_STATE.muted;
}

export function isMuted() {
  return AUDIO_STATE.muted;
}

export function playSfx(name) {
  if (AUDIO_STATE.muted || typeof window === 'undefined' || !name) {
    return false;
  }

  const key = String(name).trim();
  const resolved = SFX_SYNTHS[key] ? key : SFX_ALIASES[key];
  const synth = resolved ? SFX_SYNTHS[resolved] : null;
  if (!synth) return false;

  const nowMs = getNowMs();
  const prevMs = AUDIO_STATE.lastPlayedAt[resolved] || -1000;
  if (nowMs - prevMs < DUPLICATE_GUARD_MS) {
    return false;
  }
  AUDIO_STATE.lastPlayedAt[resolved] = nowMs;

  const ctx = ensureAudioEngine();
  if (!ctx || !AUDIO_STATE.masterGain) return false;

  resumeContextSafely(ctx);

  try {
    synth(ctx, AUDIO_STATE.masterGain);
    return true;
  } catch (_) {
    return false;
  }
}
