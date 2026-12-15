import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite: the tool that runs the app while we code and builds it for production
export default defineConfig({
  plugins: [
    react(), // lets Vite understand JSX and React features
    tailwindcss(), // generates the CSS for the Tailwind classes we use
  ],
  server: {
    port: 5173, // must match CLIENT_ORIGIN in server/.env
  },
});
