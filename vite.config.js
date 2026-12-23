import { rmSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// El código está en web/ y la versión compilada queda en la raíz, que es lo que sirve GitHub Pages.
export default defineConfig({
  root: "web",
  base: "./",
  plugins: [react(), { name: "limpiar-assets", buildStart() { if (this.environment.mode === "build") rmSync("assets", { recursive: true, force: true }); } }],
  build: { outDir: "..", emptyOutDir: false }
});
