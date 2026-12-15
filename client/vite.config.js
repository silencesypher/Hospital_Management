import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite: the tool that runs the app while we code and builds it for production
export default defineConfig({
  plugins: [react()], // lets Vite understand JSX and React features
  server: {
    port: 5173, // must match CLIENT_ORIGIN in server/.env
  },
});
