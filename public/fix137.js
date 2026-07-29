// fix137.js — FIX-137() Tier 1 reference core
// FIX = a celestial "fix": position + time locked from observing the sky.
// 137 nods to c-137 / the fine-structure constant α ≈ 1/137.
// ---------------------------------------------------------------------------
// "FIX-137 does not measure the sky; it names moments by the agreed model of
//  the sky, so that any two observers, anywhere, at any later date, compute
//  identical names."  Frozen models + explicit versioning. Tier 2 (DE440) later.
//
// Single file, zero npm dependencies. Runs in Node >=18 and modern browsers
// (uses only globals: BigInt, TextEncoder, fetch, AbortController).
//
// Layers:
//   1. Timescale ladder  UTC -> TAI -> TT -> TDB, output `t` = TDB s since J2000
//   2. Witness (ONLY I/O) BTC / VRSC / ETH tip + block-hash prefix (SOL reserved)
//   3. Sky(t)            Sun + Moon + planets — Meeus + JPL Keplerian elements
//   4. Pulsars(t)        rotational phase of 3 MSPs (ATNF params, TDB spine)
//   5. Canonical bytes   fixed order + precision, round-half-even, SHA256 = id
// ---------------------------------------------------------------------------

export const MODEL = Object.freeze({
  spec: 'fix137',
  tier: 1,
  version: '1.2.0',
  // Version tag written into every stamp; bump when any frozen model changes.
  tag: 'fix137/t1/1.2.0',
  leap_epoch: '2017-01-01', // most recent leap second in the bundled table
  pulsar_catalog: 'ATNF psrcat frozen-2024a',
  planet_model: 'jpl-approx-keplerian (Standish, extended table)',
});

// J2000.0 = 2000-01-01 12:00:00 TT = JD 2451545.0 (TT).
const J2000_JD = 2451545.0;
const DAY = 86400;
const DEG = Math.PI / 180;
const CENT = 36525 * DAY; // Julian century in seconds

// ===========================================================================
// 1. TIMESCALE LADDER
// ===========================================================================

// Bundled leap-second table: [UTC unix seconds at introduction, TAI-UTC].
// Post-1972 IERS values. TAI-UTC has been +37 s since 2017-01-01.
const LEAP = [
  [63072000, 10],  [78796800, 11],  [94694400, 12],  [126230400, 13],
  [157766400, 14], [189302400, 15], [220924800, 16], [252460800, 17],
  [283996800, 18], [315532800, 19], [362793600, 20], [394329600, 21],
  [425865600, 22], [489024000, 23], [567993600, 24], [631152000, 25],
  [662688000, 26], [709948800, 27], [741484800, 28], [773020800, 29],
  [820454400, 30], [867715200, 31], [915148800, 32], [1136073600, 33],
  [1230768000, 34], [1341100800, 35], [1435708800, 36], [1483228800, 37],
];

// TAI - UTC (integer seconds) for a given UTC unix-seconds value.
export function taiMinusUtc(unixSec) {
  let v = 10; // before 1972 we clamp to the earliest tabulated offset
  for (let i = 0; i < LEAP.length; i++) {
    if (unixSec >= LEAP[i][0]) v = LEAP[i][1]; else break;
  }
  return v;
}

const TT_MINUS_TAI = 32.184; // fixed by definition

// TDB - TT periodic series (Fairhead/Bretagnon short form, ~1.657 ms amplitude).
// g = Earth mean anomaly. Argument taken at TT (difference is negligible here).
function tdbMinusTt(jdTT) {
  const g = (357.53 + 0.9856003 * (jdTT - J2000_JD)) * DEG;
  return 0.001658 * Math.sin(g) + 0.000014 * Math.sin(2 * g); // seconds
}

