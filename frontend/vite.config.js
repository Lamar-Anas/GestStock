import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Port fixe : l'API n'autorise que cette origine (CORS).
  server: { port: 5173, strictPort: true },
})
