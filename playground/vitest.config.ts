import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// What jsdom can't say, in a real browser: the catalogue measured as a page lays it out.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Found late, a dependency is bundled during the run, which reloads the page under a test.
  optimizeDeps: {
    include: [
      // Reached through the design system, which is linked.
      ...[
        '@dnd-kit/core',
        '@dnd-kit/modifiers',
        '@dnd-kit/sortable',
        '@dnd-kit/utilities',
        '@viselect/vanilla',
        'class-variance-authority',
        'pdfjs-dist',
        'clsx',
        'radix-ui',
        'react-dropzone',
        'tailwind-merge',
      ].map((name) => `@ismou-workspace/ui > ${name}`),
      '@phosphor-icons/react',
      'react-dom/client',
    ],
  },
  test: {
    include: ['test/**/*.browser.test.tsx'],
    // One page at a time: the viewport is the window's.
    fileParallelism: false,
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }],
    },
  },
});
