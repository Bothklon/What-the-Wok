/*
 * ครัววุ่นวายของไอเฮียต้อม (What the Wok, Hia Tom!)
 * Inline SVG Paper-Cut Art Module (ES Module, zero external dependencies, zero raw emojis)
 *
 * Exports:
 * - getSvgSpriteDefs()
 * - renderCustomerPuppet(id, mood = 'normal')
 * - renderStoveVisual(method, wokItems = [], seasonings = {})
 * - renderServeDish(method, wokItems = [], aura = 'mid')
 */

const INK = '#231A14';
const CREAM = '#F4ECD8';
const PAPER = '#FFFDF7';
const GOLD = '#C99A3B';
const GOLD_HI = '#E8BE5A';
const RED = '#8B2626';
const RED_BRIGHT = '#C93B32';

// ---------- small color & data helpers ----------

function mixHex(hexA, hexB, ratio) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - ratio) + ((b >> 16) & 255) * ratio);
  const g = Math.round(((a >> 8) & 255) * (1 - ratio) + ((b >> 8) & 255) * ratio);
  const bl = Math.round((a & 255) * (1 - ratio) + (b & 255) * ratio);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

function skinForMood(baseSkin, mood) {
  if (mood === 'dead') return '#B9C8A6';
  if (mood === 'angry') return mixHex(baseSkin, '#D85A4A', 0.24);
  return baseSkin;
}

