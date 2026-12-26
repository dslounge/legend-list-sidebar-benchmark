import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production'), __DEV__: 'false', global: 'globalThis' },
  resolve: {
    alias: [{ find: /^react-native$/, replacement: 'react-native-web' }],
    // FlashList ships its own files for the web. Without this, Vite takes the native ones and every row lands at the top.
    extensions: ['.web.mjs', '.web.js', '.web.ts', '.web.tsx', '.mjs', '.js', '.ts', '.tsx', '.json'],
  },
  build: { target: 'esnext', chunkSizeWarningLimit: 2000 },
})
