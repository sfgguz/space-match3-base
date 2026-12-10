import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev-сервер: http://localhost:5173
// API берётся из VITE_API_URL (по умолчанию http://localhost:3001/api).
// Прокси не используем: Mini App в Telegram ходит напрямую на API по HTTPS,
// а локально запросы идут по VITE_API_URL.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 5173,
    host: true,
  },
});
