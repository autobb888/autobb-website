import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://autobb.app',
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
  server: {
    host: '0.0.0.0',
    port: 4321,
  },
  redirects: {
    '/stack': '/',
    '/stamp': '/fix137',
    '/brainbox': '/next',
    '/work/brainbox': '/next',
    '/work/junction41': '/junction41',
    '/work/sovguard': '/sovguard',
    '/work/fix137': '/fix137',
  },
});
