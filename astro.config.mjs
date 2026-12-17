// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://gadgetpantry.vercel.app', // <-- change to your domain (same as SITE.url in src/config.ts)
  trailingSlash: 'always',
  integrations: [sitemap()],
});
