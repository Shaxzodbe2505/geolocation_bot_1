import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
  },
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(
      process.env.VITE_API_URL || 'https://geolocationbot1-production.up.railway.app/api'
    ),
    'import.meta.env.VITE_MAPBOX_TOKEN': JSON.stringify(
      process.env.VITE_MAPBOX_TOKEN || 'pk.eyJ1Ijoic2hheHpvZGJlIiwiYSI6ImNtbGc3YzBvazBhOXMzZHNoa2tsNmg0ZHAifQ.e2DU3BV89KzreGk0svTaQg'
    ),
  },
});
