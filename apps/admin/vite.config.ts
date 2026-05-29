import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /packages\/db\/dist/],
    },
  },
  optimizeDeps: {
    include: ["@kixu/db"],
  },
});
