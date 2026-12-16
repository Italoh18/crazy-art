
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Carrega variáveis de ambiente baseadas no modo atual
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    plugins: [
      react()
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    base: '/',
    define: {
      // Outras definições se necessário
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: 'index.html',
        },
        output: {
          // vendor-utils e vendor-canvas removidos: o helper de lazy-load do Vite caía dentro deles
          // e o main passava a baixar ~1,9 MB em todo primeiro acesso. Agora cada página puxa só o que usa.
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-ui': ['lucide-react', 'framer-motion'],
            'vendor-charts': ['recharts']
          }
        }
      },
    },
    server: {
      // Proxy removido para compatibilidade com Cloudflare Pages
    }
  };
});
