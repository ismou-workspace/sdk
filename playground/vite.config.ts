import { ismouPage } from '@ismou-workspace/ui/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss(), ismouPage('settings')],
  server: { port: 5199, strictPort: true },
});
