import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: {
    port: 5173,
    // The browser only ever talks to one origin. In dev Vite forwards /api to
    // the API process; in production the API process serves the built files.
    proxy: { "/api": { target: "http://localhost:8787", changeOrigin: true } },
  },
})
