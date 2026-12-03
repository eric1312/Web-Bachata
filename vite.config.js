import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Si no hay VITE_SITE_URL (por ejemplo en Vercel, donde no existe el archivo .env), usa la dirección que Vercel
// asigna al proyecto. Así el build nunca falla; después definí tu dominio real en las variables de entorno.
if (!process.env.VITE_SITE_URL) {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
  process.env.VITE_SITE_URL = vercel ? `https://${vercel}` : 'https://www.tu-dominio.com'
}

export default defineConfig({
  plugins: [react()],
  base: './', // funciona en cualquier hosting / subcarpeta
  // En desarrollo, las llamadas /api van al servidor de Node (npm run server)
  server: { proxy: { '/api': 'http://localhost:3001' } },
})