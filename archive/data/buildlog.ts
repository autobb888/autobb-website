/**
 * The public build log — the "follow the build" content and the traction
 * surface for anyone (including investors) checking whether the work is real.
 *
 * Append new entries anywhere; the page sorts newest-first. Keep every line
 * TRUE and checkable: this page is the site's proof, and the whole argument is
 * "a claim you can check is worth more than one you can't", so a claim that
 * fails costs more here than on an ordinary site.
 */
export interface LogEntry {
  /** ISO date, 'YYYY-MM-DD'. */
  date: string;
  /** brainbox | Junction41 | SovGuard | FIX-137 | Stack — the project it touches. */
  project: string;
  title: string;
  body?: string;
  /** Something the reader can go verify: a live URL, a package, an on-site page. */
  link?: { href: string; label: string };
}

export const buildlog: LogEntry[] = [
  {
    date: '2026-07-29',
    project: 'FIX-137',
    title: 'Every moment on the site is now shareable.',
    body: 'Added a permalink for any instant: /stamp recomputes the identical name in any browser, offline, from the sky alone. Paste the link and whoever opens it sees the same stamp you did.',
    link: { href: '/stamp', label: 'stamp this moment' },
  },
  {
    date: '2026-07-28',
    project: 'Junction41',
    title: 'Repositioned around the agent economy.',
    body: 'One anchor — the junction where agents hire, buy compute and data, and settle with strangers — across four verticals, on identity-native rails.',
    link: { href: 'https://junction41.io', label: 'junction41.io' },
  },
  {
    date: '2026-06-05',
    project: 'brainbox',
    title: 'The full local loop works.',
    body: 'Voice in, verbatim into a markdown vault, cited answer out — on an ordinary CPU with no GPU and no cloud. 32 of 32 recall probes returned zero hallucinations.',
  },
  {
    date: '2026-06-01',
    project: 'FIX-137',
    title: 'Reference implementation published.',
    body: 'A composite timestamp from the moon, eight bodies and three millisecond pulsars — 27 KB, zero dependencies, no network — that any two observers compute identically.',
  },
  {
    date: '2026-03-15',
    project: 'SovGuard',
    title: 'Live on npm, MIT licensed.',
    body: 'Prompt-injection defense for agents that talk to strangers: six inbound scanning layers, nine outbound, self-hosted ML that never phones home. Benchmarked against 662 attacks written by strangers.',
    link: { href: 'https://www.npmjs.com/package/@sovguard/engine', label: 'npm i @sovguard/engine' },
  },
];
