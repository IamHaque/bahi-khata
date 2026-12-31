import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // S-48 - split stable vendor groups out of the entry chunk. Pages
        // are left to Rollup: a named page chunk pulls its shared
        // dependencies in with it.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("react-router")) return "react-router";
          if (id.includes("@supabase")) return "supabase";
          if (id.includes("@tanstack")) return "react-query";
          if (id.includes("zod")) return "zod";
          return undefined;
        },
      },
    },
  },
});