// Full ladder. Accepts Date | epoch-ms | epoch-seconds(number<1e12 treated ms).
// Returns { t, utcMs, tai_utc, tt_tai, tdb_tt, jdTT, jdTDB }.
export function timescales(when) {
  const utcMs = when instanceof Date ? when.getTime()
    : typeof when === 'number' ? when
    : Date.now();
  const unixSec = utcMs / 1000;

  const taiUtc = taiMinusUtc(unixSec);
  // UTC unix seconds -> JD(UTC).  Unix epoch = JD 2440587.5.
  const jdUTC = 2440587.5 + unixSec / DAY;
  const jdTAI = jdUTC + taiUtc / DAY;
  const jdTT = jdTAI + TT_MINUS_TAI / DAY;
  const dTdb = tdbMinusTt(jdTT);
  const jdTDB = jdTT + dTdb / DAY;

  const t = (jdTDB - J2000_JD) * DAY; // seconds since J2000.0 in TDB
  return { t, utcMs, tai_utc: taiUtc, tt_tai: TT_MINUS_TAI, tdb_tt: dTdb, jdTT, jdTDB };
}

// ===========================================================================
// 3. MOON(t)  — Meeus, Astronomical Algorithms, ch.47/48 (truncated)
// ===========================================================================

const norm360 = (x) => ((x % 360) + 360) % 360;

// Truncated ELP-2000 distance series (table 47.A, Σr column, units 1e-3 km).
// [D, M, M', F, coeff]. Terms with |coeff| >= ~1e4 (>=10 km) → sub-km distance.
const MOON_R = [
  [0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968],
  [0, 0, 2, 0, -569925],   [2, 0, -2, 0, 246158],   [2, -1, 0, 0, -204586],
  [2, 0, 1, 0, -170733],   [2, -1, -1, 0, -152138], [0, 1, -1, 0, -129620],
  [1, 0, 0, 0, 108743],    [0, 1, 1, 0, 104755],    [0, 0, 1, -2, 79661],
  [0, 1, 0, 0, 48888],     [4, 0, -1, 0, -34782],   [2, 1, 0, 0, 30824],
  [2, 1, -1, 0, 24208],    [0, 0, 3, 0, -23210],    [4, 0, -2, 0, -21636],
  [2, -1, 1, 0, -16675],   [2, 0, 0, -2, 10321],
];

// Moon quantities from t (TDB seconds since J2000).
export function moon(t) {
  const T = t / CENT; // Julian centuries TDB from J2000
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;

  // Mean elements (Meeus 47.1–47.7), degrees.
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
  const D  = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
  const M  = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
  const Om = 125.0445479 - 1934.1362891 * T + 0.0020754 * T2 + T3 / 467441 - T4 / 60616000;
  const E  = 1 - 0.002516 * T - 0.0000074 * T2; // eccentricity correction

  const Dr = D * DEG, Mr = M * DEG, Mpr = Mp * DEG;

  // Distance: 385000.56 km + Σr/1000.  E^|Mmult| on M-dependent terms.
  let sr = 0;
  for (const [cd, cm, cmp, cf, cr] of MOON_R) {
    const arg = cd * Dr + cm * Mr + cmp * Mpr + cf * (0); // F not needed for Σr set
    const e = cm === 0 ? 1 : Math.pow(E, Math.abs(cm));
    sr += cr * e * Math.cos(arg);
  }
  const distance_km = 385000.56 + sr / 1000;

  // Illuminated fraction via phase angle i (Meeus 48.4, low-precision form).
  const iDeg = 180 - D
    - 6.289 * Math.sin(Mpr)
    + 2.100 * Math.sin(Mr)
    - 1.274 * Math.sin(2 * Dr - Mpr)
    - 0.658 * Math.sin(2 * Dr)
    - 0.214 * Math.sin(2 * Mpr)
    - 0.110 * Math.sin(Dr);
  const illumination = (1 + Math.cos(iDeg * DEG)) / 2;

  // Brown lunation number + fraction from the mean synodic month.
  // k=0 (Meeus 49) = new moon 2000-01-06 = JDE 2451550.09766 = Brown lunation 953.
  const jdTDB = J2000_JD + t / DAY;
  const kReal = (jdTDB - 2451550.09766) / 29.530588861 + 953;
  const lunation = Math.floor(kReal);
  const lunation_fraction = kReal - lunation;

  return {
    distance_km,
    illumination,
    lunation,
    lunation_fraction,
    node_longitude_deg: norm360(Om),      // ascending node Ω (mean)
    perigee_longitude_deg: norm360(Lp - Mp), // longitude of perigee ϖ = L' − M'
  };
}

