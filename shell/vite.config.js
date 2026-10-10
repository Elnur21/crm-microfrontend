import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'

// Remote locations come from env vars (see .env.example) so the same shell
// build can point at local, staging or production remotes.
const DEFAULT_REMOTES = {
  customers: 'http://localhost:5001',
  deals: 'http://localhost:5002',
  dashboard: 'http://localhost:5003',
  reports: 'http://localhost:5004',
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const remoteBase = Object.fromEntries(
    Object.entries(DEFAULT_REMOTES).map(([name, fallback]) => [
      name,
      (env[`VITE_REMOTE_${name.toUpperCase()}`] || fallback).replace(/\/$/, ''),
    ]),
  )

  return {
    plugins: [
      react(),
      federation({
        name: 'shell',
        remotes: Object.fromEntries(
          Object.entries(remoteBase).map(([name, base]) => [name, `${base}/remoteEntry.js`]),
        ),
        shared: {
          react: { requiredVersion: '^18.3.1' },
          'react-dom': { requiredVersion: '^18.3.1' },
        },
      }),
    ],
    define: {
      // Exposed to the Settings → System status panel.
      __REMOTES__: JSON.stringify(remoteBase),
    },
    build: {
      target: 'esnext',
      modulePreload: false,
      cssCodeSplit: false,
    },
    server: {
      port: 5000,
      strictPort: true,
      cors: true,
    },
    preview: {
      port: 5000,
      strictPort: true,
      cors: true,
    },
  }
})
