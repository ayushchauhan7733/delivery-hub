import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The site is served from /delivery-hub/ on GitHub Pages
export default defineConfig({
  base: "/delivery-hub/",
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
});
