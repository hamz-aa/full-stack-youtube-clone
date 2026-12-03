import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Vendor code changes rarely: its own long-cached files, so an app
        // update does not make returning visitors re-download React.
        advancedChunks: {
          groups: [
            {
              name: "react",
              test: /node_modules[/\\](react|react-dom|scheduler)[/\\]/,
            },
            {
              name: "router",
              test: /node_modules[/\\](react-router|react-router-dom)[/\\]/,
            },
            { name: "http", test: /node_modules[/\\]axios[/\\]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    css: false,
  },
});
