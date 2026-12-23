import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The public address of the site, for link previews (og:image must be a full link)
export const SITE_URL = process.env.VITE_SITE_URL || 'https://vineetsing9019.github.io/PawFriends-FullStack/'

// Start with: npm run dev  ->  http://localhost:5175
export default defineConfig({
  // On GitHub Pages the site lives under /PawFriends-FullStack/ (set by the deploy workflow)
  base: process.env.VITE_BASE || "/",
  plugins: [
    react(),
    { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', SITE_URL) },
  ],
  server: { port: 5175 },
})