// ===========================================================================
// 3b. PLANETS(t) — JPL approximate Keplerian elements (Standish)
// ---------------------------------------------------------------------------
// The lightweight, self-contained planetary model (the Route-A alternative to
// an external DE440 kernel). Geometric geocentric ecliptic coordinates in the
// J2000 mean-equinox frame — no light-time or aberration, by definition, so it
// is fully reproducible. Arcminute-class: validated against solar theory (the
// Earth row reproduces the Sun's longitude to ~0.02′ after precession). Outer
// planets carry the extended-table augmentation [b,c,s,f] for ~3000BC–3000AD.
// Row: a, e, I, L, ϖ(long.peri), Ω, then per-century rates, then [b,c,s,f].
// ===========================================================================
const PLANET_EL = {
  mercury: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819, 0.0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182],
  venus:   [0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496, -0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174],
  earth:   [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389, -0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856],
  mars:    [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984, 0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431],
  jupiter: [5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654, -0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619, -0.00012452, 0.06064060, -0.35635438, 38.35125000],
  saturn:  [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702, -0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002, 0.00025899, -0.13434469, 0.87320147, 38.35125000],
  uranus:  [19.18797948, 0.04685740, 0.77298127, 314.20276625, 172.43404441, 73.96250215, -0.00020455, -0.00001550, -0.00180155, 428.49512595, 0.09266985, 0.05739699, 0.00058331, -0.97731848, 0.17689245, 7.67025000],
  neptune: [30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853, 0.00006447, 0.00000818, 0.00022400, 218.46515314, 0.01009938, -0.00606302, -0.00041348, 0.68346318, -0.10162547, 7.67025000],
};
const PLANET_NAMES = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const norm180 = (d) => { d %= 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };

// Heliocentric ecliptic rectangular position (AU), J2000 frame.
function planetHelio(name, T) {
  const e = PLANET_EL[name];
  const a = e[0] + e[6] * T, ec = e[1] + e[7] * T, I = (e[2] + e[8] * T) * DEG;
  const L = e[3] + e[9] * T, wbar = e[4] + e[10] * T, Om = (e[5] + e[11] * T) * DEG;
  let M = L - wbar;
  if (e.length > 12) M += e[12] * T * T + e[13] * Math.cos(e[15] * T * DEG) + e[14] * Math.sin(e[15] * T * DEG);
  M = norm180(M) * DEG;
  let E = M;
  for (let i = 0; i < 10; i++) E -= (E - ec * Math.sin(E) - M) / (1 - ec * Math.cos(E));
  const xp = a * (Math.cos(E) - ec), yp = a * Math.sqrt(1 - ec * ec) * Math.sin(E);
  const w = wbar * DEG - Om;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(Om), sO = Math.sin(Om), cI = Math.cos(I), sI = Math.sin(I);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    (sw * sI) * xp + (cw * sI) * yp,
  ];
}

// Bodies of the sky: the Sun (geocentric) + the 7 planets, each as geocentric
// ecliptic longitude/latitude (deg) + distance (AU). Earth is the observer, so
// it has no entry; the Sun takes that slot (geocentric Sun = −Earth heliocentric).
export const BODY_NAMES = ['sun', ...PLANET_NAMES];
export function bodies(t) {
  const T = t / CENT;
  const E = planetHelio('earth', T);
  const geo = (x, y, z) => ({
    lon_deg: norm360(Math.atan2(y, x) / DEG),
    lat_deg: Math.atan2(z, Math.hypot(x, y)) / DEG,
    dist_au: Math.hypot(x, y, z),
  });
  const out = { sun: geo(-E[0], -E[1], -E[2]) };
  for (const name of PLANET_NAMES) {
    const p = planetHelio(name, T);
    out[name] = geo(p[0] - E[0], p[1] - E[1], p[2] - E[2]);
  }
  return out;
}

