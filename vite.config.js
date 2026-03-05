import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  server: {
    open: '/pages/index.html',
    port: 3000
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/pages/index.html'),
        login: resolve(__dirname, 'src/pages/login.html'),
        register: resolve(__dirname, 'src/pages/register.html'),
        dashboard: resolve(__dirname, 'src/pages/dashboard.html'),
        lesson: resolve(__dirname, 'src/pages/lesson.html'),
        profile: resolve(__dirname, 'src/pages/profile.html'),
        progress: resolve(__dirname, 'src/pages/progress.html'),
        settings: resolve(__dirname, 'src/pages/settings.html'),
        dictionary: resolve(__dirname, 'src/pages/dictionary.html')
      }
    }
  }
});
