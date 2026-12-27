import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// The public address of the site, for link previews (og:image must be a full link)
export const SITE_URL = process.env.VITE_SITE_URL || 'https://vineetsing9019.github.io/PawFriends-FullStack/'

// The API the site talks to, for <link rel="preconnect"> in index.html: VITE_API_URL when it is set
// (shell or .env file), else the free online demo server.
function apiOrigin(mode) {
  const url = process.env.VITE_API_URL || loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || 'https://pawfriends-demo-api.onrender.com';
  try { return new URL(url).origin; } catch { return 'https://pawfriends-demo-api.onrender.com'; }
}

// Start with: npm run dev  ->  http://localhost:5175
// true when the build knows its API (VITE_API_URL): index.html then asks for the first screen's data early
function apiKnown(mode) {
  return !!(process.env.VITE_API_URL || loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL);
}

export default defineConfig(({ mode, command }) => ({
  // On GitHub Pages the site lives under /PawFriends-FullStack/ (set by the deploy workflow)
  base: process.env.VITE_BASE || "/",
  plugins: [
    react(),
    { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', SITE_URL).replaceAll('%API_ORIGIN%', apiOrigin(mode)).replaceAll('%API_EARLY%', String(command === 'build' && apiKnown(mode))) },
  ],
  server: { port: 5175 },
  build: {
    // the published site has no console.* and no debugger (Vite 8 minifies with Oxc through Rolldown)
    rolldownOptions: { output: { minify: { compress: { dropConsole: true, dropDebugger: true } } } },
  },
}))