// ===========================================================================
// 4. PULSARS(t) — rotational phase φ = φ0 + f·Δt + ½ḟ·Δt²
// ===========================================================================
// TDB spine → no barycentric machinery. Frozen ATNF timing solutions; PEPOCH
// in MJD(TDB). Fractional turns are preserved with BigInt fixed-point because
// f·Δt reaches ~1e11 turns and double precision would lose the fraction.
//
// Sources: J0437 — Verbiest et al. 2008 (ApJ 679,675); J1909, B1937 — ATNF
// psrcat. Snapshot pinned as MODEL.pulsar_catalog and frozen for Tier 1.
export const PULSARS = [
  { name: 'J0437-4715', f0: '173.6879458121843', f1: '-1.728', f1e: -15, pepoch: 54500 },
  { name: 'J1909-3744', f0: '339.3156872629376', f1: '-1.614', f1e: -15, pepoch: 53701 },
  { name: 'B1937+21',   f0: '641.9282333312523', f1: '-4.330', f1e: -14, pepoch: 47500 },
];

// Parse a plain decimal string -> { big: BigInt(value*10^scale), scale }.
function decToBig(str) {
  let s = String(str).trim();
  const neg = s[0] === '-';
  if (neg || s[0] === '+') s = s.slice(1);
  const dot = s.indexOf('.');
  const scale = dot < 0 ? 0 : s.length - dot - 1;
  let big = BigInt(dot < 0 ? s : s.slice(0, dot) + s.slice(dot + 1));
  if (neg) big = -big;
  return { big, scale };
}

const TEN = (n) => 10n ** BigInt(n);
const fracMod = (num, den) => ((num % den) + den) % den; // BigInt, in [0,den)

// Fractional rotational phase (turns, [0,1)) of one pulsar at TDB seconds t.
export function pulsarPhase(p, t) {
  const pepochSec = ((p.pepoch + 2400000.5) - J2000_JD) * DAY; // MJD→sec since J2000
  const dt = t - pepochSec;                 // seconds (double)
  const dtUs = BigInt(Math.round(dt * 1e6)); // microseconds (exact for |dt|<9e9 s)

  // Linear term: f0 · dt  = F0big·dtUs / (10^s0 · 10^6)
  const { big: F0, scale: s0 } = decToBig(p.f0);
  const denL = TEN(s0) * TEN(6);
  const numL = F0 * dtUs;
  const fracL = Number(fracMod(numL, denL)) / Number(denL);

  // Quadratic term: ½ f1 · dt²  (f1 = m·10^e) = F1big·dtUs² / (2·10^(s1−e)·10^12)
  const { big: F1, scale: s1 } = decToBig(p.f1);
  const s1eff = s1 - p.f1e; // dividing by 10^e where e<0 raises the scale
  const denQ = 2n * TEN(s1eff) * TEN(12);
  const numQ = F1 * dtUs * dtUs;
  const fracQ = Number(fracMod(numQ, denQ)) / Number(denQ);

  let phi = fracL + fracQ;       // φ0 = 0
  phi -= Math.floor(phi);        // wrap to [0,1)
  return phi;
}

export function pulsars(t) {
  const out = {};
  for (const p of PULSARS) out[p.name] = pulsarPhase(p, t);
  return out;
}

// ===========================================================================
// 2. WITNESS / CHAIN LAYER (the ONLY I/O). Degrades to nulls when offline.
// ---------------------------------------------------------------------------
// These are NOT part of the reproducible name — they are notaries (provenance),
// so they live in the witness envelope and are NOT hashed into the stamp ID.
// Witnesses: BTC, VRSC (Verus), ETH, and SOL (reserved for the Solana↔Verus
// bridge; null until then). The witness set is a fixed ordered slot list — add
// a chain by adding a fetcher and a slot, never by reordering existing ones.
// ===========================================================================

