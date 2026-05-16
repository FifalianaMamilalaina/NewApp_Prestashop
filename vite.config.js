import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost/prestashop_edition_classic_version_8.2.6',
        changeOrigin: true,
        secure: false,
      },
      '/stock-api': {
        target: 'http://localhost/prestashop_edition_classic_version_8.2.6/stock_update.php',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
