import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Start with: npm run dev  ->  http://localhost:5175
export default defineConfig({
  plugins: [react()],
  server: { port: 5175 },
})