const HASH_PREFIX_LEN = 12; // hex chars of block hash retained

async function jget(url, ms, asText) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { accept: '*/*' } });
    if (!r.ok) return null;
    return asText ? await r.text() : await r.json();
  } catch { return null; } finally { clearTimeout(timer); }
}

async function jrpc(url, method, params, ms) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: params || [] }),
      signal: ac.signal,
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.error == null ? j.result : null;
  } catch { return null; } finally { clearTimeout(timer); }
}

const pfx = (h) => (typeof h === 'string' ? h.replace(/^0x/, '').slice(0, HASH_PREFIX_LEN) : null);
const chainNull = () => ({ height: null, hash_prefix: null });

async function chainBTC(ms) {
  const [h, hash] = await Promise.all([
    jget('https://blockstream.info/api/blocks/tip/height', ms, true),
    jget('https://blockstream.info/api/blocks/tip/hash', ms, true),
  ]);
  if (h == null) return chainNull();
  return { height: parseInt(String(h).trim(), 10), hash_prefix: pfx((hash || '').trim()) };
}

async function chainETH(ms) {
  const b = await jrpc('https://ethereum-rpc.publicnode.com', 'eth_getBlockByNumber', ['latest', false], ms);
  if (!b || b.number == null) return chainNull();
  return { height: parseInt(b.number, 16), hash_prefix: pfx(b.hash) };
}

async function chainVRSC(ms) {
  const height = await jrpc('https://api.verus.services', 'getblockcount', [], ms);
  if (height == null) return chainNull();
  const hash = await jrpc('https://api.verus.services', 'getblockhash', [height], ms);
  return { height: Number(height), hash_prefix: pfx(hash) };
}

// SOL is reserved for the Solana↔Verus bridge; until it lands it degrades to
// null. When the bridge exists, implement the getSlot/getBlock fetch here.
async function chainSOL(_ms) { return chainNull(); }

// Fetch the witnesses concurrently; any failure yields nulls for that chain.
// Verus is included as an explicit "tip I had seen": when the stamp is stored in
// a VerusID it is partly redundant with the containing block, but it is a valid
// freshness witness and it matters whenever the stamp lives off-Verus.
export async function fetchChain({ timeoutMs = 4000 } = {}) {
  const [btc, vrsc, eth, sol] = await Promise.all([
    chainBTC(timeoutMs).catch(chainNull),
    chainVRSC(timeoutMs).catch(chainNull),
    chainETH(timeoutMs).catch(chainNull),
    chainSOL(timeoutMs).catch(chainNull),
  ]);
  return { btc, vrsc, eth, sol };
}

const OFFLINE_CHAIN = () => ({ btc: chainNull(), vrsc: chainNull(), eth: chainNull(), sol: chainNull() });

// ===========================================================================
// 5. CANONICAL SERIALIZATION + SHA256 STAMP ID + DISPLAY
// ===========================================================================

// -- round-half-even fixed-decimal formatter → string with exactly d places --
export function fmt(x, d) {
  if (!isFinite(x)) throw new Error('sol.now: non-finite value');
  if (Object.is(x, -0)) x = 0;
  const neg = x < 0;
  const s = Math.abs(x).toFixed(d + 6); // guard digits from binary→decimal
  const dot = s.indexOf('.');
  const digs = (s.slice(0, dot) + s.slice(dot + 1)).split('');
  let intLen = dot;
  const keep = intLen + d;
  const fd = keep < digs.length ? +digs[keep] : 0;
  let restNZ = false;
  for (let i = keep + 1; i < digs.length; i++) if (digs[i] !== '0') { restNZ = true; break; }
  let up = false;
  if (fd > 5 || (fd === 5 && restNZ)) up = true;
  else if (fd === 5) up = ((keep > 0 ? +digs[keep - 1] : 0) % 2) === 1; // half → to even
  const kept = digs.slice(0, keep);
  if (up) {
    let i = keep - 1;
    for (; i >= 0; i--) {
      const v = +kept[i] + 1;
      if (v === 10) kept[i] = '0'; else { kept[i] = '' + v; break; }
    }
    if (i < 0) { kept.unshift('1'); intLen++; }
  }
  let ip = (kept.slice(0, intLen).join('') || '0').replace(/^0+(?=\d)/, '');
  const fp = kept.slice(intLen).join('');
  let out = d > 0 ? ip + '.' + fp.padEnd(d, '0') : ip;
  if (neg && !/^0(\.0*)?$/.test(out)) out = '-' + out;
  return out;
}

