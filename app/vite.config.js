import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // Écoute sur toutes les interfaces pour que d’autres appareils du LAN
    // puissent ouvrir http://VOTRE_IP:5173 (avec le pare-feu ouvert).
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Évite le blocage quand on ouvre le site via l’IP locale (192.168.x.x).
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
})
