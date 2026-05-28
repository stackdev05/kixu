import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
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