const numOrNull = (v) => (v == null ? 'null' : String(v | 0));
const strOrNull = (v) => (v == null ? 'null' : JSON.stringify(String(v)));
const witCell = (c) => { c = c || {}; return `{"height":${numOrNull(c.height)},"hash_prefix":${strOrNull(c.hash_prefix)}}`; };

// THE NAME — the reproducible part. Pure function of the instant (v,t,sky).
// These are the bytes that get hashed into the stamp ID. Fixed field order,
// fixed precision, round-half-even → byte-identical across implementations.
export function canonicalName(stamp) {
  const { v, t, scales: sc, moon: m, bodies: bd, pulsars: ps } = stamp;
  const P = (name) => fmt(ps[name], 9);
  const B = (n) => { const p = bd[n]; return `"${n}":{"lon_deg":${fmt(p.lon_deg, 3)},"lat_deg":${fmt(p.lat_deg, 3)},"dist_au":${fmt(p.dist_au, 6)}}`; };
  return '{' +
    `"v":${JSON.stringify(v)},` +
    `"t":${fmt(t, 6)},` +
    `"scales":{"tai_utc":${sc.tai_utc | 0},"tt_tai":${fmt(sc.tt_tai, 3)},"tdb_tt":${fmt(sc.tdb_tt, 9)}},` +
    `"moon":{"distance_km":${fmt(m.distance_km, 3)},"illumination":${fmt(m.illumination, 6)},` +
      `"lunation":${m.lunation | 0},"lunation_fraction":${fmt(m.lunation_fraction, 6)},` +
      `"node_longitude_deg":${fmt(m.node_longitude_deg, 6)},` +
      `"perigee_longitude_deg":${fmt(m.perigee_longitude_deg, 6)}},` +
    `"bodies":{${BODY_NAMES.map(B).join(',')}},` +
    `"pulsars":{"J0437-4715":${P('J0437-4715')},"J1909-3744":${P('J1909-3744')},"B1937+21":${P('B1937+21')}}` +
  '}';
}

// THE ENVELOPE — what you store/transmit: the stamp id, the hashed name, and
// the witness (external notaries, NOT hashed). id = SHA256(canonicalName).
export function canonicalEnvelope(stamp, id) {
  const w = stamp.chain || OFFLINE_CHAIN();
  return '{' +
    `"id":${JSON.stringify(id)},` +
    `"name":${canonicalName(stamp)},` +
    `"witness":{"btc":${witCell(w.btc)},"vrsc":${witCell(w.vrsc)},"eth":${witCell(w.eth)},"sol":${witCell(w.sol)}}` +
  '}';
}

// -- SHA-256 (pure JS, no imports) → lowercase hex --------------------------
const K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);

