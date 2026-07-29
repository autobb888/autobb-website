/**
 * /stamp — recomputes a FIX-137 stamp for a shared instant (?t=<unix ms>) or,
 * with no parameter, for the moment the page loaded. Then lets the visitor copy
 * a permalink to that exact instant.
 *
 * Lives in public/ and loads with is:inline for the same reason as the hero:
 * the site ships `script-src 'self'` with no 'unsafe-inline'. Runs offline (no
 * witness fetch), so the name is a pure function of the instant and every copied
 * link recomputes byte-identically for whoever opens it.
 */
import fix137 from '/fix137.js';

const grp = (n, d = 3) =>
  Number(n).toFixed(d).replace(/\B(?=(\d{3})+(?!\d)(?=\.))/g, ' ');

const params = new URLSearchParams(location.search);
const raw = params.get('t');
const shared = raw != null && /^\d+$/.test(raw);
const at = shared ? Number(raw) : Date.now();

const banner = document.getElementById('stamp-banner');

try {
  const r = await fix137({ at });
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

  // Canonicalise the address bar to the exact instant, so a refresh — or copying
  // straight from the URL bar — resolves to this same stamp.
  const url = new URL(location.href);
  url.searchParams.set('t', String(s.scales.utcMs));
  history.replaceState(null, '', url);

  if (banner) {
    const when = new Date(s.scales.utcMs).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    banner.textContent = shared
      ? 'A moment someone shared with you — ' + when + '. Recomputed here from nothing but the sky.'
      : 'The moment you arrived — ' + when + '. Copy the link and anyone recomputes this identical name.';
  }

  const btn = document.getElementById('copy-link');
  if (btn) {
    btn.addEventListener('click', async () => {
      const label = btn.querySelector('[data-label]');
      try {
        await navigator.clipboard.writeText(url.toString());
        const prev = label.textContent;
        label.textContent = 'link copied';
        setTimeout(() => { label.textContent = prev; }, 1800);
      } catch {
        // Clipboard blocked (insecure context / denied): reveal the URL to select.
        const inp = document.getElementById('share-url');
        if (inp) { inp.value = url.toString(); inp.hidden = false; inp.select(); }
      }
    });
  }
} catch (err) {
  document.getElementById('fix-display').textContent =
    'FIX-137 · stamp unavailable in this browser — the standard is at /work/fix137';
  if (banner) banner.textContent = 'This browser could not run the computation.';
}
