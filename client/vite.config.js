import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import babelPluginReactCompiler from 'babel-plugin-react-compiler'

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [babelPluginReactCompiler],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})