export function sha256hex(bytes) {
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const l = bytes.length;
  const withLen = ((l + 8) >> 6) + 1; // 512-bit blocks
  const buf = new Uint8Array(withLen * 64);
  buf.set(bytes);
  buf[l] = 0x80;
  const bits = l * 8;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 4, bits >>> 0);
  dv.setUint32(buf.length - 8, Math.floor(bits / 0x100000000));
  const w = new Uint32Array(64);
  for (let i = 0; i < buf.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4);
    for (let j = 16; j < 64; j++) {
      const s0 = rr(w[j-15],7) ^ rr(w[j-15],18) ^ (w[j-15] >>> 3);
      const s1 = rr(w[j-2],17) ^ rr(w[j-2],19) ^ (w[j-2] >>> 10);
      w[j] = (w[j-16] + s0 + w[j-7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = rr(e,6) ^ rr(e,11) ^ rr(e,25);
      const chx = (e & f) ^ (~e & g);
      const t1 = (h + S1 + chx + K[j] + w[j]) | 0;
      const S0 = rr(a,2) ^ rr(a,13) ^ rr(a,22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0]=(H[0]+a)|0; H[1]=(H[1]+b)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
  }
  let hex = '';
  for (let i = 0; i < 8; i++) hex += (H[i] >>> 0).toString(16).padStart(8, '0');
  return hex;
}

const enc = new TextEncoder();
export const stampId = (canonicalStr) => sha256hex(enc.encode(canonicalStr));

// Body-in-sign glyphs for the lossy display signature (Sun leads).
const SIGN = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const BODY_GLYPH = { sun: '☉', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆' };
function skySignature(bd) {
  if (!bd) return '';
  let s = '';
  for (const n of BODY_NAMES) s += BODY_GLYPH[n] + SIGN[Math.floor(norm360(bd[n].lon_deg) / 30)];
  return '·' + s;
}
// Witness tokens: ₿ BTC · Ⓥ Verus · Ξ ETH  (— when offline; SOL shown only if present).
function witTokens(ch) {
  const c = ch || {};
  const tok = (sym, cell) => sym + ((cell && cell.height != null) ? String(cell.height) : '—');
  let s = `·${tok('₿', c.btc)}·${tok('Ⓥ', c.vrsc)}·${tok('Ξ', c.eth)}`;
  if (c.sol && c.sol.height != null) s += `·◎${c.sol.height}`;
  return s;
}

// Lossy pretty-print, e.g.
//   FIX-137·2026-07-18T20:34Z·₿903112·Ⓥ3457021·Ξ22854001·L1281.14·☉♋☿♋…·Ψ.859
export function display(stamp) {
  const iso = new Date(stamp.scales.utcMs ?? 0).toISOString().slice(0, 16) + 'Z';
  const lun = stamp.moon.lunation + '.' + fmt(stamp.moon.lunation_fraction, 2).split('.')[1];
  const psi = fmt(stamp.pulsars['J0437-4715'], 3).split('.')[1];
  return `FIX-137·${iso}${witTokens(stamp.chain)}·L${lun}${skySignature(stamp.bodies)}·Ψ.${psi}`;
}

// ===========================================================================
// TOP-LEVEL: FIX-137()
// ===========================================================================

// Compute the sky part (deterministic, no I/O) from the canonical `t`.
// t is rounded to canonical precision FIRST so all derived values are a pure
// function of the serialized t — this is what makes names reproducible.
export function computeCore(when) {
  const sc = timescales(when);
  const t = Number(fmt(sc.t, 6)); // canonical t drives everything downstream
  return {
    v: MODEL.tag,
    t,
    scales: { tai_utc: sc.tai_utc, tt_tai: sc.tt_tai, tdb_tt: sc.tdb_tt, utcMs: sc.utcMs },
    moon: moon(t),
    bodies: bodies(t),
    pulsars: pulsars(t),
  };
}

// Assemble a full stamp. `chain` may be: provided object, true (fetch), or
// false/omitted (offline nulls). Returns { canonical, id, display, stamp }.
export async function fix137(opts = {}) {
  const core = computeCore(opts.at ?? Date.now());
  let chain;
  if (opts.chain && typeof opts.chain === 'object') chain = opts.chain;
  else if (opts.chain === true || opts.fetchChain) chain = await fetchChain(opts);
  else chain = OFFLINE_CHAIN();

  const stamp = { ...core, chain };
  const name = canonicalName(stamp);      // hashed → the reproducible name
  const id = stampId(name);
  const envelope = canonicalEnvelope(stamp, id); // stored/transmitted form
  return { id, name, envelope, display: display(stamp), stamp };
}

export default fix137;
