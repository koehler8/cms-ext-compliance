import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['test/**/*.spec.js'],
    // The framework reads `import.meta.env`, which only exists once Vite has
    // processed the file; packages in node_modules skip that by default.
    server: { deps: { inline: ['@koehler8/cms'] } },
  },
});
