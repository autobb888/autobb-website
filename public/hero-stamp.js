/**
 * Fills the hero with a real FIX-137 stamp for the instant the visitor arrived.
 *
 * Lives in public/ rather than inline in StampHero.astro on purpose: the site
 * ships `script-src 'self'` with no 'unsafe-inline', so an inline <script> is
 * blocked outright by the browser — and a blocked module never runs its own
 * try/catch, which is how this silently sat at "computing the sky…".
 */
import fix137 from '/fix137.js';

const grp = (n, d = 3) =>
  Number(n).toFixed(d).replace(/\B(?=(\d{3})+(?!\d)(?=\.))/g, ' ');

try {
  const r = await fix137();
  const s = r.stamp;

  const vals = {
    moonDist: grp(s.moon.distance_km) + ' km',
    moonIll: (s.moon.illumination * 100).toFixed(2) + ' %',
    lunation: s.moon.lunation + '.' + String(Math.round(s.moon.lunation_fraction * 1000)).padStart(3, '0'),
    sunLon: s.bodies.sun.lon_deg.toFixed(4) + '°',
    p1: s.pulsars['J0437-4715'].toFixed(6),
    p2: s.pulsars['J1909-3744'].toFixed(6),
    p3: s.pulsars['B1937+21'].toFixed(6),
    t: grp(s.t, 2),
  };
  for (const [k, v] of Object.entries(vals)) {
    const el = document.querySelector(`[data-f="${k}"]`);
    if (el) el.textContent = v;
  }

  const disp = document.getElementById('fix-display');
  disp.textContent = r.display;
  disp.classList.add('settle');

  document.getElementById('fix-id').textContent = r.id;

  for (const id of ['fix-table', 'fix-id-row']) {
    const el = document.getElementById(id);
    el.classList.remove('opacity-0');
    el.classList.add('settle');
  }

  // Point the share link at this exact instant, so /stamp recomputes the same
  // name the visitor is looking at here.
  const share = document.getElementById('hero-share');
  if (share && s.scales?.utcMs != null) share.href = '/stamp?t=' + s.scales.utcMs;
} catch (err) {
  // Never leave the hero mid-sentence if the computation fails.
  document.getElementById('fix-display').textContent =
    'FIX-137 · stamp unavailable in this browser — the standard is at /work/fix137';
}
