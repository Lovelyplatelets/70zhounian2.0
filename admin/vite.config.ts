import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5174,
  },
  define: {
    __API_BASE__: JSON.stringify(process.env.VITE_API_BASE || 'https://service-zhounian-8gwpmgtkb16bba0a.tcloudbaseapp.com/api'),
  },
});
