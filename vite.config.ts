import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';

// Fonts stay as files so the CSP can keep font-src to 'self'.
export default defineConfig({ plugins: [react(), cloudflare()], build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1000 } });