function normalizeWokItems(wokItems) {
  if (!Array.isArray(wokItems)) return [];
  return wokItems
    .map((item) => {
      if (typeof item === 'string') return { id: item, state: 'fresh' };
      if (item && typeof item === 'object') {
        return {
          id: item.id || item.ingredientId || 'pork',
          state: item.state || item.freshness || 'fresh',
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 4);
}

function hasSeasoning(seasonings, key) {
  if (!seasonings) return false;
  if (Array.isArray(seasonings)) return seasonings.includes(key);
  if (seasonings instanceof Set) return seasonings.has(key);
  return Boolean(seasonings[key]);
}

function paperRim(inner) {
  return `<g stroke="${PAPER}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
}

// ---------- 1. Sprite Definitions (26 Ingredients + Seasonings + FX + Hia Tom Avatar) ----------

const INGREDIENT_SYMBOLS = {
  // === เนื้อสัตว์และไข่ (6) ===
  pork: (() => {
    const base = `<rect x="6" y="18" width="52" height="32" rx="7" fill="${CREAM}"/>`;
    return `${paperRim(base)}
      <rect x="6" y="18" width="52" height="32" rx="7" fill="${CREAM}" stroke="${INK}" stroke-width="2.4"/>
      <path d="M12 28 Q22 18 32 25 Q42 18 52 29 Q54 44 32 45 Q10 44 12 28 Z" fill="#DA7B73" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="21" cy="31" r="3.4" fill="#B74E49"/>
      <circle cx="32" cy="33" r="3.8" fill="#B74E49"/>
      <circle cx="43" cy="31" r="3.2" fill="#B74E49"/>
      <circle cx="26" cy="39" r="2.6" fill="#F2BEB8"/>
      <circle cx="38" cy="39" r="2.5" fill="#F2BEB8"/>
      <circle cx="18" cy="37" r="2.2" fill="#C45C56"/>
      <circle cx="46" cy="37" r="2.2" fill="#C45C56"/>`;
  })(),

  pork_slice: (() => {
    const base = `<path d="M10 40 Q12 18 30 16 Q50 16 54 34 Q52 50 28 50 Q12 48 10 40 Z" fill="#DC837B"/>`;
    return `${paperRim(base)}
      <path d="M10 38 Q14 20 30 18 Q44 18 46 32 Q42 46 24 46 Q12 45 10 38 Z" fill="#C96A62" stroke="${INK}" stroke-width="2.2"/>
      <path d="M16 42 Q20 24 38 22 Q54 22 54 36 Q50 50 32 50 Q18 49 16 42 Z" fill="#E38E85" stroke="${INK}" stroke-width="2.3"/>
      <path d="M20 36 Q28 28 48 31 Q46 35 32 36 Q24 38 20 36 Z" fill="#F7E6D8"/>
      <path d="M24 44 Q34 40 48 43" fill="none" stroke="#F7E6D8" stroke-width="3" stroke-linecap="round"/>`;
  })(),

  chicken: (() => {
    const base = `<path d="M14 44 L22 36 Q18 18 36 14 Q52 12 54 28 Q54 44 36 46 L26 42 L18 50 Z" fill="#EBB894"/>`;
    return `${paperRim(base)}
      <path d="M10 48 Q8 44 12 41 L22 33 L28 40 L18 48 Q16 53 12 52 Q9 51 10 48 Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/>
      <path d="M20 32 Q20 14 38 12 Q54 12 55 28 Q55 44 38 46 Q24 46 20 32 Z" fill="#F0C29F" stroke="${INK}" stroke-width="2.4"/>
      <path d="M36 14 Q52 16 53 29 Q52 42 38 44 Q46 34 44 24 Q42 18 36 14 Z" fill="#DFA278"/>
      <path d="M28 24 Q34 19 42 22" fill="none" stroke="#FCE2CC" stroke-width="2.6" stroke-linecap="round"/>`;
  })(),

  shrimp: (() => {
    const base = `<path d="M48 16 C30 8 11 17 13 34 C15 47 30 52 42 44 L52 49 L48 37 C38 35 30 33 31 25 C33 19 42 21 48 16 Z" fill="#E87A42"/>`;
    return `${paperRim(base)}
      <path d="M48 16 C30 8 11 17 13 34 C15 47 30 52 42 44 C35 39 28 36 30 26 C32 19 41 21 48 16 Z" fill="#E87A42" stroke="${INK}" stroke-width="2.3"/>
      <path d="M40 44 L54 49 L48 36 Z" fill="#C94B26" stroke="${INK}" stroke-width="2"/>
      <path d="M24 18 L27 29 M17 28 L27 33 M22 41 L32 37" stroke="#F8D8B0" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="42" cy="17" r="2.2" fill="${INK}"/>
      <path d="M48 16 Q56 12 58 8 M47 18 Q55 18 58 15" fill="none" stroke="#C94B26" stroke-width="1.6" stroke-linecap="round"/>`;
  })(),

  squid: (() => {
    const base = `<circle cx="24" cy="36" r="14" fill="#F2E4DF"/><circle cx="43" cy="27" r="13" fill="#EBD7D2"/>`;
    return `${paperRim(base)}
      <circle cx="24" cy="36" r="14" fill="#F5E8E4" stroke="${INK}" stroke-width="2.3"/>
      <circle cx="24" cy="36" r="6.5" fill="#D5A6B2" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="43" cy="27" r="13" fill="#EEDAD5" stroke="${INK}" stroke-width="2.3"/>
      <circle cx="43" cy="27" r="5.8" fill="#D5A6B2" stroke="${INK}" stroke-width="1.8"/>
      <path d="M16 25 Q24 21 31 25" fill="none" stroke="${PAPER}" stroke-width="2" stroke-linecap="round"/>
      <path d="M36 17 Q43 13 49 17" fill="none" stroke="${PAPER}" stroke-width="2" stroke-linecap="round"/>`;
  })(),

  egg: (() => {
    const base = `<ellipse cx="23" cy="36" rx="14" ry="18" transform="rotate(-12 23 36)" fill="#E4B483"/><ellipse cx="42" cy="33" rx="14" ry="18" transform="rotate(14 42 33)" fill="#D6A06C"/>`;
    return `${paperRim(base)}
      <ellipse cx="42" cy="33" rx="14" ry="18" transform="rotate(14 42 33)" fill="#D6A06C" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="23" cy="36" rx="14" ry="18" transform="rotate(-12 23 36)" fill="#E4B483" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="19" cy="28" rx="3.4" ry="6" transform="rotate(-12 19 28)" fill="#F8E2C8"/>
      <ellipse cx="39" cy="24" rx="3" ry="5.5" transform="rotate(14 39 24)" fill="#F0CCA6"/>`;
  })(),

  // === ผักและสมุนไพร (10) ===
  // กะเพรา: ใบหยักฟันเลื่อยแหลม สีเขียวสด ก้านเขียว + ยอดดอกกะเพรา
  basil: (() => {
    const base = `<path d="M32 54 L32 32 M32 34 L12 26 L16 18 L24 18 L32 6 L40 18 L48 18 L52 26 L32 34 Z M32 42 L10 42 L15 32 L32 36 L49 32 L54 42 Z" fill="#35824E"/>`;
    return `${paperRim(base)}
      <path d="M32 56 L32 28" stroke="#4D9E5B" stroke-width="4" stroke-linecap="round"/>
      <path d="M32 44 L10 44 L14 37 L11 33 L21 32 L32 37 L43 32 L53 33 L50 37 L54 44 Z" fill="#469D5E" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M32 34 L14 25 L19 19 L17 14 L25 14 L32 6 L39 14 L47 14 L45 19 L50 25 Z" fill="#2E7A45" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M32 10 L32 32 M22 23 L32 27 L42 23 M20 40 L32 41 L44 40" stroke="#A6DDB3" stroke-width="1.6" fill="none"/>`;
  })(),

  // โหระพา: ก้านม่วงเข้มเด่นชัด ใบมนเรียบสีเขียวอมฟ้า + ยอดดอกม่วง (แยกจากกะเพราขาดใน 1 วิ)
  horapha: (() => {
    const base = `<path d="M32 56 L32 22" stroke="#6E2E7A" stroke-width="5"/><ellipse cx="19" cy="34" rx="13" ry="8" transform="rotate(-24 19 34)" fill="#2F726B"/><ellipse cx="45" cy="34" rx="13" ry="8" transform="rotate(24 45 34)" fill="#2F726B"/><ellipse cx="32" cy="20" rx="10" ry="12" fill="#3E877E"/>`;
    return `${paperRim(base)}
      <path d="M32 57 L32 24" stroke="#6E2E7A" stroke-width="4.4" stroke-linecap="round"/>
      <ellipse cx="19" cy="35" rx="13" ry="8.5" transform="rotate(-24 19 35)" fill="#2F726B" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="45" cy="35" rx="13" ry="8.5" transform="rotate(24 45 35)" fill="#2F726B" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="32" cy="21" rx="10" ry="12" fill="#438F85" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="32" cy="9" r="4" fill="#8B3D99" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="27" cy="13" r="2.8" fill="#A655B5"/>
      <circle cx="37" cy="13" r="2.8" fill="#A655B5"/>
      <path d="M32 14 L32 30 M16 33 L28 36 M48 33 L36 36" stroke="#A9DCD4" stroke-width="1.5" fill="none"/>`;
  })(),

  chili: (() => {
    const base = `<path d="M10 44 Q24 46 33 18 Q26 16 20 28 Q16 38 10 44 Z" fill="#CC2E24"/><path d="M32 48 C30 34 38 26 44 21 C50 26 57 34 55 48 C50 53 37 53 32 48 Z" fill="#F5EFE2"/>`;
    return `${paperRim(base)}
      <path d="M10 45 Q24 47 34 18 Q26 16 21 29 Q17 39 10 45 Z" fill="#CC2E24" stroke="${INK}" stroke-width="2.2"/>
      <path d="M32 18 L37 11" stroke="#357A4F" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M32 48 C30 34 38 26 44 21 C50 26 57 34 55 48 C50 53 37 53 32 48 Z" fill="#F5EFE2" stroke="${INK}" stroke-width="2.2"/>
      <path d="M44 21 L44 50 M38 29 Q40 39 39 49 M50 29 Q48 39 49 49" stroke="#C6B28B" stroke-width="1.5" fill="none"/>`;
  })(),

  tomyum_herb: (() => {
    const base = `<path d="M12 52 L38 12 L46 18 L20 56 Z" fill="#89A95B"/><ellipse cx="44" cy="36" rx="11" ry="8" fill="#2E7A45"/><circle cx="24" cy="24" r="9" fill="#EED9A4"/>`;
    return `${paperRim(base)}
      <path d="M10 50 L36 10 L43 15 L17 55 Z" fill="#9BB86A" stroke="${INK}" stroke-width="2.1"/>
      <path d="M18 54 L44 14 L50 18 L24 58 Z" fill="#7D9E4E" stroke="${INK}" stroke-width="2.1"/>
      <ellipse cx="45" cy="32" rx="10" ry="7" transform="rotate(-18 45 32)" fill="#2F7A46" stroke="${INK}" stroke-width="2"/>
      <ellipse cx="48" cy="43" rx="9" ry="6.5" transform="rotate(14 48 43)" fill="#3E8F56" stroke="${INK}" stroke-width="2"/>
      <circle cx="22" cy="24" r="8.5" fill="#F2DFB0" stroke="${INK}" stroke-width="2"/>
      <circle cx="22" cy="24" r="4.5" fill="none" stroke="#C49A5A" stroke-width="1.5"/>
      <path d="M22 36 L34 42" stroke="${RED_BRIGHT}" stroke-width="3.6" stroke-linecap="round"/>`;
  })(),

  kale: (() => {
    const base = `<path d="M18 54 L28 32 Q12 24 20 12 Q32 6 42 14 Q54 20 44 36 L36 54 Z" fill="#2F7A48"/>`;
    return `${paperRim(base)}
      <path d="M18 30 Q12 16 24 10 Q34 6 42 14 Q54 18 48 32 Q42 42 30 38 Q20 38 18 30 Z" fill="#2A7242" stroke="${INK}" stroke-width="2.3"/>
      <path d="M26 24 Q34 12 46 18 Q54 26 44 36 Q34 40 26 24 Z" fill="#3D8D56" stroke="${INK}" stroke-width="2"/>
      <path d="M22 56 L29 30 L35 30 L29 56 Z M33 56 L36 33 L42 34 L39 56 Z" fill="#82BA68" stroke="${INK}" stroke-width="2"/>
      <path d="M28 28 L24 16 M37 31 L42 20" stroke="#B7E09E" stroke-width="1.6" stroke-linecap="round"/>`;
  })(),

  cabbage: (() => {
    const base = `<circle cx="32" cy="34" r="22" fill="#86BE6C"/>`;
    return `${paperRim(base)}
      <circle cx="32" cy="34" r="22" fill="#77B05E" stroke="${INK}" stroke-width="2.4"/>
      <path d="M14 26 Q24 14 40 16 Q50 22 48 38 Q42 50 26 48 Q16 42 14 26 Z" fill="#9BD182" stroke="${INK}" stroke-width="1.8"/>
      <path d="M20 32 Q28 20 40 24 Q46 34 36 42 Q26 44 20 32 Z" fill="#C4E6AE" stroke="${INK}" stroke-width="1.6"/>
      <path d="M32 54 L32 30 M32 42 L22 34 M32 38 L42 30" stroke="#EAF5DD" stroke-width="2.4" stroke-linecap="round"/>`;
  })(),

  yardlong: (() => {
    const base = `<path d="M12 48 Q20 12 52 16 Q42 48 16 52 Z" fill="#46964E"/>`;
    return `${paperRim(base)}
      <path d="M12 44 Q18 14 48 14" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
      <path d="M12 44 Q18 14 48 14" fill="none" stroke="#3F8E47" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M16 50 Q26 22 54 22" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
      <path d="M16 50 Q26 22 54 22" fill="none" stroke="#59AE5E" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M24 54 Q36 32 56 32" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M24 54 Q36 32 56 32" fill="none" stroke="#489950" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M26 28 L38 38" stroke="${RED_BRIGHT}" stroke-width="3.6" stroke-linecap="round"/>`;
  })(),

  mushroom: (() => {
    const base = `<path d="M10 34 Q12 14 28 14 Q42 14 44 34 L34 34 L34 52 L20 52 L20 34 Z M34 40 Q36 26 48 26 Q58 26 58 40 L52 40 L52 54 L42 54 L42 40 Z" fill="#B68B66"/>`;
    return `${paperRim(base)}
      <rect x="20" y="32" width="14" height="20" rx="5" fill="#F2E7D5" stroke="${INK}" stroke-width="2.2"/>
      <path d="M10 34 Q10 14 27 14 Q44 14 44 34 Z" fill="#B88B66" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="27" cy="34" rx="16" ry="3.5" fill="#DFC8AD" stroke="${INK}" stroke-width="1.6"/>
      <rect x="42" y="39" width="10" height="15" rx="4" fill="#EAE0CE" stroke="${INK}" stroke-width="2.1"/>
      <path d="M34 41 Q34 26 47 26 Q58 26 58 41 Z" fill="#9E7351" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="22" cy="22" r="2.2" fill="#D9B796"/>`;
  })(),

  onion_scallion: (() => {
    const base = `<circle cx="24" cy="40" r="15" fill="#DDA968"/><path d="M36 52 L52 12 L58 16 L44 54 Z" fill="#469650"/>`;
    return `${paperRim(base)}
      <path d="M36 52 L48 12 L54 14 L43 54 Z" fill="#469650" stroke="${INK}" stroke-width="2"/>
      <path d="M41 53 L55 18 L60 20 L48 54 Z" fill="#5CB064" stroke="${INK}" stroke-width="2"/>
      <path d="M36 52 L40 40 L48 42 L44 54 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.8"/>
      <path d="M24 22 C13 24 9 35 12 45 C15 53 33 53 36 45 C39 35 35 24 24 22 Z" fill="#E0AB68" stroke="${INK}" stroke-width="2.3"/>
      <path d="M24 22 L24 16" stroke="#8C6239" stroke-width="3" stroke-linecap="round"/>
      <path d="M18 28 Q16 39 20 48 M29 28 Q32 39 28 48" fill="none" stroke="#C18744" stroke-width="1.6"/>`;
  })(),

  tomato: (() => {
    const base = `<circle cx="26" cy="36" r="17" fill="#D13B2E"/><path d="M34 46 A14 14 0 0 0 56 30 Z" fill="#E35344"/>`;
    return `${paperRim(base)}
      <circle cx="26" cy="36" r="17" fill="#D13B2E" stroke="${INK}" stroke-width="2.3"/>
      <path d="M26 19 L21 25 L26 23 L31 25 Z M26 19 L17 21 L23 23 M26 19 L35 21 L29 23" fill="#357A4F" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M17 31 Q18 25 23 25" fill="none" stroke="#F6A39B" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M34 45 A14 14 0 0 0 56 30 L34 45 Z" fill="#C93326" stroke="${INK}" stroke-width="2.1"/>
      <path d="M38 43 A10 10 0 0 0 52 33 Z" fill="#F08A78"/>
      <circle cx="44" cy="40" r="1.4" fill="#F7DC79"/><circle cx="48" cy="37" r="1.4" fill="#F7DC79"/>`;
  })(),

  // === เต้าหู้และของแก้ขัดป้ายเหลือง (4) ===
  tofu: (() => {
    const base = `<rect x="10" y="20" width="28" height="24" rx="8" fill="#F7DF8A"/><ellipse cx="44" cy="34" rx="12" ry="12" fill="#FBE9A6"/>`;
    return `${paperRim(base)}
      <rect x="8" y="20" width="32" height="24" rx="9" fill="#F4D77B" stroke="${INK}" stroke-width="2.3"/>
      <rect x="12" y="20" width="12" height="24" fill="#6BB0C9" opacity="0.55" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="41" cy="32" r="11" fill="#FBEBA8" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="46" cy="41" r="10.5" fill="#F8E28E" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="46" cy="41" r="6" fill="#FDF3C8"/>`;
  })(),

  canned_fish: (() => {
    const base = `<rect x="10" y="16" width="44" height="34" rx="10" fill="#C9382E"/>`;
    return `${paperRim(base)}
      <rect x="10" y="20" width="44" height="30" rx="9" fill="#C9382E" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="32" cy="22" rx="22" ry="7.5" fill="#D5DCDE" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="32" cy="22" rx="16" ry="4.5" fill="#BAC4C7"/>
      <circle cx="41" cy="22" r="2.8" fill="none" stroke="${INK}" stroke-width="1.6"/>
      <rect x="14" y="31" width="36" height="13" rx="3" fill="#F7D147" stroke="${INK}" stroke-width="1.5"/>
      <path d="M22 37 Q30 32 38 37 Q30 42 22 37 Z M38 37 L43 34 L43 40 Z" fill="#C9382E"/>`;
  })(),

  chinese_sausage: (() => {
    const base = `<rect x="10" y="18" width="36" height="13" rx="6" transform="rotate(-18 28 24)" fill="#9E2D26"/><rect x="14" y="34" width="36" height="13" rx="6" transform="rotate(-18 32 40)" fill="#B5382F"/>`;
    return `${paperRim(base)}
      <rect x="10" y="16" width="38" height="13" rx="6.5" transform="rotate(-18 29 22)" fill="#9E2D26" stroke="${INK}" stroke-width="2.2"/>
      <rect x="14" y="32" width="38" height="13" rx="6.5" transform="rotate(-18 33 38)" fill="#B5382F" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="24" cy="23" r="1.8" fill="#F2D7C9"/><circle cx="34" cy="20" r="1.6" fill="#F2D7C9"/>
      <circle cx="27" cy="39" r="1.8" fill="#F2D7C9"/><circle cx="38" cy="36" r="1.6" fill="#F2D7C9"/>
      <ellipse cx="49" cy="46" rx="8" ry="6" transform="rotate(-20 49 46)" fill="#C9463B" stroke="${INK}" stroke-width="2"/>
      <circle cx="47" cy="45" r="1.6" fill="#F6E5D8"/><circle cx="51" cy="47" r="1.4" fill="#F6E5D8"/>`;
  })(),

  muyor: (() => {
    const base = `<rect x="8" y="18" width="34" height="28" rx="5" fill="#447A4B"/><ellipse cx="44" cy="32" rx="11" ry="14" fill="#F2E2CE"/>`;
    return `${paperRim(base)}
      <rect x="8" y="18" width="36" height="28" rx="5" fill="#447A4B" stroke="${INK}" stroke-width="2.3"/>
      <path d="M16 18 L16 46 M28 18 L28 46" stroke="#2D5733" stroke-width="2"/>
      <ellipse cx="44" cy="32" rx="11" ry="14" fill="#F2E2CE" stroke="${INK}" stroke-width="2.3"/>
      <circle cx="41" cy="27" r="1.6" fill="#4B3E33"/>
      <circle cx="47" cy="33" r="1.6" fill="#4B3E33"/>
      <circle cx="42" cy="38" r="1.5" fill="#4B3E33"/>
      <circle cx="48" cy="25" r="1.2" fill="#4B3E33"/>`;
  })(),

  // === ของป่วนจากเฮียต้อม (6) ===
  durian: (() => {
    const base = `<path d="M8 40 L15 16 L24 22 L32 10 L40 22 L49 16 L56 40 L46 50 L18 50 Z" fill="#6F8C3D"/>`;
    return `${paperRim(base)}
      <path d="M8 40 L15 16 L24 22 L32 10 L40 22 L49 16 L56 40 L46 50 L18 50 Z" fill="#6F8C3D" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M17 40 Q23 22 38 25 Q49 29 46 43 Q32 48 17 40 Z" fill="#F5CA46" stroke="${INK}" stroke-width="2.1"/>
      <path d="M24 31 Q33 27 40 32" fill="none" stroke="#FFF2AE" stroke-width="2.5" stroke-linecap="round"/>`;
  })(),

  grass_jelly: (() => {
    const base = `<path d="M12 36 L16 54 L48 54 L52 36 Z" fill="#D9B78C"/><rect x="16" y="20" width="16" height="16" rx="2" fill="#2A2422"/><rect x="33" y="18" width="15" height="15" rx="2" fill="#2A2422"/>`;
    return `${paperRim(base)}
      <rect x="16" y="20" width="16" height="16" rx="2" transform="rotate(-8 24 28)" fill="#292321" stroke="${INK}" stroke-width="2"/>
      <rect x="33" y="17" width="16" height="16" rx="2" transform="rotate(10 41 25)" fill="#1F1A18" stroke="${INK}" stroke-width="2"/>
      <rect x="25" y="26" width="15" height="15" rx="2" fill="#352E2B" stroke="${INK}" stroke-width="2"/>
      <path d="M20 24 L25 23 M37 21 L43 22" stroke="#7A706B" stroke-width="2" stroke-linecap="round"/>
      <path d="M11 36 L16 54 L48 54 L53 36 Z" fill="#DFBE92" stroke="${INK}" stroke-width="2.3"/>
      <path d="M14 43 L50 43" stroke="#B89262" stroke-width="2"/>`;
  })(),

  instant_noodle: (() => {
    const base = `<rect x="8" y="16" width="38" height="34" rx="5" fill="#F0C75E"/><rect x="38" y="28" width="18" height="22" rx="2" fill="#C9382E"/>`;
    return `${paperRim(base)}
      <rect x="8" y="16" width="38" height="34" rx="5" fill="#F0C75E" stroke="${INK}" stroke-width="2.3"/>
      <path d="M13 24 Q17 20 21 24 T29 24 T37 24 T42 24 M13 33 Q17 29 21 33 T29 33 T37 33 T42 33 M13 42 Q17 38 21 42 T29 42 T37 42 T42 42" fill="none" stroke="#B88324" stroke-width="2.3" stroke-linecap="round"/>
      <rect x="38" y="28" width="18" height="24" rx="2" transform="rotate(8 47 40)" fill="#C9382E" stroke="${INK}" stroke-width="2"/>
      <path d="M43 37 L51 39 L44 43 Z" fill="#F7D147"/>`;
  })(),

  century_egg: (() => {
    const base = `<ellipse cx="32" cy="34" rx="20" ry="22" fill="#E8A4B4"/>`;
    return `${paperRim(base)}
      <ellipse cx="32" cy="34" rx="20" ry="22" fill="#E8A4B4" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="32" cy="34" rx="15" ry="17" fill="#3B2B26" stroke="${INK}" stroke-width="2"/>
      <ellipse cx="32" cy="37" rx="9" ry="10" fill="#52695A" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="32" cy="38" r="4.5" fill="#38473D"/>
      <path d="M22 25 Q24 21 28 21" fill="none" stroke="#8C7168" stroke-width="2" stroke-linecap="round"/>`;
  })(),

  pickled_mango: (() => {
    const base = `<path d="M12 40 Q14 14 36 14 Q48 16 44 36 Q38 52 18 50 Z" fill="#C4CC52"/><rect x="38" y="34" width="18" height="18" rx="3" fill="#D95338"/>`;
    return `${paperRim(base)}
      <path d="M12 40 Q14 14 36 14 Q48 16 44 36 Q38 52 18 50 Z" fill="#C8D154" stroke="${INK}" stroke-width="2.3"/>
      <path d="M20 34 Q24 22 36 22" fill="none" stroke="#E9F099" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="38" y="34" width="18" height="18" rx="3" transform="rotate(-6 47 43)" fill="#D95338" stroke="${INK}" stroke-width="2"/>
      <circle cx="44" cy="41" r="1.5" fill="${PAPER}"/><circle cx="50" cy="44" r="1.5" fill="${PAPER}"/><circle cx="46" cy="46" r="1.3" fill="#F7D147"/>`;
  })(),

  fermented_fish: (() => {
    const base = `<path d="M16 32 Q12 52 32 54 Q52 52 48 32 Z" fill="#8C5438"/><ellipse cx="32" cy="30" rx="16" ry="7" fill="#593524"/>`;
    return `${paperRim(base)}
      <path d="M16 30 Q12 52 32 54 Q52 52 48 30 Z" fill="#8C5438" stroke="${INK}" stroke-width="2.3"/>
      <ellipse cx="32" cy="30" rx="17" ry="7" fill="#A66848" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="32" cy="30" rx="12" ry="4.5" fill="#4A2B1D"/>
      <path d="M22 20 Q25 14 21 9 M32 18 Q35 12 31 7 M42 20 Q45 14 41 9" fill="none" stroke="#6F3C7C" stroke-width="2.2" stroke-linecap="round"/>`;
  })(),
};

export function getSvgSpriteDefs() {
  const ingredientMarkup = Object.entries(INGREDIENT_SYMBOLS)
    .map(([id, inner]) => `<symbol id="i-${id}" viewBox="0 0 64 64">${inner}</symbol>`)
    .join('\n');

  const extras = `
    <symbol id="s-bottle" viewBox="0 0 32 32">
      <rect x="12" y="3" width="8" height="5" rx="1" fill="#B8332A" stroke="${INK}" stroke-width="1.5"/>
      <path d="M12 8 L9 14 L9 28 L23 28 L23 14 L20 8 Z" fill="currentColor" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="11" y="16" width="10" height="7" fill="#F6EFE0"/>
    </symbol>
    <symbol id="s-lime" viewBox="0 0 32 32">
      <path d="M5 18 A11 11 0 0 0 27 18 Z" fill="#5DA148" stroke="${INK}" stroke-width="1.8"/>
      <path d="M8 18 A8 8 0 0 0 24 18 Z" fill="#D5E884"/>
      <path d="M16 18 L11 23 M16 18 L16 25 M16 18 L21 23" stroke="#5DA148" stroke-width="1.2"/>
    </symbol>
    <symbol id="fx-coriander" viewBox="0 0 36 36">
      <path d="M18 32 L18 18" stroke="#2B5B3B" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M18 20 C10 18 8 10 14 8 C16 12 18 4 22 8 C28 10 26 18 18 20 Z" fill="#4BA15C" stroke="${INK}" stroke-width="1.6"/>
    </symbol>
    <symbol id="hia-tom" viewBox="0 0 64 74">
      <rect width="64" height="74" fill="#F6EFE0"/>
      <!-- Soft cream paper-cut rim -->
      <path d="M9 74 L13 46 L51 46 L55 74 Z" fill="#FFFDF7"/>
      <path d="M12 31 Q9 14 23 11 Q32 8 41 11 Q55 14 52 31 Q51 48 32 48 Q13 48 12 31 Z" fill="#FFFDF7"/>
      <!-- Grandpa shoulders + white singlet + fold shadow -->
      <path d="M12 74 L16 49 L48 49 L52 74 Z" fill="#E5B58B"/>
      <path d="M16 74 L20 49 L27 49 Q32 57 37 49 L44 49 L48 74 Z" fill="${PAPER}"/>
      <path d="M32 55 Q36 53 37 49 L44 49 L48 74 L32 74 Z" fill="#EAE0CA" opacity="0.6"/>
      <!-- Red shoulder towel + cream stripes -->
      <path d="M38 48 L51 48 L49 74 L36 74 Z" fill="${RED_BRIGHT}"/>
      <path d="M44 48 L51 48 L49 74 L43 74 Z" fill="#9E251F" opacity="0.38"/>
      <path d="M38 66 H49 M38 70 H49" stroke="${CREAM}" stroke-width="1.6"/>
      <!-- Thick gold chain + mini medallion -->
      <path d="M22 50 Q32 61 42 50" fill="none" stroke="${GOLD_HI}" stroke-width="3.2" stroke-dasharray="3.4 1.1"/>
      <circle cx="32" cy="58.5" r="2.7" fill="${GOLD}"/>
      <!-- Wild salt-and-pepper silver side hair puffs (layered for clear contrast against cream rim) -->
      <path d="M12.5 29 Q9.5 18 20 14 L23 28 Z M51.5 29 Q54.5 18 44 14 L41 28 Z" fill="#ABA396"/>
      <!-- Weathered grandpa head + ears + paper-fold shadow -->
      <ellipse cx="16.5" cy="30.5" rx="3.2" ry="4.4" fill="#E5B58B"/>
      <ellipse cx="47.5" cy="30.5" rx="3.2" ry="4.4" fill="#CB9970"/>
      <path d="M17 29.5 C17 16.5 23 13.5 32 13.5 C41 13.5 47 16.5 47 29.5 C47 41.5 40 46 32 46 C24 46 17 41.5 17 29.5 Z" fill="#E5B58B"/>
      <path d="M35 14.5 C43 17.5 47 22.5 47 30.5 C47 40.5 40 46 33 46 C40 41 41 34 40 27 C40 21 38 16.5 35 14.5 Z" fill="#CA966B" opacity="0.46"/>
      <!-- Balding forehead sheen + subtle old-man forehead lines -->
      <path d="M24 17 Q30 14.5 36 16.5" fill="none" stroke="#FFF4DF" stroke-width="1.6" stroke-linecap="round" opacity="0.58"/>
      <path d="M24.5 19.6 Q32 18.4 39.5 19.6" fill="none" stroke="#B68056" stroke-width="1" stroke-linecap="round" opacity="0.65"/>
      <!-- Spiky silver-grey hair tufts on sides & crown -->
      <path d="M15 27 Q13 18 21 14 L23 21 Q18.5 22 17 28 Z M49 27 Q51 18 43 14 L41 21 Q45.5 22 47 28 Z" fill="#D5CFC3"/>
      <path d="M26 13.5 Q30 8.5 33.5 12.5 Q37.5 9 40 14 Q33 13 26 13.5 Z" fill="#CBC4B7"/>
      <!-- Cheeky asymmetric bushy silver eyebrows (left pressed down, right cocked high!) -->
      <path d="M19.5 25.4 Q24.5 23.6 29.5 26.2" fill="none" stroke="#B9B2A5" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M19.8 24.8 Q24.5 23.2 29.2 25.6" fill="none" stroke="#F0ECE2" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M34.8 24.4 Q40 18.6 45.4 22.2" fill="none" stroke="#B9B2A5" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M35.2 23.8 Q40 18.2 45 21.6" fill="none" stroke="#F0ECE2" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Smug half-lidded troll eyes peering OVER compact low gold glasses -->
      <ellipse cx="25.2" cy="28.2" rx="2.7" ry="2" fill="${PAPER}"/>
      <circle cx="26.1" cy="28.4" r="1.7" fill="${INK}"/>
      <path d="M21.8 27.1 H28.8" stroke="#BD8860" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="38.8" cy="27.2" rx="2.9" ry="2.3" fill="${PAPER}"/>
      <circle cx="39.6" cy="27.5" r="1.8" fill="${INK}"/>
      <path d="M35.4 25.4 Q39 24.6 42.4 25.6" fill="none" stroke="#BD8860" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Compact half-moon gold reading specs perched low on nose -->
      <ellipse cx="25.2" cy="33.2" rx="4.7" ry="3.3" fill="rgba(255,253,242,0.36)" stroke="#B88322" stroke-width="1.6"/>
      <ellipse cx="38.8" cy="33.2" rx="4.7" ry="3.3" fill="rgba(255,253,242,0.36)" stroke="#B88322" stroke-width="1.6"/>
      <path d="M29.9 32.8 Q32 31.6 34.1 32.8" fill="none" stroke="#B88322" stroke-width="1.5"/>
      <!-- Curled silver mustache + chin goatee -->
      <path d="M22.5 38.4 Q28 35.6 32 37.6 Q36 35.6 41.5 38.4 Q36.5 40 32 38.8 Q27.5 40 22.5 38.4 Z" fill="#CFC8BA"/>
      <path d="M29 44.4 Q32 48 35 44.4 Q32 45.6 29 44.4 Z" fill="#B8B0A2"/>
      <!-- Lopsided troll smirk + gleaming gold tooth + roasted bamboo toothpick -->
      <path d="M25.5 41 Q33.5 43.4 41.5 38" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <rect x="35.2" y="39.2" width="2.6" height="2.2" rx="0.6" fill="#F8CA3A"/>
      <line x1="40.2" y1="39.2" x2="53.5" y2="33.2" stroke="#B57522" stroke-width="2.1" stroke-linecap="round"/>
      <line x1="40.2" y1="39.2" x2="53.5" y2="33.2" stroke="#E8B85B" stroke-width="1" stroke-linecap="round"/>
    </symbol>
    <symbol id="rider-avatar" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="10" fill="#E3F0E6"/>
      <!-- Soft cream paper-cut rim (zero black outer strokes) -->
      <path d="M9 64 L14 42 L50 42 L55 64 Z" fill="${PAPER}"/>
      <path d="M13 28 Q14 7 32 7 Q50 7 51 28 Q49 46 32 46 Q15 46 13 28 Z" fill="${PAPER}"/>
      <!-- Green delivery jacket + fold shadow + bright yellow collar -->
      <path d="M12 64 L16 44 L48 44 L52 64 Z" fill="#357A4F"/>
      <path d="M32 44 L48 44 L52 64 L32 64 Z" fill="#255939" opacity="0.4"/>
      <path d="M23 44 L32 55 L41 44 Z" fill="#F7D147"/>
      <rect x="30.8" y="54" width="2.4" height="10" rx="1" fill="#E0B62D"/>
      <!-- Warm skin neck + head + paper-fold shadow -->
      <rect x="27" y="39" width="10" height="8" rx="3" fill="#DCA97F"/>
      <ellipse cx="17.5" cy="30" rx="2.6" ry="3.8" fill="#E8BA92"/>
      <ellipse cx="46.5" cy="30" rx="2.6" ry="3.8" fill="#CE9B72"/>
      <circle cx="32" cy="29.5" r="14" fill="#E8BA92"/>
      <path d="M34 15.8 A14 14 0 0 1 34 43.2 A10 14 0 0 0 34 15.8 Z" fill="#CA966B" opacity="0.42"/>
      <ellipse cx="23.5" cy="34" rx="2.5" ry="1.5" fill="#DC8E75" opacity="0.45"/>
      <ellipse cx="40.5" cy="34" rx="2.5" ry="1.5" fill="#DC8E75" opacity="0.45"/>
      <!-- Layered green rider cap + visor + gold speed patch -->
      <path d="M15.5 25.5 Q17.5 10 32 10 Q46.5 10 48.5 25.5 Z" fill="#357A4F"/>
      <path d="M21 24 Q24 12 32 12 Q38 12 40 24 Z" fill="#469362"/>
      <path d="M14 25 L50 25 L48.5 28.8 L15.5 28.8 Z" fill="#231A14"/>
      <polygon points="32,14 29.5,19 32.5,19 30.8,23 35,17.8 32,17.8" fill="#F7D147"/>
      <!-- Friendly eye + cheeky wink + grin -->
      <circle cx="26.5" cy="31.5" r="2.7" fill="${PAPER}"/>
      <circle cx="26.8" cy="31.6" r="1.7" fill="${INK}"/>
      <path d="M35.2 31.8 Q38 29.4 40.8 31.8" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M26.5 37 Q32 41.6 38.2 36.2" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
    </symbol>
    <symbol id="fx-stink" viewBox="0 0 48 24">
      <path d="M12 20 Q16 12 11 4 M24 21 Q28 11 23 3 M36 20 Q40 12 35 4" fill="none" stroke="#6F3C7C" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="8" cy="7" r="2" fill="${INK}"/><ellipse cx="6" cy="5" rx="2.5" ry="1.2" fill="#FFFDF7" stroke="${INK}" stroke-width="0.8"/>
      <circle cx="40" cy="6" r="2" fill="${INK}"/><ellipse cx="42" cy="4" rx="2.5" ry="1.2" fill="#FFFDF7" stroke="${INK}" stroke-width="0.8"/>
    </symbol>
    <symbol id="u-fridge_seal" viewBox="0 0 48 48">
      <rect x="8" y="6" width="32" height="36" rx="5" fill="#DCEFF7" stroke="${INK}" stroke-width="2.4"/>
      <rect x="12" y="10" width="24" height="28" rx="3" fill="none" stroke="#2B6E8C" stroke-width="3" stroke-dasharray="5 2"/>
      <path d="M24 14 L24 34 M16 19 L32 29 M32 19 L16 29" stroke="#2B6E8C" stroke-width="2.2" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-fridge_expand" viewBox="0 0 48 48">
      <rect x="8" y="6" width="32" height="36" rx="4" fill="#E3F0E6" stroke="${INK}" stroke-width="2.4"/>
      <path d="M12 17 H36 M12 25 H36 M12 33 H36" stroke="#357A4F" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="35" cy="12" r="6" fill="#F7D147" stroke="${INK}" stroke-width="1.8"/>
      <path d="M35 9 V15 M32 12 H38" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-fridge_freezer" viewBox="0 0 48 48">
      <rect x="8" y="10" width="32" height="28" rx="4" fill="#DCEFF7" stroke="${INK}" stroke-width="2.4"/>
      <path d="M12 16 Q18 22 24 16 Q30 22 36 16" fill="#FFFDF7" stroke="#2B6E8C" stroke-width="2"/>
      <path d="M24 18 V34 M17 22 L31 30 M31 22 L17 30" stroke="#2B6E8C" stroke-width="2.4" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-stove_wok" viewBox="0 0 48 48">
      <path d="M6 26 Q10 38 24 38 Q38 38 42 26 Z" fill="#3A3734" stroke="${INK}" stroke-width="2.4"/>
      <path d="M40 26 L46 21" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M15 24 Q18 14 23 20 Q26 10 30 19 Q34 14 34 24 Z" fill="#E87A35" stroke="${INK}" stroke-width="1.6"/>
    </symbol>
    <symbol id="u-stove_pot" viewBox="0 0 48 48">
      <rect x="10" y="16" width="28" height="22" rx="4" fill="#AEB8BA" stroke="${INK}" stroke-width="2.4"/>
      <path d="M6 20 H10 M38 20 H42" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M18 12 Q20 6 17 4 M24 11 Q26 5 23 3 M30 12 Q32 6 29 4" fill="none" stroke="#D96B27" stroke-width="2.2" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-stove_fryer" viewBox="0 0 48 48">
      <rect x="10" y="18" width="28" height="20" rx="3" fill="#EBB434" stroke="${INK}" stroke-width="2.4"/>
      <path d="M14 22 H34 M14 28 H34 M20 18 V36 M28 18 V36" stroke="#5E4D3E" stroke-width="1.6"/>
      <path d="M36 18 L44 10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-helper_blackbag" viewBox="0 0 48 48">
      <path d="M14 16 L10 38 Q10 42 24 42 Q38 42 38 38 L34 16 Z" fill="#363230" stroke="${INK}" stroke-width="2.4"/>
      <path d="M18 16 L16 8 L22 12 L24 7 L28 12 L32 8 L30 16 Z" fill="#4A4441" stroke="${INK}" stroke-width="2"/>
      <path d="M19 16 H29" stroke="#F7D147" stroke-width="2.5" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-helper_phone" viewBox="0 0 48 48">
      <rect x="14" y="6" width="20" height="36" rx="4" fill="#F6EFE0" stroke="${INK}" stroke-width="2.4"/>
      <rect x="17" y="11" width="14" height="22" rx="1.5" fill="#A8D5BA" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="24" cy="37" r="2" fill="${INK}"/>
      <path d="M20 20 L23 23 L29 17" fill="none" stroke="#1F5433" stroke-width="2.4" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-helper_hintboard" viewBox="0 0 48 48">
      <rect x="7" y="8" width="34" height="28" rx="3" fill="#B57B48" stroke="${INK}" stroke-width="2.4"/>
      <rect x="11" y="12" width="26" height="20" fill="#FCEBA6" stroke="${INK}" stroke-width="1.6"/>
      <path d="M15 18 H33 M15 24 H27" stroke="#87211A" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="24" cy="10" r="2.2" fill="#C93B32" stroke="${INK}" stroke-width="1.2"/>
    </symbol>
    <symbol id="u-front_sign" viewBox="0 0 48 48">
      <rect x="6" y="12" width="36" height="22" rx="4" fill="#B8332A" stroke="${INK}" stroke-width="2.4"/>
      <rect x="10" y="16" width="28" height="14" rx="2" fill="#FCEBA6"/>
      <path d="M15 23 H33" stroke="#B8332A" stroke-width="3" stroke-linecap="round"/>
      <path d="M14 12 L10 6 M34 12 L38 6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    </symbol>
    <symbol id="u-front_chairs" viewBox="0 0 48 48">
      <ellipse cx="16" cy="20" rx="8" ry="4" fill="#C93B32" stroke="${INK}" stroke-width="2.2"/>
      <path d="M11 23 L9 40 M21 23 L23 40 M10 33 H22" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="33" cy="22" rx="8" ry="4" fill="#D96B27" stroke="${INK}" stroke-width="2.2"/>
      <path d="M28 25 L26 40 M38 25 L40 40 M27 34 H39" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    </symbol>`;

  return `<svg style="display:none" aria-hidden="true"><defs>\n${ingredientMarkup}\n${extras}\n</defs></svg>`;
}

// ---------- 2. Customer Puppets (10 Canon Crossover Customers + Hia Tom, 4 Moods) ----------
// Crafted in authentic Paper-Cut Diorama style (no heavy black borders: layered cut-paper shapes,
// split-tone fold shading, cream paper cutout rim, blinking eyes, and wooden puppet stick).

function shadeHex(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function paperHeadBase(skin, extraBack = '') {
  const neckShade = shadeHex(skin, -24);
  const foldShade = shadeHex(skin, -18);
  return `
    ${extraBack}
    <rect x="66" y="96" width="18" height="22" rx="4" fill="${neckShade}"/>
    <ellipse cx="43" cy="70" rx="6" ry="8.5" fill="${skin}"/>
    <ellipse cx="107" cy="70" rx="6" ry="8.5" fill="${foldShade}"/>
    <path d="M44 70 C44 43 56 36 75 36 C94 36 106 43 106 70 C106 94 93 104 75 104 C57 104 44 94 44 70 Z" fill="${skin}"/>
    <path d="M84 38 C98 44 106 55 106 72 C106 92 94 103 77 104 C91 95 95 79 94 64 C93 52 89 43 84 38 Z" fill="${foldShade}" opacity="0.52"/>`;
}

function paperTorsoBase(shirtColor, collarMarkup = '', foldOpacity = 0.22) {
  const foldColor = shadeHex(shirtColor, -26);
  return `
    <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="${shirtColor}"/>
    <path d="M77 111 L96 111 C117 114 123 136 125 184 L77 184 Z" fill="${foldColor}" opacity="${foldOpacity}"/>
    ${collarMarkup}`;
}

function puppetStick() {
  return `<g class="puppet-stick"><rect x="71" y="172" width="8" height="16" fill="#8A6A48"/><rect x="71" y="172" width="3" height="16" fill="#A6865F"/></g>`;
}

function renderFaceOverlay(mood, opts = {}) {
  const { blush = false, blushColor = '#D88668', tired = false, mustache = '' } = opts;
  let s = '';

  if (blush && mood !== 'dead') {
    s += `<ellipse cx="54" cy="78" rx="6" ry="3.4" fill="${blushColor}" opacity="0.45"/>`;
    s += `<ellipse cx="96" cy="78" rx="6" ry="3.4" fill="${blushColor}" opacity="0.45"/>`;
  }
  if (tired && mood !== 'happy') {
    s += `<path d="M55 75 Q62 78.5 69 75 M81 75 Q88 78.5 95 75" fill="none" stroke="#8C6B57" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>`;
  }

  if (mood === 'dead') {
    s += `<path d="M57 63 L67 73 M67 63 L57 73 M83 63 L93 73 M93 63 L83 73" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    s += `<ellipse cx="75" cy="87" rx="8" ry="5.5" fill="#6F3C7C"/>`;
    s += `<path d="M113 44 Q118 52 113 56 Q108 52 113 44 Z" fill="#8FBEC8"/>`;
    s += `<path d="M36 46 Q40 38 35 32 M116 34 Q120 26 115 20" fill="none" stroke="#6F3C7C" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mood === 'happy') {
    s += `<path d="M55 68 Q62 59 69 68 M81 68 Q88 59 95 68" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    s += `<path d="M63 81 Q75 94 87 81 Z" fill="#C94A42"/>`;
    s += `<path d="M68 85 Q75 91 82 85 Z" fill="#F29E96"/>`;
    s += `<path d="M122 30 L125 37 L132 39 L125 41 L122 48 L119 41 L112 39 L119 37 Z" fill="${GOLD_HI}"/>`;
    s += `<path d="M26 42 L28 47 L33 49 L28 51 L26 56 L24 51 L19 49 L24 47 Z" fill="${GOLD}"/>`;
  } else if (mood === 'angry') {
    s += `<path d="M54 60 L69 65 M96 60 L81 65" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    s += `<g class="eyes"><circle cx="62" cy="69" r="3.2" fill="${INK}"/><circle cx="88" cy="69" r="3.2" fill="${INK}"/></g>`;
    s += `<path d="M64 87 Q75 78 86 87" fill="none" stroke="#87211A" stroke-width="2.8" stroke-linecap="round"/>`;
    s += `<path d="M112 42 L117 47 L122 42 M112 52 L117 47 L122 52" fill="none" stroke="${RED_BRIGHT}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else {
    s += `<g class="eyes"><circle cx="62" cy="68" r="3.4" fill="${INK}"/><circle cx="88" cy="68" r="3.4" fill="${INK}"/><circle cx="63.1" cy="66.7" r="1.1" fill="${PAPER}"/><circle cx="89.1" cy="66.7" r="1.1" fill="${PAPER}"/></g>`;
    s += `<path d="M56 59 Q62 57 68 59 M82 59 Q88 57 94 59" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>`;
    s += `<path d="M67 83 Q75 88 83 83" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`;
  }

  if (mustache) {
    s += `<path d="M62 79 Q75 72 88 79 Q82 82 75 80 Q68 82 62 79 Z" fill="${mustache}"/>`;
  }
  return s;
}

const PUPPETS = {
  // 1. ลุงชัย รปภ. กะดึก (หมวก รปภ. กรมท่าแถบทอง, ยูนิฟอร์ม #55627A, หนวดเทา, ไฟฉาย)
  lung_chai(mood) {
    const skin = skinForMood('#B57E57', mood);
    const rim = `
      <path d="M40 52 Q42 22 75 20 Q108 22 110 52 L116 58 L34 58 Z" fill="#3E485C"/>
      <ellipse cx="75" cy="70" rx="33" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#55627A"/>`;
    const collar = `
      <path d="M60 111 L75 129 L90 111 Z" fill="${CREAM}"/>
      <rect x="43" y="138" width="18" height="16" rx="2.5" fill="#3E485C"/>
      <rect x="89" y="138" width="18" height="16" rx="2.5" fill="#3E485C"/>
      <circle cx="98" cy="130" r="5" fill="${GOLD}"/>
      <rect x="34" y="111" width="16" height="5.5" rx="2" fill="#3E485C"/>
      <rect x="100" y="111" width="16" height="5.5" rx="2" fill="#3E485C"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#55627A', collar)}
      ${paperHeadBase(skin)}
      <path d="M43 56 Q45 22 75 20 Q105 22 107 56 Z" fill="#3E485C"/>
      <path d="M75 20 Q105 22 107 56 L75 56 Z" fill="#2E3748" opacity="0.5"/>
      <rect x="42" y="47" width="66" height="6.5" fill="${GOLD}"/>
      <path d="M35 55 Q75 49 115 55 L118 61 L32 61 Z" fill="#232833"/>
      <path d="M75 26 L78.5 33.5 L86 34.5 L80.5 39.5 L82 47 L75 43 L68 47 L69.5 39.5 L64 34.5 L71.5 33.5 Z" fill="${GOLD}"/>
      ${renderFaceOverlay(mood, { mustache: '#5C5A55' })}
      <g transform="translate(10,126) rotate(-10)">
        <polygon points="10,0 24,-18 -4,-18" fill="#F2CF6B" opacity="0.48"/>
        <rect x="2" y="0" width="16" height="7" rx="2" fill="${GOLD}"/>
        <rect x="4" y="7" width="12" height="32" rx="3" fill="#2D3442"/>
      </g>`;
  },

  // 2. พี่แจ็ค วินมอเตอร์ไซค์สายมู (หมวกกันน็อกเปิดหน้า #1F2A44 แปะยันต์, เสื้อกั๊กวินส้มเบอร์ 19, สายพระ, พวงกุญแจ)
  jack_win(mood) {
    const skin = skinForMood('#CC9A74', mood);
    const rim = `
      <path d="M36 78 Q36 22 75 22 Q114 22 114 78 Z" fill="#1F2A44"/>
      <ellipse cx="75" cy="70" rx="32" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#E07B39"/>`;
    const vest = `
      <path d="M25 184 C27 136 33 114 54 111 L65 111 L67 184 Z" fill="#E07B39"/>
      <path d="M85 111 L96 111 C117 114 123 136 125 184 L83 184 Z" fill="#CC6A2B"/>
      <rect x="27" y="164" width="40" height="6.5" fill="#F2D16B"/>
      <rect x="83" y="164" width="40" height="6.5" fill="#F2D16B"/>
      <rect x="38" y="134" width="24" height="18" rx="2.5" fill="${CREAM}"/>
      <text x="50" y="147" font-size="12" font-weight="700" text-anchor="middle" fill="${INK}" font-family="sans-serif">19</text>
      <path d="M62 111 Q75 131 88 111" fill="none" stroke="#5A4A3C" stroke-width="2"/>
      <rect x="71" y="124" width="8" height="11" rx="1.5" fill="${GOLD}"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#5D7A86', vest, 0.12)}
      ${paperHeadBase(skin)}
      <path d="M37 74 Q36 22 75 22 Q114 22 113 74 L105 69 Q104 41 75 41 Q46 41 45 69 Z" fill="#1F2A44"/>
      <path d="M75 22 Q114 22 113 74 L105 69 Q104 41 75 41 Z" fill="#151D30" opacity="0.55"/>
      <path d="M40 45 L110 45 L113 53 L37 53 Z" fill="#2F4066"/>
      <g transform="rotate(-10 92 34)">
        <rect x="85" y="25" width="14" height="17" rx="1.5" fill="${CREAM}"/>
        <path d="M88 31 H96 M88 36 H96 M92 28 V40" stroke="${RED}" stroke-width="1.5"/>
      </g>
      ${renderFaceOverlay(mood)}
      <g transform="translate(104,134)">
        <circle cx="14" cy="10" r="8" fill="none" stroke="${GOLD}" stroke-width="3"/>
        <rect x="11" y="17" width="6" height="18" rx="1.5" fill="#8F9496"/>
        <rect x="19" y="16" width="8" height="13" rx="2" fill="${RED}"/>
      </g>`;
  },

  // 3. น้องมายด์ นักศึกษา (ผมยาวดำกิ๊บโบว์แดง, เสื้อนิสิตขาว กระโปรงกรมท่า, ถือกล่องพัสดุ)
  mind(mood) {
    const skin = skinForMood('#F0CBB0', mood);
    const rim = `
      <path d="M36 74 Q38 28 75 28 Q112 28 114 74 L120 134 L30 134 Z" fill="#2E2420"/>
      <ellipse cx="75" cy="70" rx="32" ry="33" fill="${skin}"/>
      <path d="M27 184 C29 136 35 114 54 111 L96 111 C115 114 121 136 123 184 Z" fill="#F4F0E6"/>`;
    const hairBack = `<path d="M35 74 Q37 28 75 28 Q113 28 115 74 L120 138 L30 138 Z" fill="#2E2420"/>`;
    const uniform = `
      <path d="M58 111 L75 129 L92 111 Z" fill="#DED6C2"/>
      <circle cx="75" cy="136" r="2.2" fill="#8C7F6A"/><circle cx="75" cy="148" r="2.2" fill="#8C7F6A"/>
      <rect x="30" y="162" width="90" height="22" fill="#262B36"/>
      <rect x="68" y="159" width="14" height="8" rx="1.5" fill="${GOLD}"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${hairBack}
      ${paperTorsoBase('#F4F0E6', uniform, 0.14)}
      ${paperHeadBase(skin)}
      <path d="M43 64 Q48 34 75 35 Q102 34 107 64 Q94 49 75 50 Q56 49 43 64 Z" fill="#2E2420"/>
      <path d="M49 40 L59 31 L64 43 Z" fill="${RED}"/>
      <circle cx="57" cy="39" r="3" fill="#E26B63"/>
      ${renderFaceOverlay(mood, { blush: true, blushColor: '#E8A0A0' })}
      <g transform="translate(8,136) rotate(-6)">
        <rect width="36" height="28" rx="2.5" fill="#B98A56"/>
        <rect x="13" y="0" width="10" height="28" fill="#D9BD8A"/>
        <rect x="4" y="6" width="10" height="7" rx="1" fill="${CREAM}"/>
      </g>`;
  },

  // 4. ป้าต้อย แม่ค้าส้มตำ (ผมมวยกิ๊บแดง, เสื้อเขียว, ผ้ากันเปื้อนครีมกระเป๋าทอง, ไม่มีแว่น, ถือครกส้มตำ)
  pa_toi(mood) {
    const skin = skinForMood('#DAA47D', mood);
    const rim = `
      <circle cx="75" cy="24" r="16" fill="#33251F"/>
      <ellipse cx="75" cy="70" rx="33" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#4F8064"/>`;
    const apron = `
      <path d="M46 114 L104 114 L112 184 L38 184 Z" fill="${CREAM}"/>
      <path d="M75 114 L104 114 L112 184 L75 184 Z" fill="#E5DAC0" opacity="0.55"/>
      <rect x="57" y="144" width="36" height="24" rx="4" fill="#E2B04A"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      <circle cx="75" cy="24" r="16" fill="#33251F"/>
      <circle cx="90" cy="21" r="5.5" fill="#B8423A"/>
      ${paperTorsoBase('#4F8064', apron)}
      ${paperHeadBase(skin)}
      <path d="M42 64 Q48 34 75 36 Q102 34 108 64 Q94 49 75 49 Q56 49 42 64 Z" fill="#33251F"/>
      ${renderFaceOverlay(mood, { blush: true, blushColor: '#D88668' })}
      <g transform="translate(8,136)">
        <path d="M4 12 L32 12 L27 36 L9 36 Z" fill="#7A5235"/>
        <path d="M18 12 L32 12 L27 36 L18 36 Z" fill="#634027"/>
        <path d="M20 12 L30 -8" stroke="#A9794D" stroke-width="6" stroke-linecap="round"/>
      </g>`;
  },

  // 5. เสี่ยเป้ง รับเหมา (หัวเถิกมีผมข้าง, โปโลเหลืองทอง #E0C97A, สร้อยทองเส้นโต + พวงพระ 3 องค์, แฟ้มแดง)
  sia_peng(mood) {
    const skin = skinForMood('#CA976F', mood);
    const rim = `
      <ellipse cx="75" cy="68" rx="34" ry="34" fill="${skin}"/>
      <path d="M22 184 C24 134 32 112 54 110 L96 110 C118 112 126 134 128 184 Z" fill="#E0C97A"/>`;
    const polo = `
      <path d="M58 110 L75 130 L92 110 Z" fill="#F0DF9E"/>
      <path d="M75 130 L75 156" stroke="#B09348" stroke-width="2"/>
      <circle cx="75" cy="138" r="2.2" fill="#8C6E2A"/><circle cx="75" cy="148" r="2.2" fill="#8C6E2A"/>
      <path d="M48 112 Q75 148 102 112" fill="none" stroke="${GOLD_HI}" stroke-width="6.5" stroke-dasharray="6 2"/>
      <path d="M54 112 Q75 140 96 112" fill="none" stroke="#5A4A3C" stroke-width="1.8"/>
      <rect x="70" y="136" width="10" height="14" rx="2" fill="${GOLD}"/>
      <rect x="57" y="126" width="8" height="11" rx="1.5" transform="rotate(-16 61 131)" fill="${GOLD}"/>
      <rect x="85" y="126" width="8" height="11" rx="1.5" transform="rotate(16 89 131)" fill="${GOLD}"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#E0C97A', polo)}
      ${paperHeadBase(skin)}
      <path d="M42 66 Q41 50 50 47 L50 72 Z M108 66 Q109 50 100 47 L100 72 Z" fill="#2A2320"/>
      <path d="M58 45 Q68 39 80 41" fill="none" stroke="#FFF6DF" stroke-width="3.5" stroke-linecap="round" opacity="0.55"/>
      ${renderFaceOverlay(mood)}
      <g transform="translate(102,136) rotate(8)">
        <rect width="26" height="32" rx="2.5" fill="${RED}"/>
        <rect x="14" y="0" width="12" height="32" rx="2" fill="#6E1D1D" opacity="0.4"/>
        <rect x="5" y="6" width="16" height="5" fill="${GOLD}"/>
        <rect x="5" y="15" width="12" height="3" fill="${CREAM}"/>
      </g>`;
  },

  // 6. หมอต้น หมอเวรดึก (ผมน้ำตาลเข้ม, แว่นเหลี่ยม, ขอบตาดำ, เสื้อกาวน์ขาว+สครับฟ้า, หูฟังแพทย์, แก้วกาแฟ)
  dr_ton(mood) {
    const skin = skinForMood('#E9C3A0', mood);
    const rim = `
      <ellipse cx="75" cy="70" rx="33" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#F0EAD9"/>`;
    const coat = `
      <path d="M58 111 L75 148 L92 111 Z" fill="#7FB0BD"/>
      <path d="M54 111 Q52 146 68 152 M96 111 Q98 144 82 152" fill="none" stroke="#3F4D52" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="75" cy="153" r="6" fill="${GOLD}"/>
      <rect x="86" y="144" width="18" height="20" rx="2.5" fill="#E4DCC7"/>
      <rect x="92" y="138" width="4" height="10" fill="#4A6B5D"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#F0EAD9', coat, 0.14)}
      ${paperHeadBase(skin)}
      <path d="M43 64 Q45 33 75 34 Q105 33 107 64 L98 52 Q82 44 64 48 L48 56 Z" fill="#3A2A22"/>
      ${renderFaceOverlay(mood, { tired: true })}
      <rect x="49" y="60" width="21" height="14" rx="2.5" fill="rgba(255,255,255,0.22)" stroke="#3A2E28" stroke-width="2"/>
      <rect x="80" y="60" width="21" height="14" rx="2.5" fill="rgba(255,255,255,0.22)" stroke="#3A2E28" stroke-width="2"/>
      <line x1="70" y1="67" x2="80" y2="67" stroke="#3A2E28" stroke-width="2"/>
      <g transform="translate(10,136) rotate(-8)">
        <path d="M4 6 L24 6 L21 34 L7 34 Z" fill="${CREAM}"/>
        <rect x="2" y="2" width="24" height="6" rx="1.5" fill="${RED}"/>
        <rect x="5" y="16" width="18" height="8" fill="#8C6239"/>
      </g>`;
  },

  // 7. บีมเกมเมอร์ สตรีมเมอร์ (ผมม่วง #4B3A78, หูฟังเกมมิ่งสีเขียวอมฟ้า #2F8F88, ฮู้ดดี้ชมพูม่วง #C04A7D, จอยเกม)
  beam(mood) {
    const skin = skinForMood('#EFCAA9', mood);
    const rim = `
      <path d="M36 74 Q36 22 75 22 Q114 22 114 74" fill="none" stroke="#2F8F88" stroke-width="12"/>
      <rect x="30" y="56" width="14" height="26" rx="5" fill="#2F8F88"/>
      <rect x="106" y="56" width="14" height="26" rx="5" fill="#2F8F88"/>
      <ellipse cx="75" cy="70" rx="32" ry="33" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#C04A7D"/>`;
    const hoodie = `
      <path d="M52 111 Q75 130 98 111 L92 126 L58 126 Z" fill="#993660"/>
      <path d="M66 124 L65 148 M84 124 L85 148" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="48" y="156" width="54" height="22" rx="4" fill="#993660"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#C04A7D', hoodie)}
      <path d="M37 70 Q37 22 75 22 Q113 22 113 70" fill="none" stroke="#2F8F88" stroke-width="8" stroke-linecap="round"/>
      ${paperHeadBase(skin)}
      <path d="M43 64 Q45 34 75 34 Q105 34 107 64 L96 52 L85 60 L75 49 L64 60 L54 52 Z" fill="#4B3A78"/>
      <rect x="30" y="56" width="14" height="26" rx="5" fill="#2F8F88"/>
      <rect x="106" y="56" width="14" height="26" rx="5" fill="#236E68"/>
      ${renderFaceOverlay(mood)}
      <g transform="translate(8,144) rotate(-8)">
        <rect width="38" height="22" rx="9" fill="#39394A"/>
        <circle cx="11" cy="11" r="4" fill="${GOLD}"/>
        <circle cx="28" cy="11" r="4" fill="#B23A30"/>
      </g>`;
  },

  // 8. คุณก้อง แอดมินเพจแฉ (ผมสั้นดำสนิท, สูทเทาดำ #3A3632, ไทแดงเลือดหมู, ไมค์ติดปกเสื้อ + มือถือถ่ายแฉ)
  khun_kong(mood) {
    const skin = skinForMood('#DDB18C', mood);
    const rim = `
      <ellipse cx="75" cy="68" rx="33" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="#3A3632"/>`;
    const suit = `
      <path d="M60 111 L75 154 L90 111 Z" fill="${CREAM}"/>
      <path d="M71 118 L79 118 L81 150 L75 158 L69 150 Z" fill="${RED}"/>
      <path d="M56 111 L72 154 L48 134 L56 126 Z M94 111 L78 154 L102 134 L94 126 Z" fill="#292623"/>
      <rect x="51" y="132" width="10" height="13" rx="2" fill="${INK}"/>
      <circle cx="56" cy="136" r="2.2" fill="#D9453A"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${paperTorsoBase('#3A3632', suit)}
      ${paperHeadBase(skin)}
      <path d="M43 64 Q41 32 75 30 Q109 32 107 64 L100 50 L92 55 L84 46 L75 53 L66 46 L58 55 L50 50 Z" fill="#1A1514"/>
      ${renderFaceOverlay(mood)}
      <g transform="translate(106,130) rotate(10)">
        <rect width="22" height="36" rx="3" fill="${INK}"/>
        <rect x="3" y="4" width="16" height="24" fill="#7FB0BD"/>
        <circle cx="11" cy="10" r="3" fill="${RED_BRIGHT}"/>
      </g>`;
  },

  // 9. เจ๊แพม อินฟลูสายรีวิว (ผมลอนยาวสีชมพูพลัม #8C3B5E กิ๊บกลมทอง, ชุดชมพู #D96B8A, ไม้เซลฟี่ + มือถือไลฟ์)
  pam(mood) {
    const skin = skinForMood('#F2CEB0', mood);
    const rim = `
      <path d="M32 72 Q26 28 75 26 Q124 28 118 72 Q126 106 112 134 L38 134 Q24 106 32 72 Z" fill="#8C3B5E"/>
      <ellipse cx="75" cy="70" rx="32" ry="33" fill="${skin}"/>
      <path d="M27 184 C29 136 35 114 54 111 L96 111 C115 114 121 136 123 184 Z" fill="#D96B8A"/>`;
    const hairBack = `<path d="M32 72 Q26 28 75 26 Q124 28 118 72 Q126 106 112 134 L38 134 Q24 106 32 72 Z" fill="#8C3B5E"/>`;
    const dress = `
      <path d="M56 111 Q75 132 94 111 Z" fill="${CREAM}"/>
      <circle cx="75" cy="128" r="5" fill="${GOLD}"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      ${hairBack}
      ${paperTorsoBase('#D96B8A', dress)}
      ${paperHeadBase(skin)}
      <path d="M43 64 Q46 34 75 34 Q104 34 107 64 Q94 48 75 50 Q56 48 43 64 Z" fill="#8C3B5E"/>
      <circle cx="46" cy="48" r="6" fill="#E2B04A"/>
      <circle cx="104" cy="48" r="6" fill="#C99A3B"/>
      ${renderFaceOverlay(mood, { blush: true, blushColor: '#D96B8A' })}
      <g transform="translate(106,104)">
        <line x1="6" y1="68" x2="20" y2="24" stroke="#6F7D80" stroke-width="4" stroke-linecap="round"/>
        <rect x="11" y="4" width="18" height="28" rx="3" fill="${INK}"/>
        <rect x="14" y="8" width="12" height="18" fill="#9BC4CF"/>
        <path d="M20 -4 L22 1 M29 2 L34 0 M11 2 L6 0" stroke="${GOLD_HI}" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  },

  // 10. อาจารย์หมอดู ตำหนักแก้กรรม (ผมมวยดำรัดแถบทองปิ่นแดง, ชุดคลุมแดงเลือดหมูคอวีขอบทองกระดุมจีน 2 เม็ด, ไม่มีแว่น ไม่มีหนวด, ถือไพ่)
  oracle(mood) {
    const skin = skinForMood('#F0D5B3', mood);
    const rim = `
      <circle cx="75" cy="24" r="15" fill="#2A1E1B"/>
      <ellipse cx="75" cy="70" rx="33" ry="34" fill="${skin}"/>
      <path d="M25 184 C27 136 33 114 54 111 L96 111 C117 114 123 136 125 184 Z" fill="${RED}"/>`;
    const robe = `
      <path d="M56 111 L75 140 L94 111" fill="none" stroke="${GOLD}" stroke-width="4.5" stroke-linejoin="round"/>
      <rect x="72" y="150" width="14" height="3.8" rx="1.8" fill="${GOLD_HI}"/>
      <rect x="72" y="164" width="14" height="3.8" rx="1.8" fill="${GOLD_HI}"/>`;
    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      <circle cx="75" cy="24" r="15" fill="#2A1E1B"/>
      <rect x="55" y="22" width="40" height="4.8" rx="2.2" fill="${GOLD}"/>
      <circle cx="96" cy="24.4" r="4.8" fill="${RED_BRIGHT}"/>
      ${paperTorsoBase(RED, robe)}
      ${paperHeadBase(skin)}
      <path d="M42 64 Q46 34 75 36 Q104 34 108 64 Q92 50 75 51 Q58 50 42 64 Z" fill="#2A1E1B"/>
      ${renderFaceOverlay(mood, { blush: true, blushColor: '#C97A6D' })}
      <g transform="translate(12,124) rotate(-14)">
        <rect width="26" height="38" rx="2.5" fill="#6E1F1F"/>
        <path d="M13 8 L18 19 L13 30 L8 19 Z" fill="${GOLD}"/>
      </g>`;
  },

  // 11. ไอเฮียต้อม เจ้าของร้านตามสั่ง (ตัวชูโรงเกม: อาแปะคนแก่มาดกวนสุดขั้ว — ผมหงอกชี้ฟู, คิ้วขาวดกเลิกข้างเดียว, แว่นกลมทองตกดั้งมองข้ามกรอบ, หนวดขาวเคราแพะจิ๋ว, ฟันซี่ทอง + คาบไม้จิ้มฟัน, เสื้อกล้ามขาว, ผ้าขนหนูแดง, สร้อยทองเส้นโต, ป้าย -50% + ตะหลิวคู่ใจ)
  hia_tom(mood) {
    const skin = skinForMood('#E5B58B', mood);
    const lidShade = shadeHex(skin, -24);
    const wrinkleColor = mood === 'dead' ? '#7B8E6C' : '#B57F58';
    const hairDark = '#ACA496';
    const hairMain = '#D7D1C5';
    const hairHi = '#F2EFE6';
    const specGold = '#B6801E';
    const pickDark = '#B2721E';
    const pickHi = '#EBC066';

    const rim = `
      <path d="M33 64 Q29 33 50 31 Q64 20 82 25 Q98 21 104 33 Q121 37 117 64 L112 78 Q108 106 75 107 Q42 106 38 78 Z" fill="${skin}"/>
      <path d="M22 184 C24 135 31 113 54 110 L96 110 C119 113 126 135 128 184 Z" fill="${PAPER}"/>`;

    const singlet = `
      <!-- Wide-neck grandpa white singlet + fold shadow -->
      <path d="M35 184 L43 111 L56 111 Q75 135 94 111 L107 111 L115 184 Z" fill="${PAPER}"/>
      <path d="M75 126 Q85 122 94 111 L107 111 L115 184 L75 184 Z" fill="#EAE0CA" opacity="0.56"/>
      <path d="M56 111 Q75 135 94 111" fill="none" stroke="#DCD0B6" stroke-width="2.4"/>
      <!-- Iconic red shoulder towel with cream stripes -->
      <path d="M89 109 L119 110 L115 178 L85 178 Z" fill="${RED_BRIGHT}"/>
      <path d="M104 110 L119 110 L115 178 L101 178 Z" fill="#9E251F" opacity="0.42"/>
      <path d="M88 162 L115 162 M88 169 L115 169" stroke="${CREAM}" stroke-width="2.3"/>
      <!-- Chunky gold necklace + mini golden lucky coin/wok medallion -->
      <path d="M52 114 Q75 147 98 114" fill="none" stroke="${GOLD_HI}" stroke-width="6.4" stroke-dasharray="6.2 1.8"/>
      <circle cx="75" cy="140" r="6.8" fill="${GOLD}" />
      <circle cx="75" cy="140" r="4.2" fill="${GOLD_HI}"/>
      <rect x="73.2" y="138.2" width="3.6" height="3.6" rx="0.6" fill="#9E6E1E"/>`;

    const specs = (extraTransform = '') => `
      <g ${extraTransform}>
        <ellipse cx="60.5" cy="73" rx="9.4" ry="6.4" fill="rgba(255,252,238,0.36)" stroke="${specGold}" stroke-width="2.5"/>
        <ellipse cx="89.5" cy="73" rx="9.4" ry="6.4" fill="rgba(255,252,238,0.36)" stroke="${specGold}" stroke-width="2.5"/>
        <path d="M69.9 72.4 Q75 70.2 80.1 72.4" fill="none" stroke="${specGold}" stroke-width="2.3"/>
        <path d="M54.5 71 L58.5 68.5 M83.5 71 L87.5 68.5" stroke="#FFFDF7" stroke-width="1.6" stroke-linecap="round" opacity="0.78"/>
      </g>`;

    const bushyBrow = (d) => `
      <path d="${d}" fill="none" stroke="${hairDark}" stroke-width="6.8" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${hairHi}" stroke-width="4.2" stroke-linecap="round"/>`;

    const stacheAndGoatee = `
      <path d="M56 83.2 Q65 77.6 75 81.4 Q85 77.6 94 83.2 Q86 86.2 75 83.6 Q64 86.2 56 83.2 Z" fill="${hairDark}"/>
      <path d="M57.5 82.6 Q65 78.2 75 81.4 Q85 78.2 92.5 82.6 Q85 84.8 75 82.8 Q65 84.8 57.5 82.6 Z" fill="${hairHi}"/>
      <path d="M69.5 98 Q75 107 80.5 98 Q75 100.8 69.5 98 Z" fill="${hairDark}"/>
      <path d="M71.5 99 Q75 104.5 78.5 99 Q75 101 71.5 99 Z" fill="${hairHi}"/>`;

    // Custom cheeky old-man face & expressions (distinct per mood, paper-cut style)
    let face = `
      <!-- Forehead pate sheen + weathered wrinkles -->
      <path d="M59 42.5 Q71 38 84 40.5" fill="none" stroke="#FFF6E2" stroke-width="3" stroke-linecap="round" opacity="0.58"/>
      <path d="M56 47.5 Q75 45 94 47.5 M61 51.8 Q75 50 89 51.8" fill="none" stroke="${wrinkleColor}" stroke-width="1.5" stroke-linecap="round" opacity="0.62"/>
      <!-- Cheek / smile crease folds -->
      <path d="M50 78 Q53 84 57 88 M100 78 Q97 84 93 88" fill="none" stroke="${wrinkleColor}" stroke-width="1.6" stroke-linecap="round" opacity="0.52"/>`;

    if (mood !== 'dead') {
      face += `
        <ellipse cx="51" cy="79" rx="5.4" ry="3.1" fill="#D88668" opacity="0.44"/>
        <ellipse cx="99" cy="79" rx="5.4" ry="3.1" fill="#D88668" opacity="0.44"/>`;
    }

    if (mood === 'dead') {
      face += `
        ${bushyBrow('M49 59 Q59 54 69 57')}
        ${bushyBrow('M81 57 Q91 54 101 59')}
        <!-- Dizzy X eyes clearly visible above slipping glasses -->
        <path d="M55.5 60.5 L65.5 69.5 M65.5 60.5 L55.5 69.5 M84.5 60.5 L94.5 69.5 M94.5 60.5 L84.5 69.5" stroke="${INK}" stroke-width="2.9" stroke-linecap="round"/>
        ${specs('transform="translate(0,6) rotate(8 75 74)"')}
        <path d="M71.5 70.5 Q75 75.5 78.5 70.5" fill="none" stroke="${wrinkleColor}" stroke-width="2" stroke-linecap="round"/>
        <!-- Shocked open mouth + broken toothpick + soul puff -->
        <ellipse cx="75" cy="90.5" rx="8.5" ry="5.8" fill="#6F3C7C"/>
        ${stacheAndGoatee}
        <path d="M84 91 L97 96 L106 91.5" fill="none" stroke="${pickDark}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M84 91 L97 96 L106 91.5" fill="none" stroke="${pickHi}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M114 42 Q120 51 114 56 Q108 51 114 42 Z" fill="#8FBEC8"/>
        <path d="M34 44 Q39 35 33 28 M117 32 Q122 24 116 17" fill="none" stroke="#6F3C7C" stroke-width="2.3" stroke-linecap="round"/>`;
    } else if (mood === 'happy') {
      face += `
        <!-- Asymmetric raised bushy silver eyebrows (right cocked higher for sly cackle!) -->
        ${bushyBrow('M48 56 Q58 49 69 55')}
        ${bushyBrow('M81 53 Q92 42 103 50')}
        <!-- Sly laughing squint eyes + crow's feet clearly ABOVE glasses -->
        <path d="M53.5 63.5 Q60.5 56.5 67.5 63.5 M82.5 62 Q89.5 55 96.5 62" fill="none" stroke="${INK}" stroke-width="3.1" stroke-linecap="round"/>
        <path d="M47 62 L51 64 M48 66 L52 66 M103 61 L99 63 M102 65 L98 65" stroke="${wrinkleColor}" stroke-width="1.6" stroke-linecap="round"/>
        ${specs()}
        <path d="M71.5 70.5 Q75 75 78.5 70.5" fill="none" stroke="${wrinkleColor}" stroke-width="2" stroke-linecap="round"/>
        <!-- Wide cheeky cackling grin + gleaming GOLD TOOTH + rakish toothpick -->
        <path d="M59 84.5 Q75 101 92 83.5 Z" fill="#9E2A26"/>
        <path d="M62 85 Q75 89.2 89 84.2 L87 88.8 Q75 92.2 64 88.8 Z" fill="${PAPER}"/>
        <rect x="78.2" y="84.5" width="5.4" height="5.4" rx="1" fill="#F8CA3A"/>
        <path d="M68 93 Q75 97.5 83 92.5 Z" fill="#E88B82"/>
        ${stacheAndGoatee}
        <!-- Glint star right on his gold tooth + roasted bamboo toothpick -->
        <path d="M81 82.8 L81.8 85 L84 85.8 L81.8 86.6 L81 88.8 L80.2 86.6 L78 85.8 L80.2 85 Z" fill="#FFFDF7"/>
        <line x1="89.5" y1="86" x2="117" y2="75" stroke="${pickDark}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="89.5" y1="86" x2="117" y2="75" stroke="${pickHi}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M123 25 L126 32 L133 34 L126 36 L123 43 L120 36 L113 34 L120 32 Z" fill="${GOLD_HI}"/>
        <path d="M24 37 L26.5 42 L32 44 L26.5 46 L24 51 L21.5 46 L16 44 L21.5 42 Z" fill="${GOLD}"/>`;
    } else if (mood === 'angry') {
      face += `
        <!-- Steep furious bushy eyebrows -->
        ${bushyBrow('M48 52 L70 61')}
        ${bushyBrow('M102 52 L80 61')}
        <!-- One HUGE glaring eye + one twitching squint eye (peak grumpy troll!) -->
        <g class="eyes">
          <circle cx="60.5" cy="64" r="5" fill="${PAPER}"/><circle cx="61.5" cy="64.2" r="2.6" fill="${INK}"/>
          <ellipse cx="89.5" cy="64" rx="4.4" ry="2.2" fill="${PAPER}"/><circle cx="89.5" cy="64.2" r="2" fill="${INK}"/>
          <path d="M83 61.5 H96" stroke="${lidShade}" stroke-width="2.8" stroke-linecap="round"/>
        </g>
        ${specs('transform="rotate(-8 75 73)"')}
        <path d="M71.5 70.5 Q75 75 78.5 70.5" fill="none" stroke="${wrinkleColor}" stroke-width="2" stroke-linecap="round"/>
        <!-- Shouting mouth with gold tooth + flying toothpick + temple anger vein -->
        <path d="M61 92 Q75 80 89 92 Q75 96.5 61 92 Z" fill="#87211A"/>
        <rect x="78" y="86.5" width="4.8" height="4" rx="0.8" fill="#F8CA3A"/>
        ${stacheAndGoatee}
        <line x1="92" y1="89" x2="116" y2="96" stroke="${pickDark}" stroke-width="3" stroke-linecap="round"/>
        <line x1="92" y1="89" x2="116" y2="96" stroke="${pickHi}" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M111 38 L116 43 L121 38 M111 48 L116 43 L121 48" fill="none" stroke="${RED_BRIGHT}" stroke-width="2.6" stroke-linecap="round"/>`;
    } else {
      // 'normal' — ULTIMATE CHEEKY OLD-MAN TROLL STARE OVER COMPACT GOLD GLASSES!
      face += `
        <!-- Left bushy brow pressed low, right brow cocked SKY-HIGH! -->
        ${bushyBrow('M48 57.5 Q59 54 69.5 59.5')}
        ${bushyBrow('M81 54 Q91.5 41 103 49.5')}
        <!-- Half-lidded smug side-eye clearly peering OVER the glasses! -->
        <g class="eyes">
          <ellipse cx="60.5" cy="63.2" rx="5.2" ry="3.4" fill="${PAPER}"/>
          <circle cx="62.6" cy="63.6" r="2.7" fill="${INK}"/>
          <circle cx="61.7" cy="62.5" r="0.95" fill="${PAPER}"/>
          <path d="M54 60.8 L67.2 61.6" stroke="${lidShade}" stroke-width="3.6" stroke-linecap="round"/>
          <ellipse cx="89.5" cy="61.8" rx="5.4" ry="4.1" fill="${PAPER}"/>
          <circle cx="91.4" cy="62.4" r="2.8" fill="${INK}"/>
          <circle cx="90.5" cy="61.2" r="0.95" fill="${PAPER}"/>
          <path d="M83 58.6 Q89.5 57.2 96 58.8" fill="none" stroke="${lidShade}" stroke-width="2.6" stroke-linecap="round"/>
        </g>
        <!-- Crow's feet -->
        <path d="M47 64 L51 65 M48 67.5 L52 67.5 M103 61.5 L99 63.5" stroke="${wrinkleColor}" stroke-width="1.6" stroke-linecap="round"/>
        ${specs()}
        <path d="M71.5 70.5 Q75 75.5 78.5 70.5" fill="none" stroke="${wrinkleColor}" stroke-width="2" stroke-linecap="round"/>
        <!-- Dramatic lopsided cheeky smirk + gleaming gold tooth + roasted bamboo toothpick -->
        <path d="M61 88.5 Q77 93.8 93.5 82.8" fill="none" stroke="${INK}" stroke-width="2.9" stroke-linecap="round"/>
        <path d="M90.5 81.4 Q94.5 82.2 95 85.4" fill="none" stroke="${wrinkleColor}" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="81" y="85.2" width="4.6" height="3.8" rx="0.8" fill="#F8CA3A"/>
        ${stacheAndGoatee}
        <line x1="90.5" y1="85.2" x2="117.5" y2="73.5" stroke="${pickDark}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="90.5" y1="85.2" x2="117.5" y2="73.5" stroke="${pickHi}" stroke-width="1.5" stroke-linecap="round"/>`;
    }

    // Wild layered salt-and-pepper silver hair tufts (contrasts cleanly against cream rim!)
    const hairBack = `
      <path d="M33 66 Q26 42 45 34 L52 64 Z M117 66 Q124 42 105 34 L98 64 Z" fill="${hairDark}"/>`;
    const hairFront = mood === 'dead'
      ? `<path d="M35 67 Q27 43 45 35 L49 54 Q43 56 41 68 Z M115 67 Q123 43 105 35 L101 54 Q107 56 109 68 Z" fill="${hairMain}"/>
         <path d="M54 37 Q58 20 68 32 Q75 17 82 32 Q92 21 96 37 Q76 34 54 37 Z" fill="${hairMain}"/>
         <path d="M58 35 Q62 24 68 32 Q75 21 82 32 Q88 25 92 35 Z" fill="${hairHi}"/>`
      : `<path d="M36 66 Q30 44 47 36 L51 54 Q45 57 42 69 Z M114 66 Q120 44 103 36 L99 54 Q105 57 108 69 Z" fill="${hairMain}"/>
         <path d="M37 61 Q34 46 46 39 L48 48 Q42 52 40 62 Z M113 61 Q116 46 104 39 L102 48 Q108 52 110 62 Z" fill="${hairHi}"/>
         <path d="M61 36.5 Q67 23 75 33 Q83 24 90 36.5 Q76 34.5 61 36.5 Z" fill="${hairMain}"/>
         <path d="M64 35.5 Q68 26.5 75 33 Q82 27.5 87 35.5 Z" fill="${hairHi}"/>
         <path d="M40 62 L46 60 L45 73 L41 72 Z M110 62 L104 60 L105 73 L109 72 Z" fill="${hairDark}"/>`;

    return `
      ${puppetStick()}
      <g stroke="${PAPER}" stroke-width="7" stroke-linejoin="round">${rim}</g>
      <!-- Iron wok spatula tucked heroically behind right shoulder -->
      <g transform="translate(112,92) rotate(16)">
        <path d="M9 18 L9 68" stroke="#6F4A2D" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M2 0 L16 0 L18 17 Q9 22 0 17 Z" fill="#8C9496"/>
        <path d="M9 0 L16 0 L18 17 Q13 20 9 20 Z" fill="#6D7578" opacity="0.55"/>
        <path d="M4 4 H14" stroke="#E5ECEE" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      ${hairBack}
      ${paperTorsoBase(skin, singlet, 0.14)}
      ${paperHeadBase(skin)}
      ${hairFront}
      ${face}
      <!-- Signature yellow -50% clearance sticker held cheekily on left -->
      <g transform="translate(7,134) rotate(-13)">
        <rect x="-1.5" y="-1.5" width="38" height="26" rx="3.5" fill="${PAPER}"/>
        <rect width="35" height="23" rx="2.5" fill="#F7D147"/>
        <rect x="2" y="2" width="31" height="19" rx="1.5" fill="none" stroke="${RED}" stroke-width="1.2" stroke-dasharray="3 2"/>
        <text x="17.5" y="15.5" font-size="11.5" font-weight="700" text-anchor="middle" fill="${RED}" font-family="sans-serif">-50%</text>
      </g>`;
  },
};

export function renderCustomerPuppet(id, mood = 'normal') {
  const safeMood = ['normal', 'happy', 'angry', 'dead'].includes(mood) ? mood : 'normal';
  const drawer = PUPPETS[id] || PUPPETS.lung_chai;
  return `<svg viewBox="0 0 150 190" width="100%" height="100%" aria-hidden="true">${drawer(safeMood)}</svg>`;
}

// ---------- 2b. Title Hero, Stall Diorama Backdrop & 4-Panel Comic Art ----------

export function renderTitleHero(mood = 'normal') {
  const safeMood = ['normal', 'happy', 'angry', 'dead'].includes(mood) ? mood : 'normal';
  const hiaHero = PUPPETS.hia_tom(safeMood);
  return `<svg viewBox="0 0 320 176" width="100%" height="100%" aria-hidden="true">
    <!-- Alley silhouette behind (Nosy Landlord dorm + Paper Oracle shrine) -->
    <g opacity="0.88">
      <rect x="10" y="34" width="82" height="122" fill="#5D483A"/>
      <polygon points="6,36 51,14 96,36" fill="#6E1D1D"/>
      <rect x="22" y="48" width="17" height="20" fill="#F2CF6B" opacity="0.85"/>
      <rect x="52" y="48" width="17" height="20" fill="#BCD9D6" opacity="0.7"/>
      <rect x="22" y="82" width="17" height="20" fill="#BCD9D6" opacity="0.6"/>
      <rect x="52" y="82" width="17" height="20" fill="#F2CF6B" opacity="0.85"/>
      <!-- Oracle tent corner on right -->
      <rect x="230" y="48" width="80" height="108" fill="#4A3224"/>
      <polygon points="224,52 270,24 316,52" fill="#8B2626"/>
      <circle cx="270" cy="78" r="11" fill="#F2CF6B" opacity="0.8"/>
    </g>
    <!-- Hia Tom Stall Frame (tall open window so Hia Tom owns the whole center stage) -->
    <rect x="62" y="24" width="196" height="136" rx="4" fill="#F4ECD8"/>
    <rect x="70" y="32" width="180" height="120" fill="#E9DEC2"/>
    <!-- Warm spotlight paper starburst behind the star of the game -->
    <g opacity="0.52" fill="#FCEBA6">
      <polygon points="160,82 110,34 134,34"/>
      <polygon points="160,82 148,34 172,34"/>
      <polygon points="160,82 186,34 210,34"/>
      <polygon points="160,82 238,56 244,78"/>
      <polygon points="160,82 82,56 76,78"/>
    </g>
    <!-- Hanging wall menu strips -->
    <rect x="75" y="42" width="12" height="32" fill="#FCEBA6" transform="rotate(-3 81 58)"/>
    <rect x="232" y="44" width="12" height="30" fill="#FADBD2" transform="rotate(3 238 59)"/>
    <!-- Hia Tom FRONT & CENTER: full silver hair, cocked brow, gold chain, red towel & -50% tag all clearly visible! -->
    <defs>
      <clipPath id="title-hia-clip"><rect x="70" y="28" width="180" height="118"/></clipPath>
    </defs>
    <g clip-path="url(#title-hia-clip)">
      <g transform="translate(103,14) scale(0.76)">${hiaHero}</g>
    </g>
    <!-- Striped Street-Food Awning (raised cleanly above Hia Tom's head) -->
    <path d="M52 4 L268 4 L276 29 L44 29 Z" fill="#B8332A"/>
    <path d="M70 4 L92 4 L88 29 L64 29 Z M114 4 L136 4 L134 29 L110 29 Z M162 4 L184 4 L184 29 L160 29 Z M208 4 L230 4 L234 29 L210 29 Z" fill="#F6EFE0"/>
    <rect x="44" y="27" width="232" height="4.5" fill="#E8B238"/>
    <!-- Counter + Compact Sizzling Wok Foreground (cleanly clears Hia Tom's -50% tag & gold medallion) -->
    <rect x="50" y="144" width="220" height="26" rx="4" fill="#7A5235"/>
    <rect x="50" y="140" width="220" height="7" rx="2" fill="#C9B88F"/>
    <!-- Flames + Wok -->
    <path d="M134 144 Q148 124 164 141 Q180 122 194 144 Z" fill="#D96B27"/>
    <path d="M145 144 Q156 131 164 141 Q172 131 183 144 Z" fill="#F8D24A"/>
    <path d="M126 134 Q134 156 164 156 Q194 156 202 134 Z" fill="#32302E"/>
    <ellipse cx="164" cy="134" rx="38" ry="8" fill="#4B4845"/>
    <rect x="199" y="130" width="24" height="6.5" rx="3" transform="rotate(-12 199 130)" fill="#5C3B24"/>
    <!-- Floating flying ingredients (flanking Hia Tom cleanly on outer sides) -->
    <use href="#i-shrimp" x="74" y="88" width="24" height="24"/>
    <use href="#i-basil" x="222" y="82" width="23" height="23"/>
    <use href="#i-chili" x="80" y="54" width="20" height="20"/>
  </svg>`;
}

export function renderStallBackdrop(opts = {}) {
  const { hasSign = false, hasChairs = false, isNight = false } = opts;
  const skyFill = isNight ? '#2B2438' : '#CFE0D8';
  const winGlow = isNight ? '#F2CF6B' : '#9EC2C0';
  return `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
    <!-- Warm tiled alley wall -->
    <rect width="400" height="220" fill="#EDE1C8"/>
    <path d="M0 55 H400 M0 110 H400 M0 165 H400 M80 0 V220 M160 0 V220 M240 0 V220 M320 0 V220" stroke="#DDD0B4" stroke-width="1.2"/>
    <!-- Alley window looking out to Dorm & Oracle Shrine next door -->
    <rect x="196" y="42" width="186" height="122" rx="4" fill="${skyFill}"/>
    <path d="M210 164 V76 L246 58 L282 76 V164 Z" fill="#5D483A"/>
    <rect x="220" y="90" width="16" height="18" fill="${winGlow}" opacity="0.8"/>
    <rect x="252" y="90" width="16" height="18" fill="#6E5A4C"/>
    <rect x="220" y="122" width="16" height="18" fill="${winGlow}" opacity="0.8"/>
    <!-- Neighboring Oracle Shrine canopy on far right -->
    <polygon points="300,98 340,74 378,98" fill="#8B2626"/>
    <rect x="306" y="98" width="66" height="66" fill="#4A2F22"/>
    <circle cx="339" cy="118" r="9" fill="#F2CF6B" opacity="0.78"/>
    <!-- Window frame + peeking alley black cat -->
    <rect x="196" y="42" width="186" height="122" fill="none" stroke="#6E4A30" stroke-width="6"/>
    <line x1="289" y1="42" x2="289" y2="164" stroke="#6E4A30" stroke-width="4"/>
    <g transform="translate(206,136)">
      <path d="M4 28 Q6 10 16 10 Q26 10 28 28 Z" fill="#231A14"/>
      <polygon points="6,13 9,3 14,11" fill="#231A14"/>
      <polygon points="18,11 23,3 26,13" fill="#231A14"/>
      <circle cx="13" cy="17" r="1.7" fill="#F7D147"/><circle cx="20" cy="17" r="1.7" fill="#F7D147"/>
    </g>
    <!-- Hanging wooden menu strips on left wall -->
    <rect x="18" y="48" width="70" height="44" rx="3" fill="#7A5235"/>
    <rect x="24" y="54" width="58" height="32" fill="#F6EFE0"/>
    <path d="M30 63 H76 M30 71 H68 M30 79 H58" stroke="#8B2626" stroke-width="2.5" stroke-linecap="round"/>
    <!-- Striped Awning at very top -->
    <path d="M0 0 H400 V24 Q380 34 360 24 Q340 34 320 24 Q300 34 280 24 Q260 34 240 24 Q220 34 200 24 Q180 34 160 24 Q140 34 120 24 Q100 34 80 24 Q60 34 40 24 Q20 34 0 24 Z" fill="#B8332A"/>
    <path d="M20 0 H48 V26 Q34 32 20 26 Z M76 0 H104 V26 Q90 32 76 26 Z M132 0 H160 V26 Q146 32 132 26 Z M188 0 H216 V26 Q202 32 188 26 Z M244 0 H272 V26 Q258 32 244 26 Z M300 0 H328 V26 Q314 32 300 26 Z M356 0 H384 V26 Q370 32 356 26 Z" fill="#F4ECD8"/>
    <!-- Swinging Warm Light Bulb -->
    <g class="bulb-swing">
      <line x1="254" y1="22" x2="254" y2="56" stroke="#3A2A1F" stroke-width="2.2"/>
      <circle cx="254" cy="64" r="14" fill="#FCEBA6" opacity="0.35"/>
      <circle cx="254" cy="63" r="6" fill="#F7D147"/>
    </g>
    <!-- Upgraded Front Sign (optional) -->
    ${hasSign ? `<g transform="translate(114,34)">
      <rect width="72" height="22" rx="4" fill="#B8332A"/>
      <rect x="4" y="4" width="64" height="14" rx="2" fill="#FCEBA6"/>
      <path d="M12 11 H60" stroke="#B8332A" stroke-width="3" stroke-linecap="round"/>
    </g>` : ''}
    <!-- Stainless / Wood Stall Counter Lip -->
    <rect x="0" y="182" width="400" height="38" fill="#8C6239"/>
    <rect x="0" y="176" width="400" height="8" fill="#C9B88F"/>
    <!-- Upgraded Red Plastic Stools (optional) -->
    ${hasChairs ? `<g transform="translate(216,172)">
      <ellipse cx="14" cy="6" rx="11" ry="4" fill="#C93B32"/>
      <path d="M8 9 L6 28 M20 9 L22 28" stroke="#9E251F" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="40" cy="8" rx="11" ry="4" fill="#D96B27"/>
      <path d="M34 11 L32 28 M46 11 L48 28" stroke="#A54B14" stroke-width="3" stroke-linecap="round"/>
    </g>` : ''}
  </svg>`;
}

export function renderComicPanelSvg(panelNum) {
  const n = Number(panelNum) || 1;

  // Panel 1: Tiny alley shophouse next to Paper Oracle shrine + ฿300 cash bundle + cheeky grandpa Hia Tom
  if (n === 1) {
    return `<svg viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <!-- Layered warm morning alley sky -->
      <rect width="180" height="240" fill="#CFE2D8"/>
      <rect y="64" width="180" height="80" fill="#E3EDE2" opacity="0.72"/>
      <rect y="114" width="180" height="78" fill="#F5E7C6" opacity="0.62"/>
      <!-- Soft paper-cut morning clouds -->
      <path d="M18 46 Q26 36 38 40 Q48 34 56 44 Q64 44 64 52 L16 52 Z" fill="#FFFDF7" opacity="0.88"/>
      <path d="M116 38 Q126 28 138 34 Q148 30 156 42 L112 42 Z" fill="#FFFDF7" opacity="0.82"/>
      <!-- Alley power wires -->
      <path d="M0 32 Q90 52 180 28 M0 40 Q90 60 180 36" fill="none" stroke="#5A4B3E" stroke-width="1" opacity="0.45"/>
      <!-- Left neighbor: Nosy Landlord dorm silhouette -->
      <g opacity="0.9">
        <rect x="0" y="54" width="44" height="140" fill="#6B5342"/>
        <polygon points="-4,56 22,38 48,56" fill="#7A2420"/>
        <rect x="8" y="68" width="12" height="14" rx="1" fill="#F2CF6B"/>
        <rect x="25" y="68" width="12" height="14" rx="1" fill="#B6D3CF"/>
        <rect x="8" y="92" width="12" height="14" rx="1" fill="#B6D3CF"/>
        <rect x="25" y="92" width="12" height="14" rx="1" fill="#F2CF6B"/>
      </g>
      <!-- Right neighbor: Paper Oracle crimson shrine + glowing lantern + incense -->
      <g opacity="0.94">
        <rect x="132" y="68" width="48" height="126" fill="#4E3325"/>
        <polygon points="126,72 156,48 186,72" fill="#8B2626"/>
        <path d="M126 72 H184" stroke="#E8B238" stroke-width="3"/>
        <circle cx="155" cy="94" r="10" fill="#F2CF6B" opacity="0.88"/>
        <path d="M155 72 V84" stroke="#231A14" stroke-width="1.6"/>
        <path d="M142 62 Q145 55 141 49 M168 60 Q171 53 167 47" fill="none" stroke="#FFFDF7" stroke-width="1.4" opacity="0.55" stroke-linecap="round"/>
      </g>
      <!-- Warm alley sidewalk ground -->
      <rect y="186" width="180" height="54" fill="#BCA98D"/>
      <rect y="186" width="180" height="5" fill="#9E8B70"/>
      <!-- Tiny Thai Street-Food Shophouse Stall (center-left hero building) -->
      <g>
        <rect x="22" y="76" width="112" height="114" rx="3" fill="#F4ECD8"/>
        <rect x="28" y="84" width="100" height="98" fill="#E8DCC0"/>
        <!-- Subtle tiled kitchen interior -->
        <path d="M28 108 H128 M28 132 H128 M28 156 H128 M53 84 V182 M78 84 V182 M103 84 V182" stroke="#D9CAA9" stroke-width="1"/>
        <!-- Hanging paper menu strips & warm lightbulb inside stall -->
        <rect x="34" y="94" width="11" height="26" fill="#FCEBA6" transform="rotate(-3 39 107)"/>
        <rect x="49" y="95" width="11" height="24" fill="#FADBD2" transform="rotate(2 54 107)"/>
        <rect x="64" y="94" width="11" height="25" fill="#FCEBA6" transform="rotate(-1 69 106)"/>
        <line x1="88" y1="84" x2="88" y2="104" stroke="#3A2A1F" stroke-width="1.6"/>
        <circle cx="88" cy="108" r="10" fill="#FCEBA6" opacity="0.45"/>
        <circle cx="88" cy="108" r="4.2" fill="#F7D147"/>
        <!-- Wooden folding shutter & shopfront counter -->
        <rect x="28" y="148" width="100" height="42" fill="#7D5536"/>
        <rect x="26" y="144" width="104" height="7" rx="1.5" fill="#C9B88F"/>
        <path d="M44 152 V188 M60 152 V188 M76 152 V188" stroke="#614026" stroke-width="1.5"/>
        <!-- Striped red-and-cream scalloped awning -->
        <path d="M18 58 L138 58 L143 84 Q133 90 123 84 Q113 90 103 84 Q93 90 83 84 Q73 90 63 84 Q53 90 43 84 Q33 90 23 84 L13 84 Z" fill="#B8332A"/>
        <path d="M30 58 H45 L42 85 Q34 89 27 85 Z M60 58 H75 L74 85 Q67 89 59 85 Z M90 58 H105 L106 85 Q99 89 91 85 Z M118 58 H132 L135 85 Q128 89 120 85 Z" fill="#F6EFE0"/>
        <rect x="14" y="81" width="128" height="4.2" fill="#E8B238"/>
        <!-- Crooked paper "เซ้ง!" tape sign on awning -->
        <g transform="translate(24,42) rotate(-7)">
          <rect width="38" height="19" rx="2" fill="#FCEBA6"/>
          <rect x="12" y="-3" width="14" height="5" fill="#E6D5A0" opacity="0.85"/>
          <text x="19" y="13.5" font-size="10.5" font-weight="800" text-anchor="middle" fill="#8B2626" font-family="sans-serif">เซ้ง!</text>
        </g>
        <!-- Tiny red plastic stool + peeking alley black cat -->
        <g transform="translate(86,174)">
          <ellipse cx="11" cy="4" rx="9" ry="3.5" fill="#C93B32"/>
          <path d="M6 6 L4 22 M16 6 L18 22 M5 15 H17" stroke="#9E251F" stroke-width="2.4" stroke-linecap="round"/>
        </g>
        <g transform="translate(22,172)">
          <path d="M2 20 Q4 7 11 7 Q18 7 20 20 Z" fill="#231A14"/>
          <polygon points="4,9 6,2 10,8" fill="#231A14"/>
          <polygon points="12,8 16,2 18,9" fill="#231A14"/>
          <circle cx="8.5" cy="12" r="1.4" fill="#F7D147"/><circle cx="13.5" cy="12" r="1.4" fill="#F7D147"/>
        </g>
      </g>
      <!-- Cheeky grandpa Hia Tom grinning smugly as he hands over the stall -->
      <g transform="translate(77,92) scale(0.61)">${PUPPETS.hia_tom('happy')}</g>
      <!-- Foreground ฿300 Cash Bundle + Stacked Gold Coins (paper-cut pop!) -->
      <g transform="translate(20,148)">
        <!-- Crisp cream paper sticker rim -->
        <rect x="-2" y="6" width="66" height="36" rx="6" transform="rotate(-7 31 24)" fill="#FFFDF7"/>
        <!-- Back fanned banknote -->
        <rect x="3" y="4" width="60" height="30" rx="4" transform="rotate(6 33 19)" fill="#35664C"/>
        <!-- Front crisp Thai banknote -->
        <g transform="rotate(-7 31 24)">
          <rect x="0" y="8" width="62" height="32" rx="4" fill="#467E5F"/>
          <rect x="4" y="12" width="54" height="24" rx="2.5" fill="none" stroke="#9FD1B4" stroke-width="1.3" stroke-dasharray="3 2"/>
          <rect x="24" y="8" width="12" height="32" fill="#FCEBA6" opacity="0.9"/>
          <text x="31" y="29" font-size="14.5" font-weight="800" text-anchor="middle" fill="#231A14" font-family="sans-serif">฿300</text>
        </g>
        <!-- Stacked gleaming 10-baht gold coins -->
        <g transform="translate(50,36)">
          <ellipse cx="10" cy="12" rx="10" ry="5" fill="#C98A14"/>
          <ellipse cx="10" cy="9" rx="10" ry="5" fill="#F2C94C"/>
          <ellipse cx="10" cy="6" rx="10" ry="5" fill="#C98A14"/>
          <ellipse cx="10" cy="3" rx="10" ry="5" fill="#F7D96B"/>
          <ellipse cx="10" cy="3" rx="6" ry="2.6" fill="none" stroke="#B7791F" stroke-width="1.1"/>
        </g>
        <g transform="translate(30,43)">
          <ellipse cx="9" cy="7" rx="9" ry="4.4" fill="#C98A14"/>
          <ellipse cx="9" cy="4" rx="9" ry="4.4" fill="#F2C94C"/>
          <ellipse cx="9" cy="4" rx="5.2" ry="2.2" fill="none" stroke="#B7791F" stroke-width="1"/>
        </g>
      </g>
    </svg>`;
  }

  // Panel 2: Battered open vintage fridge packed with REAL 3-color ingredients + stink fumes + cheeky Hia Tom peeking
  if (n === 2) {
    return `<svg viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <!-- Warm vintage kitchen tiled wall -->
      <rect width="180" height="240" fill="#E8DEC7"/>
      <path d="M0 40 H180 M0 80 H180 M0 120 H180 M0 160 H180 M0 200 H180 M36 0 V240 M72 0 V240 M108 0 V240 M144 0 V240" stroke="#D9CCB0" stroke-width="1.1"/>
      <!-- Wooden kitchen floor strip -->
      <rect y="200" width="180" height="40" fill="#8C6239"/>
      <rect y="198" width="180" height="5" fill="#C9B88F"/>
      <!-- Chilly pale-cyan fridge light beam spilling into kitchen -->
      <polygon points="34,42 132,42 178,214 6,214" fill="#DDF4EE" opacity="0.45"/>
      <!-- Swung-open vintage fridge door on far left with bottle rack -->
      <g>
        <path d="M4 34 L28 42 L28 198 L4 210 Z" fill="#7D9C91"/>
        <path d="M9 44 L24 49 L24 192 L9 200 Z" fill="#EDF4F1"/>
        <rect x="11" y="76" width="12" height="18" rx="2" fill="#C93B32"/>
        <rect x="12" y="114" width="11" height="22" rx="2" fill="#D98B27"/>
        <rect x="12" y="154" width="11" height="18" rx="2" fill="#467E5F"/>
        <path d="M10 94 L24 96 M10 136 L24 138 M10 172 L24 174" stroke="#9BB3AA" stroke-width="2.6"/>
      </g>
      <!-- Battered Retro Mint-Green Fridge Cabinet -->
      <g>
        <rect x="26" y="30" width="112" height="176" rx="10" fill="#8BA99E"/>
        <rect x="126" y="30" width="12" height="176" rx="4" fill="#6A897E" opacity="0.55"/>
        <!-- Subtle vintage rust/scuff patches on old fridge -->
        <ellipse cx="128" cy="184" rx="7" ry="4" fill="#A86B3D" opacity="0.42"/>
        <ellipse cx="38" cy="36" rx="8" ry="3" fill="#A86B3D" opacity="0.32"/>
        <!-- Fridge inner cavity -->
        <rect x="34" y="40" width="96" height="156" rx="5" fill="#F2F8F5"/>
        <!-- Shelf 1: FRESH GREEN (Shrimp + Basil + Egg) -->
        <rect x="37" y="44" width="90" height="44" rx="4" fill="#E3F0E6" stroke="#357A4F" stroke-width="1.8"/>
        <use href="#i-shrimp" x="40" y="49" width="32" height="32"/>
        <use href="#i-basil" x="68" y="48" width="32" height="32"/>
        <use href="#i-egg" x="95" y="51" width="28" height="28"/>
        <circle cx="44" cy="51" r="4.5" fill="#357A4F"/>
        <path d="M119 47 L120.5 50.5 L124 52 L120.5 53.5 L119 57 L117.5 53.5 L114 52 L117.5 50.5 Z" fill="#357A4F"/>
        <!-- Shelf 2: YELLOW-TAG WARNING (Pork + Canned Fish + big -50% sticker!) -->
        <rect x="37" y="94" width="90" height="44" rx="4" fill="#FDF2D0" stroke="#C98A14" stroke-width="1.8"/>
        <use href="#i-pork" x="40" y="100" width="34" height="34"/>
        <use href="#i-canned_fish" x="72" y="100" width="34" height="34"/>
        <circle cx="44" cy="101" r="4.5" fill="#C98A14"/>
        <g transform="translate(92,98) rotate(10)">
          <rect width="32" height="18" rx="2.5" fill="#F7D147" stroke="#B8332A" stroke-width="1.2"/>
          <text x="16" y="13" font-size="9.5" font-weight="800" text-anchor="middle" fill="#B8332A" font-family="sans-serif">-50%</text>
        </g>
        <!-- Shelf 3: PURPLE SPOILED / CHAOS (Durian + Century Egg + Fermented Fish + Stink Flies!) -->
        <rect x="37" y="144" width="90" height="48" rx="4" fill="#EFE2F2" stroke="#6F3C7C" stroke-width="1.8"/>
        <use href="#i-durian" x="40" y="152" width="32" height="32"/>
        <use href="#i-century_egg" x="68" y="152" width="30" height="30"/>
        <use href="#i-fermented_fish" x="93" y="152" width="32" height="32"/>
        <circle cx="44" cy="151" r="4.5" fill="#6F3C7C"/>
        <!-- Wavy purple stink clouds & flies rising out of bottom shelf -->
        <use href="#fx-stink" x="44" y="134" width="56" height="28"/>
        <path d="M56 154 Q62 138 54 126 M84 156 Q90 140 82 128" fill="none" stroke="#6F3C7C" stroke-width="2" opacity="0.65" stroke-linecap="round"/>
        <!-- Glass shelf dividers -->
        <rect x="34" y="89" width="96" height="3.5" rx="1.5" fill="#A5BDB4"/>
        <rect x="34" y="139" width="96" height="3.5" rx="1.5" fill="#A5BDB4"/>
        <!-- Crooked yellow Hia Tom sticky note taped to top of fridge -->
        <g transform="translate(90,19) rotate(6)">
          <rect width="42" height="24" rx="2" fill="#FCEBA6" stroke="#C9AE52" stroke-width="1.2"/>
          <rect x="13" y="-3" width="16" height="5" fill="#E8D8A6" opacity="0.9"/>
          <path d="M7 9 H35 M7 15 H28" stroke="#8B2626" stroke-width="1.8" stroke-linecap="round"/>
        </g>
      </g>
      <!-- Cheeky grandpa Hia Tom leaning in from right edge peering over his glasses! -->
      <g transform="translate(80,118) scale(0.56)">${PUPPETS.hia_tom('normal')}</g>
    </svg>`;
  }

  // Panel 3: Bustling alley queue of regulars (Lung Chai, Pa Toi, Paper Oracle) with food-craving bubbles
  if (n === 3) {
    return `<svg viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <!-- Warm golden alley backdrop -->
      <rect width="180" height="240" fill="#EFE2C6"/>
      <path d="M0 58 H180 M0 98 H180 M0 138 H180 M0 178 H180 M45 0 V240 M90 0 V240 M135 0 V240" stroke="#E0D1B1" stroke-width="1.1"/>
      <!-- Warm sunlit alley window showing dorm & shrine behind -->
      <rect x="22" y="48" width="136" height="86" rx="4" fill="#D5E3DC"/>
      <rect x="30" y="66" width="48" height="68" fill="#6B5342" opacity="0.65"/>
      <rect x="38" y="76" width="11" height="13" fill="#F2CF6B" opacity="0.85"/>
      <rect x="55" y="76" width="11" height="13" fill="#F2CF6B" opacity="0.85"/>
      <polygon points="94,82 124,62 154,82" fill="#8B2626" opacity="0.72"/>
      <rect x="100" y="82" width="48" height="52" fill="#4E3325" opacity="0.65"/>
      <circle cx="124" cy="98" r="8" fill="#F2CF6B" opacity="0.82"/>
      <rect x="22" y="48" width="136" height="86" rx="4" fill="none" stroke="#7A5235" stroke-width="4.5"/>
      <!-- Overhead striped red-cream stall awning + warm hanging lightbulb -->
      <path d="M0 0 H180 V32 Q165 40 150 32 Q135 40 120 32 Q105 40 90 32 Q75 40 60 32 Q45 40 30 32 Q15 40 0 32 Z" fill="#B8332A"/>
      <path d="M16 0 H36 V34 Q26 38 16 34 Z M56 0 H76 V34 Q66 38 56 34 Z M96 0 H116 V34 Q106 38 96 34 Z M136 0 H156 V34 Q146 38 136 34 Z" fill="#F6EFE0"/>
      <line x1="90" y1="30" x2="90" y2="54" stroke="#3A2A1F" stroke-width="1.8"/>
      <circle cx="90" cy="59" r="11" fill="#FCEBA6" opacity="0.45"/>
      <circle cx="90" cy="59" r="4.5" fill="#F7D147"/>
      <!-- Craving thought-bubbles above the regulars -->
      <g>
        <ellipse cx="42" cy="70" rx="18" ry="14" fill="#FFFDF7" stroke="#C6B28B" stroke-width="1.6"/>
        <circle cx="44" cy="88" r="3" fill="#FFFDF7"/>
        <use href="#i-chili" x="31" y="59" width="22" height="22"/>

        <ellipse cx="90" cy="64" rx="19" ry="14.5" fill="#FFFDF7" stroke="#C6B28B" stroke-width="1.6"/>
        <circle cx="90" cy="83" r="3" fill="#FFFDF7"/>
        <use href="#i-shrimp" x="78" y="52" width="24" height="24"/>

        <ellipse cx="138" cy="70" rx="18" ry="14" fill="#FFFDF7" stroke="#C6B28B" stroke-width="1.6"/>
        <circle cx="136" cy="88" r="3" fill="#FFFDF7"/>
        <use href="#i-basil" x="127" y="59" width="22" height="22"/>
      </g>
      <!-- 3 Fan-Favorite Alley Neighbors Queuing Up! -->
      <g transform="translate(8,96) scale(0.5)">${PUPPETS.lung_chai('normal')}</g>
      <g transform="translate(100,96) scale(0.5)">${PUPPETS.oracle('happy')}</g>
      <g transform="translate(51,92) scale(0.53)">${PUPPETS.pa_toi('happy')}</g>
      <!-- Foreground Wooden Stall Counter + Mini Seasoning Caddy -->
      <rect y="182" width="180" height="58" fill="#7D5536"/>
      <rect y="177" width="180" height="8" fill="#C9B88F"/>
      <path d="M0 198 H180 M0 214 H180" stroke="#664328" stroke-width="1.4" opacity="0.55"/>
      <!-- Mini condiment caddy on counter -->
      <g transform="translate(126,162)">
        <rect x="2" y="10" width="28" height="12" rx="2" fill="#AEB8BA"/>
        <rect x="6" y="1" width="6" height="11" rx="1.5" fill="#8C4822"/>
        <rect x="14" y="3" width="6" height="9" rx="1.5" fill="#C93B32"/>
        <rect x="22" y="2" width="6" height="10" rx="1.5" fill="#F6EFE0"/>
      </g>
    </svg>`;
  }

  // Panel 4: Blazing wok toss with real flying ingredients + ??? secret recipe note + 5-star gold badge
  return `<svg viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
    <!-- Dramatic dark night-kitchen wood + blazing firelight radial glow -->
    <rect width="180" height="240" fill="#2E1E16"/>
    <circle cx="90" cy="148" r="96" fill="#6E2D16" opacity="0.55"/>
    <circle cx="90" cy="154" r="64" fill="#A64319" opacity="0.45"/>
    <!-- Floating golden embers -->
    <circle cx="34" cy="96" r="2.2" fill="#F8D24A" opacity="0.8"/>
    <circle cx="148" cy="108" r="2.6" fill="#F8D24A" opacity="0.75"/>
    <circle cx="122" cy="72" r="1.8" fill="#E87A35" opacity="0.85"/>
    <circle cx="56" cy="120" r="2" fill="#F8D24A" opacity="0.7"/>
    <!-- Taped yellow mystery recipe note "???" (top-left) -->
    <g transform="translate(22,34) rotate(-8)">
      <rect x="-2" y="-2" width="52" height="38" rx="4" fill="#FFFDF7" opacity="0.2"/>
      <rect width="48" height="34" rx="3" fill="#FCEBA6"/>
      <rect x="16" y="-4" width="16" height="7" fill="#E8D8A6" opacity="0.9"/>
      <text x="24" y="24" font-size="16" font-weight="800" text-anchor="middle" fill="#8B2626" font-family="sans-serif">???</text>
    </g>
    <!-- Golden 5-Star Seal Badge (top-right, safely inside narrow mobile frame) -->
    <g transform="translate(130,54) rotate(9)">
      <circle r="18" fill="#FFFDF7"/>
      <circle r="15.5" fill="#B8332A"/>
      <circle r="12.2" fill="none" stroke="#F8D24A" stroke-width="1.3" stroke-dasharray="2.5 2"/>
      <path d="M0 -8.5 L2.5 -2.6 L9 -2.1 L4 2.1 L5.5 8.4 L0 5 L-5.5 8.4 L-4 2.1 L-9 -2.1 L-2.5 -2.6 Z" fill="#F8D24A"/>
    </g>
    <!-- Dynamic wok-toss swish arcs + REAL flying street-food ingredients! -->
    <path d="M44 138 Q48 84 92 76 M136 136 Q132 92 100 86" fill="none" stroke="#FCEBA6" stroke-width="2" stroke-dasharray="5 4" opacity="0.58" stroke-linecap="round"/>
    <use href="#i-shrimp" x="48" y="74" width="34" height="34"/>
    <use href="#i-basil" x="92" y="68" width="34" height="34"/>
    <use href="#i-chili" x="70" y="100" width="30" height="30"/>
    <use href="#i-egg" x="110" y="100" width="28" height="28"/>
    <!-- Roaring 3-layer Paper-Cut Flames leaping high around the wok -->
    <path d="M26 188 Q38 112 64 146 Q90 96 116 146 Q142 112 154 188 Z" fill="#C93B26"/>
    <path d="M38 188 Q52 128 74 154 Q90 116 108 154 Q128 128 142 188 Z" fill="#E87A2B"/>
    <path d="M54 188 Q70 144 90 162 Q110 144 126 188 Z" fill="#F8D24A"/>
    <!-- Classic Iron Wok Tilted Mid-Toss -->
    <g transform="rotate(-7 88 158)">
      <path d="M34 150 Q44 188 88 188 Q132 188 142 150 Z" fill="#2A2826"/>
      <path d="M88 150 L142 150 Q132 188 88 188 Z" fill="#1D1B1A" opacity="0.45"/>
      <ellipse cx="88" cy="150" rx="54" ry="13" fill="#474440"/>
      <ellipse cx="88" cy="151" rx="44" ry="8.5" fill="#322F2C"/>
      <!-- Wooden wok handle -->
      <rect x="136" y="144" width="24" height="8.5" rx="4" transform="rotate(-14 136 144)" fill="#7A4F2D"/>
      <rect x="136" y="144" width="8" height="8.5" rx="2" transform="rotate(-14 136 144)" fill="#8C9496"/>
    </g>
    <!-- Stove burner ring & iron grate below -->
    <rect x="20" y="196" width="140" height="10" rx="3" fill="#4A4541"/>
    <rect x="46" y="186" width="10" height="12" rx="2" fill="#383431"/>
    <rect x="124" y="186" width="10" height="12" rx="2" fill="#383431"/>
    <rect y="206" width="180" height="34" fill="#21150F"/>
  </svg>`;
}

// ---------- 3. Cooked Thai Street-Food Ingredient & Plating System ----------
// Transforms raw fridge ingredients into authentic cooked Thai street food
// in Layered Paper-Cut Diorama style (no heavy comic outlines, no raw packages).

function hasId(items, id) {
  return items.some((it) => it.id === id);
}

function getSaucePalette(method, items, aura, seasonings = {}) {
  if (aura === 'spoil') {
    return {
      pool: '#6F4E7C',
      mid: '#866394',
      hi: '#A3C476',
      oil: '#99B86A',
      char: '#473052',
    };
  }
  if (aura === 'bad') {
    return {
      pool: '#5B4030',
      mid: '#755642',
      hi: '#9A7C64',
      oil: '#6B4E3B',
      char: '#36251B',
    };
  }

  const hasChili = hasId(items, 'chili') || hasSeasoning(seasonings, 'chilipowder');
  const hasCanned = hasId(items, 'canned_fish');
  const hasTomYum = hasId(items, 'tomyum_herb');
  const hasBasil = hasId(items, 'basil');
  const hasYardlong = hasId(items, 'yardlong');
  const hasShrimp = hasId(items, 'shrimp');
  const hasChicken = hasId(items, 'chicken');

  if (method === 'boil') {
    if (hasCanned) {
      return { pool: '#C23526', mid: '#D94B38', hi: '#F58E6B', oil: '#E85E33', char: '#8F2117' };
    }
    if (hasTomYum && hasChicken && !hasShrimp) {
      // ต้มแซ่บไก่: spicy clear amber-red Isaan broth
      return { pool: '#C45F27', mid: '#D97B3A', hi: '#F5B56C', oil: '#D94322', char: '#8C3B14' };
    }
    if (hasTomYum || hasChili) {
      // ต้มยำกุ้ง / ทะเลรวม: rich fiery red-orange Tom Yum
      return { pool: '#CF4620', mid: '#E36B2D', hi: '#F7AD5E', oil: '#C22B16', char: '#912A10' };
    }
    // แกงจืด: crystal clear warm golden broth
    return { pool: '#D9B664', mid: '#E8CB7E', hi: '#FAF0C5', oil: '#F2DE9B', char: '#B89342' };
  }

  // Stir-fry sauce glaze
  if (hasCanned) {
    return { pool: '#BD3426', mid: '#D44835', hi: '#F28B6B', oil: '#E35B36', char: '#871E15' };
  }
  if (hasYardlong && hasChili) {
    // ผัดพริกเผา: rich crimson-orange chili paste glaze
    return { pool: '#B5381E', mid: '#CF4E29', hi: '#F08A54', oil: '#D9421E', char: '#7D2010' };
  }
  if (hasId(items, 'cabbage') && !hasCanned && !hasBasil && !hasYardlong) {
    // กะหล่ำปลีผัดน้ำปลา: light translucent golden-amber fish sauce glaze
    return { pool: '#C48A3B', mid: '#D9A554', hi: '#F5D593', oil: '#D49842', char: '#8C5418', light: true };
  }
  if (hasBasil || hasTomYum || hasChili) {
    // กะเพรา / ผัดฉ่า: caramelized chili-garlic dark amber glaze
    return { pool: '#994321', mid: '#B5572B', hi: '#DE854E', oil: '#C94422', char: '#632812' };
  }
  // ผัดคะน้า / กะหล่ำปลี / เต้าหู้ / โหระพา: glossy savory oyster-soy glaze
  return { pool: '#875329', mid: '#A36B38', hi: '#D49E62', oil: '#BA7D3E', char: '#573316' };
}

function tintCooked(hex, aura, itemState) {
  if (aura === 'spoil' || itemState === 'spoil') return mixHex(hex, '#7B6985', 0.48);
  if (aura === 'bad') return mixHex(hex, '#4B372A', 0.34);
  return hex;
}

// Draws a single ingredient in its AUTHENTIC COOKED FORM centered around (cx, cy)
function renderCookedIngredient(item, method, cx, cy, scale, aura, variant = 0, extra = {}) {
  const id = item.id;
  const st = item.state || 'fresh';
  const c = (hex) => tintCooked(hex, aura, st);
  const rot = variant === 0 ? 0 : (variant % 2 === 0 ? 7 : -8);
  let inner = '';

  switch (id) {
    case 'pork': {
      if (method === 'boil') {
        // หมูสับปั้นก้อนในแกงจืด (3 tender poached pork balls)
        const base = c('#DFC2A8');
        const shade = c('#C2A085');
        const hi = c('#F2DEC9');
        inner = `
          <circle cx="-11" cy="2" r="7.5" fill="${shade}"/><circle cx="-12" cy="1" r="6.5" fill="${base}"/><circle cx="-14" cy="-1.5" r="2" fill="${hi}"/>
          <circle cx="9" cy="-2" r="7" fill="${shade}"/><circle cx="8" cy="-3" r="6" fill="${base}"/><circle cx="6" cy="-5" r="1.8" fill="${hi}"/>
          <circle cx="1" cy="8" r="6.8" fill="${shade}"/><circle cx="0" cy="7" r="5.8" fill="${base}"/><circle cx="-2" cy="5" r="1.7" fill="${hi}"/>`;
      } else if (extra.inOmelet) {
        // หมูสับสุกแทรกอยู่ในเนื้อไข่เจียวฟูสีทอง (bite-sized savory pork bits baked INTO omelet)
        const m1 = c('#965030');
        const m2 = c('#B56B44');
        const m3 = c('#73381E');
        const eggKiss = c('#F7D25C');
        inner = `
          <circle cx="-18" cy="-2" r="3.4" fill="${m1}"/><circle cx="-10" cy="-7" r="3.8" fill="${m2}"/>
          <circle cx="2" cy="-8" r="3.5" fill="${m1}"/><circle cx="14" cy="-5" r="3.6" fill="${m2}"/>
          <circle cx="-14" cy="5" r="3.7" fill="${m2}"/><circle cx="-3" cy="1" r="4" fill="${m1}"/>
          <circle cx="9" cy="3" r="3.8" fill="${m3}"/><circle cx="19" cy="2" r="3.2" fill="${m1}"/>
          <circle cx="-6" cy="9" r="3.3" fill="${m3}"/><circle cx="6" cy="9" r="3.4" fill="${m2}"/>
          <path d="M-15 -4 Q-9 -2 -5 -5 M4 0 Q10 2 14 -1 M-8 7 Q-2 6 3 8" fill="none" stroke="${eggKiss}" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>`;
      } else {
        // หมูสับผัดสุกพูนฉ่ำซอส (organic heaped caramelized minced pork crumbles — NO flat oval!)
        const m1 = c('#965030');
        const m2 = c('#B56B44');
        const m3 = c('#70361C');
        const hi = c('#DE9A6E');
        inner = `
          <path d="M-22 3 C-23 -6 -12 -11 0 -10 C13 -11 24 -5 22 4 C20 12 7 14 -4 13 C-16 13 -21 9 -22 3 Z" fill="${m3}"/>
          <circle cx="-16" cy="2" r="5.6" fill="${m1}"/><circle cx="-9" cy="-5" r="6.2" fill="${m2}"/>
          <circle cx="2" cy="-6" r="6.4" fill="${m1}"/><circle cx="13" cy="-3" r="5.8" fill="${m2}"/>
          <circle cx="17" cy="4" r="5" fill="${m1}"/><circle cx="-12" cy="7" r="5.4" fill="${m2}"/>
          <circle cx="-2" cy="6" r="6.2" fill="${m1}"/><circle cx="9" cy="7" r="5.5" fill="${m2}"/>
          <circle cx="-3" cy="-1" r="5.2" fill="${m2}"/><circle cx="7" cy="1" r="5" fill="${m1}"/>
          <circle cx="-10" cy="-7" r="2.1" fill="${hi}"/><circle cx="3" cy="-7" r="2.2" fill="${hi}"/>
          <circle cx="14" cy="-3" r="1.9" fill="${hi}"/><circle cx="-1" cy="3" r="2.2" fill="${hi}"/>
          <circle cx="10" cy="6" r="1.8" fill="${hi}"/><circle cx="-14" cy="4" r="1.7" fill="${hi}"/>`;
      }
      break;
    }

    case 'pork_slice': {
      // หมูชิ้นผัดซอส / หมูกระเทียมทอดกรอบ / หมูชิ้นลวก
      const isFry = method === 'fry';
      const isBoil = method === 'boil';
      const body = c(isBoil ? '#DEC0A8' : (isFry ? '#BF6F30' : '#B8744E'));
      const edge = c(isBoil ? '#BD9C82' : (isFry ? '#8C4818' : '#8A4E30'));
      const sheen = c(isBoil ? '#F2DFCE' : (isFry ? '#E6A155' : '#DDA07B'));
      inner = `
        <path d="M-20 4 Q-16 -7 -4 -6 Q4 -5 2 4 Q-6 10 -20 4 Z" fill="${edge}"/>
        <path d="M-18 2 Q-14 -6 -4 -5 Q3 -4 0 3 Q-7 8 -18 2 Z" fill="${body}"/>
        <path d="M-6 -6 Q4 -12 16 -5 Q22 0 15 7 Q4 9 -4 2 Z" fill="${edge}"/>
        <path d="M-4 -5 Q5 -10 14 -4 Q19 0 13 5 Q4 7 -3 1 Z" fill="${body}"/>
        <path d="M-8 6 Q2 1 12 6 Q16 11 4 13 Q-6 13 -8 6 Z" fill="${body}"/>
        <path d="M-13 -1 Q-8 -4 -2 -2 M2 -5 Q8 -7 13 -2 M-2 8 Q4 6 9 8" fill="none" stroke="${sheen}" stroke-width="2" stroke-linecap="round"/>`;
      break;
    }

    case 'chicken': {
      // ไก่ผัด / ไก่ทอดกระเทียมสีทองกรอบ / ไก่ต้มแซ่บ
      const isFry = method === 'fry';
      const isBoil = method === 'boil';
      const base = c(isBoil ? '#EAD2B2' : (isFry ? '#D68427' : '#D9A26A'));
      const dark = c(isBoil ? '#CCA982' : (isFry ? '#9E5512' : '#B07640'));
      const hi = c(isBoil ? '#FAF0DC' : (isFry ? '#F5C26B' : '#F2CCA0'));
      inner = `
        <path d="M-19 3 C-19 -6 -8 -9 0 -4 C5 0 2 9 -7 10 C-15 11 -19 8 -19 3 Z" fill="${dark}"/>
        <path d="M-17 1 C-17 -6 -8 -8 -1 -4 C3 -1 1 7 -7 8 C-14 9 -17 6 -17 1 Z" fill="${base}"/>
        <path d="M-1 -6 C6 -11 19 -7 19 2 C19 9 9 11 1 8 C-5 5 -6 -2 -1 -6 Z" fill="${dark}"/>
        <path d="M0 -5 C6 -9 17 -6 17 1 C17 7 9 9 2 6 C-3 4 -4 -2 0 -5 Z" fill="${base}"/>
        <path d="M-6 5 C0 2 10 4 11 10 C11 14 1 15 -5 12 C-9 10 -9 7 -6 5 Z" fill="${base}"/>
        <path d="M-12 -2 Q-8 -5 -4 -3 M5 -4 Q11 -6 14 -1" fill="none" stroke="${hi}" stroke-width="2.2" stroke-linecap="round"/>
        ${isFry ? `<circle cx="-8" cy="3" r="1.4" fill="${hi}"/><circle cx="9" cy="3" r="1.5" fill="${hi}"/><circle cx="3" cy="9" r="1.3" fill="${dark}"/>` : ''}`;
      break;
    }

    case 'shrimp': {
      // กุ้งสุกสีส้มแดงสดโค้งตัวน่ากิน 2 ตัว
      const orange = c('#EB652F');
      const deep = c('#C73B1A');
      const stripe = c('#FFEAD2');
      const gloss = c('#FFA673');
      inner = `
        <g transform="translate(-7,-2) rotate(-14)">
          <path d="M12 -7 C0 -12 -13 -5 -12 5 C-11 13 -1 15 7 10 C2 7 -2 5 -1 0 C1 -4 7 -4 12 -7 Z" fill="${orange}"/>
          <path d="M6 10 L15 14 L11 5 Z" fill="${deep}"/>
          <path d="M-4 -6 L-2 1 M-9 1 L-2 4 M-5 9 L2 6" stroke="${stripe}" stroke-width="2.1" stroke-linecap="round"/>
          <path d="M-6 -4 Q0 -7 6 -5" fill="none" stroke="${gloss}" stroke-width="1.6" stroke-linecap="round"/>
        </g>
        <g transform="translate(10,3) rotate(18) scale(0.88)">
          <path d="M12 -7 C0 -12 -13 -5 -12 5 C-11 13 -1 15 7 10 C2 7 -2 5 -1 0 C1 -4 7 -4 12 -7 Z" fill="${orange}"/>
          <path d="M6 10 L15 14 L11 5 Z" fill="${deep}"/>
          <path d="M-4 -6 L-2 1 M-9 1 L-2 4 M-5 9 L2 6" stroke="${stripe}" stroke-width="2.1" stroke-linecap="round"/>
        </g>`;
      break;
    }

    case 'squid': {
      // ปลาหมึกบั้งดอกและแว่นสุกเด้งสีขาวมุก
      const body = c('#F7EFE8');
      const rim = c('#D6B8BE');
      const score = c('#C49EA6');
      inner = `
        <g transform="translate(-10,1) rotate(-15)">
          <path d="M-9 -6 Q0 -11 10 -6 Q12 4 0 9 Q-11 5 -9 -6 Z" fill="${body}"/>
          <path d="M-6 -4 L5 4 M-1 -6 L7 1 M-7 1 L1 6 M5 -4 L-5 4 M1 -6 L-7 1" stroke="${score}" stroke-width="1.2" stroke-linecap="round"/>
        </g>
        <g transform="translate(10,-1)">
          <ellipse cx="0" cy="0" rx="9" ry="7" fill="${body}"/>
          <ellipse cx="0" cy="0" rx="4.2" ry="3.2" fill="${rim}"/>
          <path d="M-5 -3 Q0 -6 5 -3" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
        </g>
        <g transform="translate(2,9)">
          <ellipse cx="0" cy="0" rx="8" ry="5.5" fill="${body}"/>
          <ellipse cx="0" cy="0" rx="3.5" ry="2.4" fill="${rim}"/>
        </g>`;
      break;
    }

    case 'egg': {
      if (method === 'boil') {
        // ไข่ลอยเป็นสายในซุป (silky egg ribbons)
        const w = c('#FFF9E8');
        const y = c('#F5C242');
        inner = `
          <path d="M-18 0 Q-9 -8 0 -2 Q10 4 18 -3 Q14 7 3 6 Q-8 5 -18 0 Z" fill="${w}" opacity="0.92"/>
          <path d="M-12 6 Q-2 1 10 7 Q2 12 -12 6 Z" fill="${y}" opacity="0.9"/>`;
      } else {
        // ไข่ดาวกรอบไข่แดงเยิ้ม (crispy-edged Thai fried egg — NEVER raw shells!)
        const lace = c('#D49334');
        const white = c('#FFFDF7');
        const yolk = c('#F29622');
        const yolkHi = c('#FFD166');
        inner = `
          <path d="M-18 2 C-20 -7 -10 -12 0 -11 C11 -12 21 -6 19 3 C18 11 8 14 -2 13 C-12 14 -17 9 -18 2 Z" fill="${lace}"/>
          <path d="M-15 2 C-17 -5 -9 -10 0 -9 C9 -10 18 -4 16 3 C15 9 7 11 -1 11 C-10 11 -14 7 -15 2 Z" fill="${white}"/>
          <ellipse cx="1" cy="1" rx="7.5" ry="6" fill="${yolk}"/>
          <ellipse cx="-1.5" cy="-1" rx="2.8" ry="1.8" transform="rotate(-15 -1.5 -1)" fill="${yolkHi}"/>`;
      }
      break;
    }

    case 'basil': {
      // ใบกะเพราผัดน้ำมันเงาๆ สีเขียวเข้ม (wilted-crispy holy basil leaves)
      const g1 = c('#276B38');
      const g2 = c('#3B8A4C');
      const g3 = c('#1C4F29');
      const vein = c('#7AC487');
      inner = `
        <path d="M-19 2 L-14 -4 L-9 -3 L-5 -7 L-3 -1 L-9 5 L-15 5 Z" fill="${g1}"/>
        <path d="M-2 -8 L4 -11 L9 -6 L14 -8 L13 -1 L6 2 L-1 -2 Z" fill="${g2}"/>
        <path d="M4 2 L11 -1 L18 2 L16 8 L9 10 L3 6 Z" fill="${g1}"/>
        <path d="M-12 6 L-6 3 L1 6 L-1 11 L-9 12 Z" fill="${g3}"/>
        <path d="M-7 -2 L0 -5 L6 -1 L2 4 L-5 3 Z" fill="${g2}"/>
        <path d="M-14 1 L-7 -1 M2 -5 L9 -4 M7 4 L14 5" stroke="${vein}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>`;
      break;
    }

    case 'horapha': {
      // ใบโหระพาเรียบมันสีเขียวอมฟ้า + ก้านม่วงและดอกม่วง
      const g1 = c('#287068');
      const g2 = c('#3E8F85');
      const stem = c('#762E82');
      const vein = c('#95D6CE');
      inner = `
        <path d="M-15 5 Q0 0 15 -3" fill="none" stroke="${stem}" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="-11" cy="-1" rx="8" ry="5" transform="rotate(-20 -11 -1)" fill="${g1}"/>
        <ellipse cx="4" cy="-6" rx="8.5" ry="5" transform="rotate(14 4 -6)" fill="${g2}"/>
        <ellipse cx="12" cy="4" rx="7.5" ry="4.8" transform="rotate(-12 12 4)" fill="${g1}"/>
        <ellipse cx="-3" cy="7" rx="7.5" ry="4.5" transform="rotate(18 -3 7)" fill="${g2}"/>
        <circle cx="15" cy="-5" r="3" fill="${stem}"/><circle cx="18" cy="-2" r="2.2" fill="#9E4DB0"/>
        <path d="M-14 0 L-8 -2 M1 -6 L7 -5 M9 4 L15 3" stroke="${vein}" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>`;
      break;
    }

    case 'chili': {
      if (method === 'fry') {
        // กระเทียมเจียวสีทองกรอบโรยทั่วจาน + พริกซอยนิดหน่อย (NO whole garlic bulb!)
        const fg1 = c('#E5A638');
        const fg2 = c('#F5CF6B');
        const fg3 = c('#BA761C');
        const red = c('#D43026');
        inner = `
          <ellipse cx="-14" cy="-3" rx="4.2" ry="2.4" transform="rotate(-22 -14 -3)" fill="${fg1}"/>
          <ellipse cx="-5" cy="-7" rx="3.8" ry="2.2" transform="rotate(18 -5 -7)" fill="${fg2}"/>
          <ellipse cx="6" cy="-6" rx="4.4" ry="2.5" transform="rotate(-14 6 -6)" fill="${fg1}"/>
          <ellipse cx="15" cy="-1" rx="3.8" ry="2.2" transform="rotate(25 15 -1)" fill="${fg3}"/>
          <ellipse cx="-10" cy="5" rx="4.2" ry="2.4" transform="rotate(12 -10 5)" fill="${fg2}"/>
          <ellipse cx="1" cy="2" rx="4.5" ry="2.6" transform="rotate(-18 1 2)" fill="${fg1}"/>
          <ellipse cx="11" cy="6" rx="4" ry="2.3" transform="rotate(15 11 6)" fill="${fg2}"/>
          <ellipse cx="-2" cy="9" rx="3.6" ry="2" fill="${fg3}"/>
          <circle cx="8" cy="1" r="2.2" fill="${red}"/><circle cx="-11" cy="1" r="1.9" fill="${red}"/>`;
      } else {
        // พริกขี้หนูสับแดงสด + กระเทียมสับเจียวสีทอง (authentic minced chili & garlic!)
        const red = c('#D92B22');
        const redDark = c('#A81D16');
        const gar = c('#F2CA6B');
        inner = `
          <ellipse cx="-13" cy="-4" rx="3.8" ry="2" transform="rotate(-28 -13 -4)" fill="${red}"/>
          <ellipse cx="4" cy="-6" rx="4" ry="2.1" transform="rotate(22 4 -6)" fill="${redDark}"/>
          <ellipse cx="14" cy="2" rx="3.6" ry="2" transform="rotate(-18 14 2)" fill="${red}"/>
          <ellipse cx="-6" cy="7" rx="3.8" ry="2" transform="rotate(16 -6 7)" fill="${red}"/>
          <ellipse cx="7" cy="8" rx="3.4" ry="1.9" transform="rotate(-24 7 8)" fill="${redDark}"/>
          <circle cx="-13" cy="-4" r="0.8" fill="#FCE39A"/><circle cx="4" cy="-6" r="0.8" fill="#FCE39A"/>
          <circle cx="-5" cy="-2" r="2.2" fill="${gar}"/><circle cx="10" cy="-3" r="2" fill="${gar}"/>
          <circle cx="1" cy="3" r="2.3" fill="${gar}"/><circle cx="-14" cy="4" r="1.8" fill="${gar}"/>
          <circle cx="12" cy="7" r="1.7" fill="${gar}"/>`;
      }
      break;
    }

    case 'tomyum_herb': {
      // ตะไคร้หั่นแฉลบ + ข่าฝานแว่น + ใบมะกรูดฉีก + พริกบุบ
      const stalk = c('#8EB05A');
      const cut = c('#F5ECC8');
      const gal = c('#F0DFB2');
      const galRim = c('#D49483');
      const leaf = c('#2B7340');
      const red = c('#D42E24');
      inner = `
        <g transform="translate(-12,2) rotate(-32)">
          <rect x="-8" y="-3" width="16" height="6" rx="2.5" fill="${stalk}"/>
          <ellipse cx="8" cy="0" rx="2.4" ry="3.2" fill="${cut}"/>
        </g>
        <g transform="translate(8,-5) rotate(22)">
          <rect x="-7" y="-2.8" width="14" height="5.6" rx="2.4" fill="${stalk}"/>
          <ellipse cx="-7" cy="0" rx="2.2" ry="3" fill="${cut}"/>
        </g>
        <ellipse cx="-1" cy="4" rx="6.5" ry="4.5" fill="${galRim}"/>
        <ellipse cx="-1" cy="4" rx="5.2" ry="3.4" fill="${gal}"/>
        <ellipse cx="14" cy="4" rx="6.5" ry="4" transform="rotate(-18 14 4)" fill="${leaf}"/>
        <ellipse cx="-13" cy="-6" rx="5.5" ry="3.4" transform="rotate(20 -13 -6)" fill="${leaf}"/>
        <path d="M4 8 L12 10" stroke="${red}" stroke-width="2.6" stroke-linecap="round"/>`;
      break;
    }

    case 'kale': {
      // คะน้าหั่นท่อนผัดน้ำมันหอยเงาๆ (chopped glossy Chinese kale stems + dark leaves)
      const leaf1 = c('#246636');
      const leaf2 = c('#358249');
      const stem = c('#7CBD62');
      const hi = c('#B5E09B');
      inner = `
        <path d="M-20 1 Q-15 -10 -3 -7 Q5 -5 1 4 Q-10 9 -20 1 Z" fill="${leaf1}"/>
        <path d="M-2 -7 Q10 -12 20 -2 Q18 8 6 7 Q-4 5 -2 -7 Z" fill="${leaf2}"/>
        <path d="M-12 7 Q-2 2 10 8 Q7 14 -6 13 Z" fill="${leaf1}"/>
        <rect x="-15" y="-1" width="13" height="4.5" rx="2" transform="rotate(-24 -9 1)" fill="${stem}"/>
        <rect x="2" y="-3" width="14" height="4.5" rx="2" transform="rotate(18 9 -1)" fill="${stem}"/>
        <rect x="-6" y="6" width="12" height="4" rx="2" transform="rotate(-8 0 8)" fill="${stem}"/>
        <path d="M-12 1 L-4 -2 M5 -2 L13 0" stroke="${hi}" stroke-width="1.4" stroke-linecap="round"/>`;
      break;
    }

    case 'cabbage': {
      // กะหล่ำปลีฉีกผัดน้ำปลา ขอบเกรียมสีทองหอมกระทะเต็มจาน!
      const c1 = c('#B2DE8E');
      const c2 = c('#DCF0C2');
      const c3 = c('#8EC26C');
      const char = c('#A86327');
      inner = `
        <path d="M-24 2 Q-20 -12 -5 -10 Q5 -8 1 6 Q-14 12 -24 2 Z" fill="${c3}"/>
        <path d="M-21 1 Q-16 -10 -4 -8 Q3 -6 0 4 Q-12 9 -21 1 Z" fill="${c1}"/>
        <path d="M-4 -9 Q10 -14 23 -3 Q22 10 8 10 Q-5 7 -4 -9 Z" fill="${c1}"/>
        <path d="M-1 -6 Q10 -11 20 -2 Q18 7 7 8 Q-3 5 -1 -6 Z" fill="${c2}"/>
        <path d="M-15 7 Q0 1 16 8 Q11 16 -7 15 Z" fill="${c2}"/>
        <path d="M-20 -3 Q-14 -10 -7 -8 M10 -11 Q19 -9 22 -2 M8 11 Q15 10 16 7" fill="none" stroke="${char}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M-10 0 L-3 -5 M5 -4 L13 1" stroke="#F6FDEF" stroke-width="1.6" stroke-linecap="round"/>`;
      break;
    }

    case 'yardlong': {
      // ถั่วฝักยาวหั่นท่อนผัดพริกเผาเคลือบซอสแดงเงา
      const g1 = c('#3D8E45');
      const g2 = c('#57AD5D');
      const glaze = c('#C93A22');
      inner = `
        <rect x="-18" y="-5" width="13" height="4.2" rx="2.1" transform="rotate(-24 -12 -3)" fill="${g1}"/>
        <rect x="-4" y="-8" width="14" height="4.2" rx="2.1" transform="rotate(16 3 -6)" fill="${g2}"/>
        <rect x="6" y="-1" width="13" height="4.2" rx="2.1" transform="rotate(-18 12 1)" fill="${g1}"/>
        <rect x="-14" y="4" width="14" height="4.2" rx="2.1" transform="rotate(14 -7 6)" fill="${g2}"/>
        <rect x="-2" y="6" width="13" height="4.2" rx="2.1" transform="rotate(-10 4 8)" fill="${g1}"/>
        <rect x="7" y="7" width="11" height="4" rx="2" transform="rotate(24 12 9)" fill="${g2}"/>
        <circle cx="-8" cy="-2" r="1.6" fill="${glaze}"/><circle cx="6" cy="-5" r="1.8" fill="${glaze}"/><circle cx="1" cy="6" r="1.6" fill="${glaze}"/>`;
      break;
    }

    case 'mushroom': {
      // เห็ดฟางผ่าครึ่งสุกนุ่มในซุป/ผัด
      const cap = c('#A87B56');
      const flesh = c('#F2E5CF');
      const gill = c('#D4BFA2');
      inner = `
        <g transform="translate(-11,-1) rotate(-18)">
          <path d="M-7 2 Q-7 -8 0 -8 Q7 -8 7 2 L4 7 L-4 7 Z" fill="${cap}"/>
          <path d="M-4 2 Q-4 -4 0 -4 Q4 -4 4 2 L3 6 L-3 6 Z" fill="${flesh}"/>
        </g>
        <g transform="translate(10,-2) rotate(22)">
          <path d="M-7 2 Q-7 -8 0 -8 Q7 -8 7 2 L4 7 L-4 7 Z" fill="${cap}"/>
          <path d="M-4 2 Q-4 -4 0 -4 Q4 -4 4 2 L3 6 L-3 6 Z" fill="${flesh}"/>
        </g>
        <g transform="translate(0,7) rotate(6)">
          <path d="M-6 2 Q-6 -6 0 -6 Q6 -6 6 2 L3.5 6 L-3.5 6 Z" fill="${gill}"/>
          <path d="M-3.5 2 Q-3.5 -3 0 -3 Q3.5 -3 3.5 2 L2.5 5 L-2.5 5 Z" fill="${flesh}"/>
        </g>`;
      break;
    }

    case 'onion_scallion': {
      // หอมใหญ่ผัดสุกใส + ต้นหอมซอยเป็นแว่นโรยหน้า
      const on1 = c('#F7EBD0');
      const on2 = c('#DEC695');
      const sc1 = c('#449E4F');
      const sc2 = c('#68BF72');
      inner = `
        <path d="M-16 0 Q-10 -9 0 -6 Q-6 -1 -12 5 Z" fill="${on1}" opacity="0.92"/>
        <path d="M2 -7 Q13 -8 18 1 Q10 3 2 -2 Z" fill="${on2}" opacity="0.9"/>
        <path d="M-8 7 Q2 1 12 7 Q4 12 -8 7 Z" fill="${on1}" opacity="0.9"/>
        <circle cx="-12" cy="-5" r="2.6" fill="${sc1}"/><circle cx="-12" cy="-5" r="1" fill="#E8F7E6"/>
        <circle cx="0" cy="-3" r="2.8" fill="${sc2}"/><circle cx="0" cy="-3" r="1.1" fill="#E8F7E6"/>
        <circle cx="11" cy="4" r="2.7" fill="${sc1}"/><circle cx="11" cy="4" r="1" fill="#E8F7E6"/>
        <circle cx="-4" cy="8" r="2.5" fill="${sc2}"/><circle cx="-4" cy="8" r="1" fill="#E8F7E6"/>
        <circle cx="8" cy="-5" r="2.2" fill="${sc1}"/>`;
      break;
    }

    case 'tomato': {
      // มะเขือเทศหั่นเสี้ยวสุกฉ่ำ
      const skin = c('#D43628');
      const pulp = c('#F08070');
      const seed = c('#FAD978');
      inner = `
        <g transform="translate(-10,0) rotate(-20)">
          <path d="M-8 4 A10 10 0 0 1 8 4 Z" fill="${skin}"/>
          <path d="M-6 3 A7.5 7.5 0 0 1 6 3 Z" fill="${pulp}"/>
          <circle cx="-2" cy="1" r="0.9" fill="${seed}"/><circle cx="2" cy="1" r="0.9" fill="${seed}"/>
        </g>
        <g transform="translate(9,-2) rotate(24)">
          <path d="M-8 4 A10 10 0 0 1 8 4 Z" fill="${skin}"/>
          <path d="M-6 3 A7.5 7.5 0 0 1 6 3 Z" fill="${pulp}"/>
          <circle cx="-2" cy="1" r="0.9" fill="${seed}"/><circle cx="2" cy="1" r="0.9" fill="${seed}"/>
        </g>
        <g transform="translate(0,7) rotate(6)">
          <path d="M-7 3.5 A9 9 0 0 1 7 3.5 Z" fill="${skin}"/>
          <path d="M-5 2.5 A6.5 6.5 0 0 1 5 2.5 Z" fill="${pulp}"/>
        </g>`;
      break;
    }

    case 'tofu': {
      // เต้าหู้ไข่หั่นแว่น 4 ชิ้น (ทอดผิวเหลืองทอง / แกงจืดสีครีมนุ่ม — NO plastic tube!)
      const rim = c(method === 'boil' ? '#E8C868' : '#C9872A');
      const face = c(method === 'boil' ? '#FDF0B2' : '#FBE28A');
      const hi = c('#FFF8D6');
      inner = `
        <ellipse cx="-12" cy="1" rx="8.5" ry="6.2" fill="${rim}"/><ellipse cx="-12" cy="0" rx="7.2" ry="5" fill="${face}"/><ellipse cx="-14" cy="-1.5" rx="2.5" ry="1.4" fill="${hi}"/>
        <ellipse cx="4" cy="-5" rx="8.5" ry="6" fill="${rim}"/><ellipse cx="4" cy="-6" rx="7.2" ry="4.8" fill="${face}"/><ellipse cx="2" cy="-7.5" rx="2.5" ry="1.3" fill="${hi}"/>
        <ellipse cx="13" cy="3" rx="8" ry="5.8" fill="${rim}"/><ellipse cx="13" cy="2" rx="6.8" ry="4.6" fill="${face}"/>
        <ellipse cx="-2" cy="8" rx="8.2" ry="5.8" fill="${rim}"/><ellipse cx="-2" cy="7" rx="7" ry="4.6" fill="${face}"/><ellipse cx="-4" cy="5.5" rx="2.3" ry="1.3" fill="${hi}"/>`;
      break;
    }

    case 'canned_fish': {
      // เนื้อปลาซาร์ดีน/แมคเคอเรลในซอสมะเขือเทศสีแดงสด (NO closed metal tin can!)
      const sauce = c('#CC3326');
      const fish = c('#C97A5D');
      const fishDark = c('#9E543D');
      const hi = c('#F2A899');
      inner = `
        <ellipse cx="0" cy="3" rx="22" ry="11" fill="${sauce}" opacity="0.9"/>
        <ellipse cx="-8" cy="-1" rx="11" ry="5.8" transform="rotate(-14 -8 -1)" fill="${fishDark}"/>
        <ellipse cx="-8" cy="-2" rx="10" ry="4.8" transform="rotate(-14 -8 -2)" fill="${fish}"/>
        <ellipse cx="9" cy="2" rx="10.5" ry="5.5" transform="rotate(12 9 2)" fill="${fishDark}"/>
        <ellipse cx="9" cy="1" rx="9.5" ry="4.5" transform="rotate(12 9 1)" fill="${fish}"/>
        <path d="M-12 -3 L-4 -1 M-11 0 L-5 1 M5 0 L13 2 M6 3 L12 4" stroke="${fishDark}" stroke-width="1.2" opacity="0.65"/>
        <path d="M-13 5 Q-4 9 7 7" fill="none" stroke="${hi}" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>`;
      break;
    }

    case 'chinese_sausage': {
      // กุนเชียงหั่นแฉลบทอดเงาๆ 5 แว่นขอบเกรียม
      const edge = c('#6E1914');
      const meat = c('#B53128');
      const fat = c('#F5DFCF');
      const slices = [
        [-13, 0, -24], [-3, -5, -14], [10, -2, 16], [-5, 7, 10], [8, 7, -18],
      ];
      inner = slices
        .map(([sx, sy, sr]) => `<g transform="translate(${sx},${sy}) rotate(${sr})">
          <ellipse cx="0" cy="0" rx="8.2" ry="4.8" fill="${edge}"/>
          <ellipse cx="0" cy="-0.4" rx="7" ry="3.9" fill="${meat}"/>
          <circle cx="-2.5" cy="-0.8" r="1.2" fill="${fat}"/><circle cx="2.2" cy="0.8" r="1" fill="${fat}"/><circle cx="0.2" cy="-1.6" r="0.9" fill="${fat}"/>
        </g>`)
        .join('');
      break;
    }

    case 'muyor': {
      // หมูยอหั่นแว่นทอดกรอบสีครีมจุดพริกไทยดำ (NO banana leaf log!)
      const rim = c(method === 'fry' ? '#C98A32' : '#D9C4A6');
      const body = c('#F5E8D5');
      const pepper = c('#4A3D34');
      const rounds = [
        [-12, 1, -10], [2, -5, 8], [13, 2, -6], [-2, 8, 12],
      ];
      inner = rounds
        .map(([mx, my, mr]) => `<g transform="translate(${mx},${my}) rotate(${mr})">
          <ellipse cx="0" cy="0" rx="8.8" ry="6" fill="${rim}"/>
          <ellipse cx="0" cy="-0.5" rx="7.4" ry="4.9" fill="${body}"/>
          <circle cx="-3" cy="-1" r="1" fill="${pepper}"/><circle cx="2.5" cy="1" r="1" fill="${pepper}"/><circle cx="0" cy="-2" r="0.85" fill="${pepper}"/><circle cx="-1" cy="2" r="0.85" fill="${pepper}"/>
        </g>`)
        .join('');
      break;
    }

    // === 6 ของป่วนจากเฮียต้อม (วาดแบบปรุงลงจานจริงแบบสุดฮา!) ===
    case 'durian': {
      const flesh = c('#F7CD46');
      const cream = c('#FFF09E');
      const rind = c('#698738');
      inner = `
        <path d="M-19 2 L-14 -7 L-7 -2 L0 -8 L7 -2 L14 -6 L17 4 Z" fill="${rind}" opacity="0.85"/>
        <path d="M-15 4 Q-10 -8 4 -5 Q16 -2 14 7 Q1 12 -15 4 Z" fill="${flesh}"/>
        <path d="M-8 0 Q0 -4 8 0" fill="none" stroke="${cream}" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="-11" cy="7" rx="6" ry="3.8" fill="${flesh}"/>`;
      break;
    }

    case 'grass_jelly': {
      const blk = c('#26201E');
      const mid = c('#3B3330');
      const hi = c('#8C817C');
      inner = `
        <rect x="-17" y="-5" width="11" height="10" rx="2" transform="rotate(-12 -11 0)" fill="${blk}"/>
        <rect x="-4" y="-8" width="11" height="10" rx="2" transform="rotate(14 2 -3)" fill="${mid}"/>
        <rect x="7" y="-2" width="11" height="10" rx="2" transform="rotate(-8 12 3)" fill="${blk}"/>
        <rect x="-8" y="3" width="11" height="9" rx="2" transform="rotate(8 -2 7)" fill="${mid}"/>
        <path d="M-14 -2 L-10 -3 M0 -5 L4 -4 M10 1 L14 0" stroke="${hi}" stroke-width="1.6" stroke-linecap="round"/>`;
      break;
    }

    case 'instant_noodle': {
      const n1 = c('#F2C34B');
      const n2 = c('#CF9421');
      const chili = c('#D13026');
      inner = `
        <path d="M-19 -2 Q-14 -8 -9 -2 T1 -2 T11 -2 T19 -2" fill="none" stroke="${n2}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M-19 -2 Q-14 -8 -9 -2 T1 -2 T11 -2 T19 -2" fill="none" stroke="${n1}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M-17 4 Q-12 -2 -7 4 T3 4 T13 4 T18 4" fill="none" stroke="${n2}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M-17 4 Q-12 -2 -7 4 T3 4 T13 4 T18 4" fill="none" stroke="${n1}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M-13 9 Q-8 4 -3 9 T7 9 T15 9" fill="none" stroke="${n1}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="-6" cy="0" r="1.4" fill="${chili}"/><circle cx="6" cy="3" r="1.5" fill="${chili}"/><circle cx="1" cy="8" r="1.3" fill="${chili}"/>`;
      break;
    }

    case 'century_egg': {
      const amber = c('#3D2A23');
      const yolk = c('#57735F');
      const core = c('#384A3E');
      inner = `
        <g transform="translate(-9,0) rotate(-18)">
          <ellipse cx="0" cy="0" rx="9" ry="6.5" fill="${amber}"/>
          <ellipse cx="0" cy="0.5" rx="5" ry="3.8" fill="${yolk}"/>
          <circle cx="0" cy="0.8" r="2" fill="${core}"/>
        </g>
        <g transform="translate(9,2) rotate(22)">
          <ellipse cx="0" cy="0" rx="8.5" ry="6" fill="${amber}"/>
          <ellipse cx="0" cy="0.5" rx="4.6" ry="3.4" fill="${yolk}"/>
          <circle cx="0" cy="0.8" r="1.8" fill="${core}"/>
        </g>`;
      break;
    }

    case 'pickled_mango': {
      const mg = c('#C8D150');
      const hi = c('#EBF299');
      const dip = c('#D94B30');
      inner = `
        <path d="M-18 4 Q-14 -7 -2 -6 Q3 -4 -2 6 Q-10 9 -18 4 Z" fill="${mg}"/>
        <path d="M-2 -5 Q10 -9 18 1 Q14 10 2 7 Q-4 4 -2 -5 Z" fill="${mg}"/>
        <path d="M-12 0 Q-8 -4 -4 -3 M4 -3 Q10 -4 14 1" fill="none" stroke="${hi}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="-7" cy="2" r="1.4" fill="${dip}"/><circle cx="6" cy="2" r="1.5" fill="${dip}"/><circle cx="11" cy="5" r="1.2" fill="${dip}"/>`;
      break;
    }

    case 'fermented_fish': {
      const dark = c('#6B3C24');
      const deep = c('#472616');
      const funk = '#7B428A';
      inner = `
        <ellipse cx="-7" cy="2" rx="9" ry="5.5" transform="rotate(-12 -7 2)" fill="${deep}"/>
        <ellipse cx="-7" cy="1" rx="7.5" ry="4.4" transform="rotate(-12 -7 1)" fill="${dark}"/>
        <ellipse cx="9" cy="3" rx="8.5" ry="5" transform="rotate(14 9 3)" fill="${deep}"/>
        <ellipse cx="9" cy="2" rx="7" ry="4" transform="rotate(14 9 2)" fill="${dark}"/>
        <path d="M-8 -5 Q-6 -10 -10 -14 M8 -4 Q10 -9 6 -13" fill="none" stroke="${funk}" stroke-width="1.8" stroke-linecap="round"/>`;
      break;
    }

    default: {
      const def = c('#C98D59');
      inner = `<ellipse cx="0" cy="0" rx="14" ry="8" fill="${def}"/>`;
    }
  }

  return `<g transform="translate(${cx},${cy}) rotate(${rot}) scale(${scale})">${inner}</g>`;
}

// Sort ingredients into natural Thai culinary plating order:
// 1. Base proteins/tofu/cabbage -> 2. Seafood/sausage/veggies/weird -> 3. Top herbs/chili/scallion/fried-egg
function sortItemsForPlating(items) {
  const rank = (id) => {
    if (['pork', 'pork_slice', 'chicken', 'canned_fish', 'cabbage'].includes(id)) return 1;
    if (['tofu', 'shrimp', 'squid', 'chinese_sausage', 'muyor', 'kale', 'yardlong', 'mushroom', 'tomato'].includes(id)) return 2;
    if (['durian', 'grass_jelly', 'instant_noodle', 'century_egg', 'pickled_mango', 'fermented_fish'].includes(id)) return 3;
    if (['basil', 'horapha', 'tomyum_herb', 'onion_scallion', 'egg'].includes(id)) return 4;
    if (id === 'chili') return 5;
    return 3;
  };
  return [...items].sort((a, b) => rank(a.id) - rank(b.id));
}

// ---------- 3b. Stove Visual (3 Cooking Methods + Real Cooking Interior + Flame/Steam) ----------

function buildWokCookedInterior(items, method, hasSpoil) {
  if (items.length === 0) return '';
  const aura = hasSpoil ? 'spoil' : 'mid';
  const sorted = sortItemsForPlating(items);
  const isOmelet = method === 'fry' && hasId(items, 'egg');

  let markup = '';
  if (isOmelet) {
    // Puffing golden omelet forming right inside the frying pan!
    const omBase = tintCooked('#E6A622', aura, 'fresh');
    const omTop = tintCooked('#F7D25C', aura, 'fresh');
    markup += `
      <ellipse cx="68" cy="48" rx="34" ry="12" fill="${omBase}"/>
      <ellipse cx="68" cy="46" rx="28" ry="9" fill="${omTop}"/>`;
  }

  const coords = method === 'boil'
    ? [[54, 41], [82, 41], [68, 46], [68, 36]]
    : [[53, 47], [83, 47], [68, 52], [68, 42]];

  sorted.forEach((it, idx) => {
    if (isOmelet && it.id === 'egg') return;
    const [cx, cy] = coords[idx % coords.length];
    const sc = items.length === 1 ? 0.92 : 0.78;
    markup += renderCookedIngredient(it, method, cx, cy, sc, aura, idx, { inOmelet: isOmelet });
  });

  return markup;
}

export function renderStoveVisual(method, wokItems = [], seasonings = {}) {
  const safeMethod = ['stirfry', 'boil', 'fry'].includes(method) ? method : 'stirfry';
  const items = normalizeWokItems(wokItems);
  const hasSpoil = items.some((it) => it.state === 'spoil');
  const pal = getSaucePalette(safeMethod, items, hasSpoil ? 'spoil' : 'mid', seasonings);
  const cookedInside = buildWokCookedInterior(items, safeMethod, hasSpoil);

  if (safeMethod === 'boil') {
    return `<svg viewBox="0 0 140 108" width="140" height="108" aria-hidden="true">
      <rect x="26" y="88" width="84" height="8" rx="3" fill="#4E4842"/>
      <g class="flame-fx">
        <path d="M44 94 Q58 78 70 92 Q82 78 96 94 Z" fill="#4696D8"/>
        <path d="M54 94 Q70 83 86 94 Z" fill="#9BD2F5"/>
      </g>
      <rect x="13" y="42" width="12" height="14" rx="4" fill="#6F777A"/>
      <rect x="111" y="42" width="12" height="14" rx="4" fill="#6F777A"/>
      <path d="M24 40 L28 86 Q68 93 108 86 L112 40 Z" fill="#B8C2C4"/>
      <path d="M74 40 L112 40 L108 86 Q90 90 74 90 Z" fill="#8C979A" opacity="0.55"/>
      <ellipse cx="68" cy="40" rx="44" ry="15" fill="#98A3A6"/>
      <ellipse cx="68" cy="41" rx="41" ry="13" fill="${pal.pool}"/>
      <ellipse cx="68" cy="40" rx="33" ry="9.5" fill="${pal.mid}" opacity="0.72"/>
      ${cookedInside}
      <ellipse cx="68" cy="44" rx="39" ry="10" fill="${pal.pool}" opacity="0.22"/>
      <circle cx="44" cy="44" r="3.4" fill="#FFF9EE" opacity="0.72"/>
      <circle cx="90" cy="42" r="2.8" fill="#FFF9EE" opacity="0.72"/>
      <circle cx="62" cy="49" r="2.2" fill="${pal.hi}" opacity="0.8"/>
      <g class="steam-fx">
        <path d="M46 20 Q50 10 44 4 M72 16 Q76 8 70 2 M94 22 Q98 12 92 6" stroke="${hasSpoil ? '#6F3C7C' : '#FFF9EE'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  if (safeMethod === 'fry') {
    const oilMain = hasSpoil ? '#8A7B4B' : '#EBB434';
    const oilGlow = hasSpoil ? '#A3945E' : '#F7CF59';
    return `<svg viewBox="0 0 140 108" width="140" height="108" aria-hidden="true">
      <rect x="26" y="88" width="84" height="8" rx="3" fill="#4E4842"/>
      <g class="flame-fx">
        <path d="M38 94 Q54 70 70 92 Q86 70 102 94 Z" fill="#D95E26"/>
        <path d="M50 94 Q64 78 72 92 Q82 78 92 94 Z" fill="#F8D24A"/>
      </g>
      <rect x="108" y="48" width="26" height="9" rx="4.5" transform="rotate(-10 108 48)" fill="#6E4A30"/>
      <path d="M18 48 Q24 86 68 86 Q112 86 118 48 Z" fill="#4B413B"/>
      <path d="M70 48 L118 48 Q112 86 70 86 Z" fill="#352D28" opacity="0.55"/>
      <ellipse cx="68" cy="48" rx="50" ry="17" fill="#5D524A"/>
      <ellipse cx="68" cy="49" rx="46" ry="14.5" fill="${oilMain}"/>
      <ellipse cx="68" cy="48" rx="36" ry="10" fill="${oilGlow}" opacity="0.7"/>
      ${cookedInside}
      <circle cx="34" cy="49" r="3.4" fill="#FFF6C9" opacity="0.9"/>
      <circle cx="99" cy="47" r="4" fill="#FFF6C9" opacity="0.9"/>
      <circle cx="68" cy="59" r="2.6" fill="#FFF6C9" opacity="0.85"/>
      <circle cx="48" cy="56" r="2" fill="#FFF6C9" opacity="0.8"/>
      <g class="steam-fx">
        <path d="M32 24 L26 16 M104 24 L110 16 M68 18 L68 10" stroke="#F4C438" stroke-width="2.8" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  // Default: stirfry (กระทะเหล็กไฟแรง + น้ำซอสผัดฉ่ำๆ)
  return `<svg viewBox="0 0 140 108" width="140" height="108" aria-hidden="true">
    <rect x="26" y="88" width="84" height="8" rx="3" fill="#4E4842"/>
    <g class="flame-fx">
      <path d="M38 94 Q50 68 62 92 Q72 62 84 92 Q94 70 104 94 Z" fill="#E87A2B"/>
      <path d="M50 94 Q63 76 72 92 Q81 76 92 94 Z" fill="#F8D24A"/>
    </g>
    <rect x="108" y="48" width="28" height="9" rx="4.5" transform="rotate(-12 108 48)" fill="#6E4A30"/>
    <path d="M16 48 Q22 86 68 86 Q114 86 120 48 Z" fill="#363432"/>
    <path d="M70 48 L120 48 Q114 86 70 86 Z" fill="#232120" opacity="0.55"/>
    <ellipse cx="68" cy="48" rx="52" ry="17" fill="#595550"/>
    <ellipse cx="68" cy="49" rx="48" ry="14.5" fill="#3B3835"/>
    ${items.length > 0 ? `<ellipse cx="68" cy="50" rx="36" ry="11" fill="${pal.pool}" opacity="0.85"/>` : ''}
    ${cookedInside}
    <g class="steam-fx">
      <path d="M36 22 Q40 12 34 6 M70 16 Q76 8 70 2 M100 22 Q104 12 98 6" stroke="${hasSpoil ? '#6F3C7C' : '#FFF9EE'}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.85"/>
    </g>
  </svg>`;
}

// ---------- 4. Layered Paper-Cut Plated Thai Street Food (Receipt, Menu Book & 9:16 Share Card) ----------

function renderFly(x, y) {
  return `<g transform="translate(${x},${y})">
    <ellipse cx="-3" cy="-2" rx="3.2" ry="1.6" transform="rotate(-25 -3 -2)" fill="${PAPER}" stroke="#4A3E36" stroke-width="0.7"/>
    <ellipse cx="3" cy="-2" rx="3.2" ry="1.6" transform="rotate(25 3 -2)" fill="${PAPER}" stroke="#4A3E36" stroke-width="0.7"/>
    <circle cx="0" cy="0" r="2.1" fill="${INK}"/>
  </g>`;
}

function renderJasmineRiceDome(cx, cy, scale = 1, aura = 'mid') {
  const riceBase = aura === 'spoil' ? '#DDE3D0' : '#FFFDF8';
  const riceShade = aura === 'spoil' ? '#C0C9B2' : '#EBE1CA';
  const riceGrain = aura === 'spoil' ? '#A6B098' : '#DDD0B4';
  return `<g transform="translate(${cx},${cy}) scale(${scale})">
    <ellipse cx="1" cy="11" rx="25" ry="10.5" fill="#D1C2A5" opacity="0.7"/>
    <path d="M-24 8 C-24 -10 -12 -18 2 -17 C16 -16 24 -7 23 8 C18 16 -16 17 -24 8 Z" fill="${riceBase}"/>
    <path d="M2 -17 C16 -16 24 -7 23 8 C19 14 7 16 -2 15 C8 10 13 0 11 -10 C9 -14 6 -16 2 -17 Z" fill="${riceShade}" opacity="0.85"/>
    <path d="M-13 -4 Q-10 -6 -7 -4 M-4 -9 Q-1 -11 2 -9 M5 -5 Q8 -7 11 -5 M-15 3 Q-12 1 -9 3 M-4 2 Q-1 0 2 2 M6 4 Q9 2 12 4 M-9 9 Q-6 7 -3 9" fill="none" stroke="${riceGrain}" stroke-width="1.3" stroke-linecap="round"/>
  </g>`;
}

function renderCucumberGarnish(x, y, aura = 'mid') {
  const skin = aura === 'spoil' ? '#5A6B4A' : '#3A8046';
  const flesh = aura === 'spoil' ? '#B9C49E' : '#E2F2C4';
  const core = aura === 'spoil' ? '#8E9978' : '#BCD98F';
  return `<g transform="translate(${x},${y})">
    <ellipse cx="0" cy="0" rx="8.5" ry="5.5" transform="rotate(-12)" fill="${skin}"/>
    <ellipse cx="0" cy="0" rx="6.8" ry="4.1" transform="rotate(-12)" fill="${flesh}"/>
    <ellipse cx="0" cy="0" rx="3.2" ry="1.9" transform="rotate(-12)" fill="${core}"/>
    <g transform="translate(12,3)">
      <ellipse cx="0" cy="0" rx="8.5" ry="5.5" transform="rotate(10)" fill="${skin}"/>
      <ellipse cx="0" cy="0" rx="6.8" ry="4.1" transform="rotate(10)" fill="${flesh}"/>
      <ellipse cx="0" cy="0" rx="3.2" ry="1.9" transform="rotate(10)" fill="${core}"/>
    </g>
  </g>`;
}

function renderLimeWedge(x, y) {
  return `<g transform="translate(${x},${y}) rotate(14)">
    <path d="M-10 0 A10 10 0 0 0 10 0 Z" fill="#499142"/>
    <path d="M-8 0 A8 8 0 0 0 8 0 Z" fill="#DCF08A"/>
    <path d="M0 0 L-5 5 M0 0 L0 7 M0 0 L5 5" stroke="#5EA64E" stroke-width="1.1"/>
  </g>`;
}

function renderCorianderSprig(x, y, aura = 'mid') {
  const leaf = aura === 'spoil' ? '#5E7352' : '#459E55';
  const stem = aura === 'spoil' ? '#49593F' : '#2C6E3B';
  return `<g transform="translate(${x},${y})">
    <path d="M0 7 Q1 2 0 -4" fill="none" stroke="${stem}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M0 1 C-6 1 -9 -4 -4 -6 C-2 -4 0 -10 4 -6 C9 -4 6 1 0 1 Z" fill="${leaf}"/>
    <path d="M-1 4 C-7 5 -9 1 -5 0 C-3 1 -2 2 -1 4 Z" fill="${leaf}" opacity="0.9"/>
  </g>`;
}

function renderPlateVessel(isBananaLeaf = false, accentColor = '#3A7D74') {
  return `
    <!-- Soft tabletop shadow & die-cut cream paper silhouette -->
    <ellipse cx="72" cy="63" rx="60" ry="23" fill="rgba(35,26,20,0.16)"/>
    <ellipse cx="72" cy="57" rx="62" ry="26.5" fill="none" stroke="${PAPER}" stroke-width="4.5"/>
    <!-- Stoneware Thai street-food plate (layered paper-cut, zero black clipart border) -->
    <ellipse cx="72" cy="59" rx="60" ry="25.5" fill="#D7C8AC"/>
    <ellipse cx="72" cy="56.5" rx="60" ry="25" fill="#FAF4E6"/>
    <ellipse cx="72" cy="56.5" rx="53" ry="21.8" fill="none" stroke="${accentColor}" stroke-width="1.4" opacity="0.6"/>
    <ellipse cx="72" cy="56.5" rx="48" ry="19.5" fill="#F1E7D2"/>
    <path d="M24 52 Q36 39 66 37" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
    ${isBananaLeaf ? `
      <g>
        <path d="M25 50 Q48 33 108 38 L120 55 Q92 77 32 71 Z" fill="#3B7F44"/>
        <path d="M28 50 Q52 36 105 40 L116 55 Q90 73 35 68 Z" fill="#4E9956"/>
        <path d="M34 58 L108 45 M48 45 L55 66 M66 42 L74 65 M84 41 L92 61" stroke="#70BD75" stroke-width="1.3" opacity="0.65" stroke-linecap="round"/>
      </g>` : ''}`;
}

function renderSoupBowlVessel(pal) {
  return `
    <!-- Tabletop shadow & die-cut cream paper silhouette -->
    <ellipse cx="72" cy="81" rx="38" ry="8" fill="rgba(35,26,20,0.17)"/>
    <path d="M18 44 Q24 81 72 82 Q120 81 126 44 Z" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linejoin="round"/>
    <!-- Bowl foot ring -->
    <path d="M51 77 L54 84 Q72 87 90 84 L93 77 Z" fill="#D5C6AA"/>
    <!-- Classic Thai Ceramic Rooster-Style Street Bowl -->
    <path d="M18 44 Q24 81 72 81 Q120 81 126 44 Z" fill="#FAF4E6"/>
    <path d="M74 44 L126 44 Q120 81 74 81 Z" fill="#E6DAC2" opacity="0.68"/>
    <!-- Crimson & emerald retro ceramic bands -->
    <path d="M24 58 Q72 68 120 58" fill="none" stroke="#B8332A" stroke-width="2.4" opacity="0.85"/>
    <path d="M30 66 Q72 74 114 66" fill="none" stroke="#3A7D4F" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.75"/>
    <!-- Bowl rim & steaming broth pool -->
    <ellipse cx="72" cy="44" rx="54" ry="18.5" fill="#EFE5CF"/>
    <ellipse cx="72" cy="45" rx="49" ry="15.5" fill="${pal.pool}"/>
    <ellipse cx="72" cy="44.5" rx="40" ry="11.5" fill="${pal.mid}" opacity="0.78"/>
    <!-- Glossy chili-oil / broth shimmer arcs -->
    <ellipse cx="52" cy="41" rx="8" ry="2.8" fill="${pal.hi}" opacity="0.55"/>
    <circle cx="94" cy="40" r="2.6" fill="${pal.oil}" opacity="0.8"/>
    <circle cx="44" cy="49" r="2.2" fill="${pal.oil}" opacity="0.75"/>
    <circle cx="86" cy="52" r="2" fill="${pal.hi}" opacity="0.65"/>`;
}

function renderFluffyOmeletBase(cx, cy, aura) {
  const edge = tintCooked('#C77518', aura, 'fresh');
  const body = tintCooked('#F0B52E', aura, 'fresh');
  const dome = tintCooked('#FAD766', aura, 'fresh');
  const bubble = tintCooked('#FCECA2', aura, 'fresh');
  const sear = tintCooked('#9E5010', aura, 'fresh');
  return `<g transform="translate(${cx},${cy})">
    <!-- Crispy lacy golden-brown edges -->
    <path d="M-38 4 C-41 -7 -30 -16 -16 -17 C-4 -20 12 -19 24 -14 C37 -10 42 0 36 10 C30 18 14 21 -2 19 C-18 20 -35 15 -38 4 Z" fill="${edge}"/>
    <!-- Fluffy golden omelet puff -->
    <path d="M-34 3 C-36 -6 -26 -13 -14 -14 C-3 -17 11 -16 21 -12 C32 -8 37 0 32 8 C26 15 13 17 -2 16 C-16 17 -31 12 -34 3 Z" fill="${body}"/>
    <!-- Puffy airy top fold -->
    <path d="M-24 -1 C-22 -10 -7 -13 7 -11 C20 -9 27 -2 22 5 C15 11 -10 12 -22 6 Z" fill="${dome}"/>
    <!-- Crispy airy bubbles & sear touches -->
    <ellipse cx="-14" cy="-5" rx="5" ry="2.8" fill="${bubble}" opacity="0.75"/>
    <ellipse cx="9" cy="-4" rx="6" ry="3" fill="${bubble}" opacity="0.7"/>
    <ellipse cx="-2" cy="4" rx="5.5" ry="2.6" fill="${bubble}" opacity="0.6"/>
    <path d="M-32 6 Q-26 13 -16 14 M22 -11 Q32 -7 34 1" fill="none" stroke="${sear}" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
  </g>`;
}

export function renderServeDish(method, wokItems = [], aura = 'mid', opts = {}) {
  const safeMethod = ['stirfry', 'boil', 'fry'].includes(method) ? method : 'stirfry';
  const safeAura = ['gold', 'mid', 'bad', 'spoil'].includes(aura) ? aura : 'mid';
  const items = normalizeWokItems(wokItems);
  const seasonings = opts?.seasonings || {};
  const pal = getSaucePalette(safeMethod, items, safeAura, seasonings);

  // Empty plate (จานเปล่า!)
  if (items.length === 0) {
    const emptyVessel = safeMethod === 'boil'
      ? renderSoupBowlVessel({ pool: '#E8DFCA', mid: '#F2EBDC', hi: '#FFFFFF', oil: '#DFD4BE' })
      : renderPlateVessel(false, '#B84336');
    const emptyFx = `
      <path d="M52 55 Q72 52 92 55" fill="none" stroke="#C6B28B" stroke-width="1.6" stroke-dasharray="3 4"/>
      ${renderFly(104, 28)}`;
    return `<svg viewBox="0 0 144 92" width="100%" height="92" style="filter:drop-shadow(0 3px 2px rgba(35,26,20,0.22))" aria-hidden="true">${emptyVessel}${emptyFx}</svg>`;
  }

  const sorted = sortItemsForPlating(items);
  let dishMarkup = '';

  if (safeMethod === 'boil') {
    // === ชามต้ม / ต้มยำ / ต้มแซ่บ / แกงจืด ===
    dishMarkup += renderSoupBowlVessel(pal);

    // Arrange cooked ingredients submerged naturally inside the soup bowl
    const soupSlots = [
      [56, 46, 0.96],
      [88, 45, 0.94],
      [72, 49, 0.95],
      [72, 39, 0.88],
    ];
    sorted.forEach((it, idx) => {
      const [cx, cy, sc] = soupSlots[idx % soupSlots.length];
      dishMarkup += renderCookedIngredient(it, 'boil', cx, cy, sc, safeAura, idx);
    });

    // Translucent broth meniscus over lower half so ingredients sit IN the soup
    dishMarkup += `
      <path d="M28 49 Q72 64 116 49 Q110 59 72 60 Q34 59 28 49 Z" fill="${pal.pool}" opacity="0.34"/>
      <circle cx="52" cy="52" r="2.2" fill="${pal.oil}" opacity="0.8"/>
      <circle cx="92" cy="50" r="2" fill="${pal.hi}" opacity="0.75"/>`;

    // Fresh coriander + lime wedge for spicy/tomyum soups
    if (safeAura !== 'spoil') {
      dishMarkup += renderCorianderSprig(72, 36, safeAura);
      if (hasId(items, 'tomyum_herb') || hasId(items, 'chili')) {
        dishMarkup += renderLimeWedge(112, 36);
      }
    }
  } else if (safeMethod === 'fry' && hasId(items, 'egg')) {
    // === ไข่เจียวหมูสับ / ไข่เจียวทรงเครื่อง (Fluffy Golden Thai Omelet + Rice + Chili Sauce) ===
    dishMarkup += renderPlateVessel(true, '#C94B38');
    dishMarkup += renderJasmineRiceDome(44, 52, 0.86, safeAura);
    dishMarkup += renderFluffyOmeletBase(84, 51, safeAura);

    // Bake other ingredients right ON/INTO the golden omelet
    const fillings = sorted.filter((it) => it.id !== 'egg');
    const omeletSlots = [
      [83, 50, 0.96],
      [91, 46, 0.84],
      [74, 54, 0.84],
    ];
    fillings.forEach((it, idx) => {
      const [cx, cy, sc] = omeletSlots[idx % omeletSlots.length];
      dishMarkup += renderCookedIngredient(it, 'fry', cx, cy, sc, safeAura, idx, { inOmelet: true });
    });
    if (safeAura !== 'spoil') {
      // Fresh green chopped scallions & coriander touch on top of golden omelet
      dishMarkup += `
        <circle cx="76" cy="44" r="2.2" fill="#469E52"/><circle cx="90" cy="54" r="2.1" fill="#5CB566"/>
        <circle cx="84" cy="42" r="1.8" fill="#469E52"/>`;
    }

    // Little Sriracha chili sauce cup/pool + crisp cucumber slices
    dishMarkup += `
      <ellipse cx="111" cy="64" rx="9" ry="5" fill="#F6EFE0"/>
      <ellipse cx="111" cy="63.5" rx="7" ry="3.7" fill="${safeAura === 'spoil' ? '#704D7A' : '#CC2F24'}"/>
      <ellipse cx="109" cy="62.5" rx="2.4" ry="1.1" fill="#F28A7A" opacity="0.65"/>`;
    dishMarkup += renderCucumberGarnish(38, 66, safeAura);
  } else if (safeMethod === 'fry') {
    // === เมนูทอดกรอบ (หมูกระเทียม / ไก่ทอดกระเทียม / กุนเชียงหมูยอทอดกรอบ) ===
    const isSnackPlatter = (hasId(items, 'chinese_sausage') || hasId(items, 'muyor')) && !hasId(items, 'pork_slice') && !hasId(items, 'chicken');
    dishMarkup += renderPlateVessel(true, '#C94B38');

    if (isSnackPlatter) {
      // Full banana-leaf crispy appetizer platter
      const platterSlots = [
        [56, 51, 1.15],
        [89, 50, 1.12],
        [72, 57, 1.0],
        [72, 43, 0.95],
      ];
      sorted.forEach((it, idx) => {
        const [cx, cy, sc] = platterSlots[idx % platterSlots.length];
        dishMarkup += renderCookedIngredient(it, 'fry', cx, cy, sc, safeAura, idx);
      });
      dishMarkup += renderCucumberGarnish(36, 63, safeAura);
      dishMarkup += `
        <ellipse cx="110" cy="63" rx="8.5" ry="4.8" fill="#F6EFE0"/>
        <ellipse cx="110" cy="62.5" rx="6.5" ry="3.5" fill="${safeAura === 'spoil' ? '#704D7A' : '#CC2F24'}"/>`;
    } else {
      // ข้าวหมูกระเทียม / ข้าวไก่ทอดกระเทียม
      dishMarkup += renderJasmineRiceDome(45, 51, 0.9, safeAura);
      // Warm savory fried glaze bed under the crispy meat
      dishMarkup += `<ellipse cx="88" cy="54" rx="29" ry="14" fill="${tintCooked('#9E5A1E', safeAura, 'fresh')}" opacity="0.55"/>`;
      const frySlots = [
        [88, 52, 1.16],
        [88, 49, 1.05],
        [78, 56, 0.95],
        [96, 46, 0.92],
      ];
      sorted.forEach((it, idx) => {
        const [cx, cy, sc] = frySlots[idx % frySlots.length];
        dishMarkup += renderCookedIngredient(it, 'fry', cx, cy, sc, safeAura, idx);
      });
      dishMarkup += renderCucumberGarnish(38, 66, safeAura);
      if (safeAura !== 'spoil') dishMarkup += renderCorianderSprig(98, 39, safeAura);
    }
  } else {
    // === เมนูผัดราดข้าว (กะเพรา / ผัดโหระพา / ผัดฉ่า / ผัดคะน้า / กะหล่ำปลี / พริกเผา / เต้าหู้หมูสับ) ===
    const accent = hasId(items, 'kale') || hasId(items, 'cabbage') || hasId(items, 'horapha') ? '#3A7D74' : '#B84336';
    dishMarkup += renderPlateVessel(false, accent);
    dishMarkup += renderJasmineRiceDome(45, 50, 0.92, safeAura);

    // Organic wok-tossed stir-fry sauce glaze hugging the rice dome (skip dark puddle if dish is pure fried egg)
    const nonEggItems = sorted.filter((it) => it.id !== 'egg');
    if (nonEggItems.length > 0) {
      const glazeOp = pal.light ? 0.45 : 0.86;
      dishMarkup += `
        <path d="M57 53 C55 43 67 36 83 37 C99 35 117 42 118 53 C119 63 103 69 85 67 C68 68 59 62 57 53 Z" fill="${pal.pool}" opacity="${glazeOp}"/>
        <path d="M62 52 C62 44 73 40 86 40 C99 40 111 45 111 53 C111 60 99 64 85 63 C71 63 62 59 62 52 Z" fill="${pal.mid}" opacity="${pal.light ? 0.35 : 0.65}"/>
        <path d="M63 59 Q75 64 90 61" fill="none" stroke="${pal.hi}" stroke-width="1.9" stroke-linecap="round" opacity="0.6"/>`;
    }

    // Layer cooked stir-fry ingredients organically into one generous appetizing heap
    const stirSlots = [
      [87, 52, 1.18],
      [89, 49, 1.08],
      [82, 54, 1.02],
      [90, 46, 0.98],
    ];
    let eggCount = 0;
    let nonEggIdx = 0;
    sorted.forEach((it, idx) => {
      // First egg tops the rice when there's a main dish; pure-egg or 2nd egg fills the main right side
      if (it.id === 'egg') {
        eggCount += 1;
        if (nonEggItems.length > 0 && eggCount === 1) {
          dishMarkup += renderCookedIngredient(it, 'stirfry', 50, 43, 0.88, safeAura, 0);
        } else {
          const ex = eggCount === 1 ? 88 : (eggCount === 2 ? 78 : 96);
          const ey = eggCount === 1 ? 52 : (eggCount === 2 ? 46 : 55);
          dishMarkup += renderCookedIngredient(it, 'stirfry', ex, ey, 1.05, safeAura, eggCount);
        }
        return;
      }
      const [cx, cy, sc] = stirSlots[nonEggIdx % stirSlots.length];
      nonEggIdx += 1;
      dishMarkup += renderCookedIngredient(it, 'stirfry', cx, cy, sc, safeAura, idx);
    });

    // Iconic Thai street-food cucumber garnish on front-left rim
    dishMarkup += renderCucumberGarnish(38, 66, safeAura);
  }

  // Layer 4: Finish FX (gold sparkles + steam / gentle steam / burnt smoke + fly / purple stink + flies)
  let layer4Fx = '';
  if (safeAura === 'gold') {
    layer4Fx = `
      <path d="M46 24 Q50 15 46 8 M74 20 Q78 12 74 5 M102 25 Q106 16 102 9" stroke="#FFFDF7" stroke-width="2.1" fill="none" stroke-linecap="round" opacity="0.78"/>
      <path d="M20 18 L22.6 24 L29 26 L22.6 28 L20 34 L17.4 28 L11 26 L17.4 24 Z" fill="#E8B238"/>
      <path d="M124 14 L126 19 L131 21 L126 23 L124 28 L122 23 L117 21 L122 19 Z" fill="#E8B238"/>
      <path d="M118 68 L119.8 72 L124 73.5 L119.8 75 L118 79 L116.2 75 L112 73.5 L116.2 72 Z" fill="#F5D36C"/>`;
  } else if (safeAura === 'spoil') {
    layer4Fx = `
      <circle cx="58" cy="48" r="3.5" fill="#9AC26B" opacity="0.8"/>
      <circle cx="94" cy="54" r="2.8" fill="#A982BA" opacity="0.85"/>
      <path d="M38 26 Q44 14 36 5 M72 22 Q78 10 70 2 M106 28 Q112 16 104 7" stroke="#6F3C7C" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      ${renderFly(26, 20)}
      ${renderFly(118, 22)}`;
  } else if (safeAura === 'bad') {
    layer4Fx = `
      <ellipse cx="86" cy="50" rx="14" ry="6" fill="#2E1E16" opacity="0.24"/>
      <path d="M46 25 Q50 15 44 7 M96 25 Q100 15 94 7" stroke="#5E554F" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.75"/>
      ${renderFly(115, 22)}`;
  } else {
    layer4Fx = `
      <path d="M50 23 Q54 15 50 8 M92 24 Q96 16 92 9" stroke="#FFFDF7" stroke-width="2.1" fill="none" stroke-linecap="round" opacity="0.8"/>`;
  }

  return `<svg viewBox="0 0 144 92" width="100%" height="92" style="filter:drop-shadow(0 3px 2px rgba(35,26,20,0.22))" aria-hidden="true">${dishMarkup}${layer4Fx}</svg>`;
}
