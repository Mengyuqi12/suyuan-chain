import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// /api 请求统一转发到业务后端 4000 端口
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
});
