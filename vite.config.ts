import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, "/");
          if (normalized.includes("/src/core/exporters/")) {
            return "core-exporters";
          }
          if (normalized.includes("/src/core/")) {
            return "core-weave";
          }
          if (normalized.includes("/src/presets/")) {
            return "presets-nusantara";
          }
          return undefined;
        },
      },
    },
  },
});
