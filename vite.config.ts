import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/mycoach/', // Configure subdirectory base path for GitHub Pages
  plugins: [react()],
  server: {
    host: true, // Bind to all network interfaces, allowing local IP access
    port: 5173
  }
})
