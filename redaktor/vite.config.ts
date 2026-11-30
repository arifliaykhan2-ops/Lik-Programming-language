import { defineConfig } from "vite";

// «soruş» waits for the answer with Atomics.wait, which needs a cross-origin
// isolated page. The dev server sends the headers itself; on static hosting
// (GitHub Pages) public/coi-sw.js adds them.
const isolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  server: { headers: isolation },
  preview: { headers: isolation },
  worker: { format: "es" },
  build: { outDir: "dist", emptyOutDir: true, target: "es2022", chunkSizeWarningLimit: 800 },
});
