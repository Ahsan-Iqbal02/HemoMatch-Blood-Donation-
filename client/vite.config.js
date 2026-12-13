import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development, send API calls and live updates to the Express server.
    proxy: {
      '/api': 'http://localhost:5000',
      // Socket.io (live updates) uses a WebSocket connection, hence ws: true
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
});
