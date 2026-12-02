import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@core': fileURLToPath(new URL('./src/core', import.meta.url)),
      '@config': fileURLToPath(new URL('./src/config', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // 浏览器类测试需要独占 Chromium 实例，串行执行避免资源竞争
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.ts'],
    },
  },
});
