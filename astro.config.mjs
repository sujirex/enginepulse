// @ts-check
import { defineConfig } from 'astro/config';

// EnginePulse: static Astro build + Pages Functions on Cloudflare Pages, served at enginepulse.sujikumar.com.
export default defineConfig({
  site: 'https://enginepulse.sujikumar.com',
  output: 'static',
  outDir: './dist',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  trailingSlash: 'ignore',
});
