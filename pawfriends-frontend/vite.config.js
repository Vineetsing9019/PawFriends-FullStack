import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Start with: npm run dev  ->  http://localhost:5175
export default defineConfig({
  // On GitHub Pages the site lives under /PawFriends-FullStack/ (set by the deploy workflow)
  base: process.env.VITE_BASE || "/",
  plugins: [react()],
  server: { port: 5175 },
})
