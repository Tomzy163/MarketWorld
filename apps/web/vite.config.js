import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const appDir = fileURLToPath(new URL('.', import.meta.url));
  const env = loadEnv(mode, appDir, 'VITE_');
  const port = Number(env.VITE_DEV_PORT || 5173);
  const host = env.VITE_DEV_HOST || 'localhost';

  return {
    envDir: appDir,
    resolve: { alias: { '@': resolve(appDir, 'src') } },
    plugins: [vue()],
    server: {
      host,
      port,
      proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } },
    },
    preview: {
      host,
      port,
    },
    build: {
      sourcemap: false,
    },
    esbuild: {
      drop: ['console', 'debugger'],
    },
  };
});
