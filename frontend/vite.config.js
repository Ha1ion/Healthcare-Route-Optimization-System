import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000, // 我們指定開發伺服器跑在 3000 port
    proxy: {
      // 這是你之後串接真實後端的關鍵
      // 把所有 /api 的請求，轉發到跑在 5000 port 的後端
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      }
    }
  }
})