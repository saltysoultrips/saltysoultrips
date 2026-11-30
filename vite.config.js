import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Enable minification
    minify: "esbuild",
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Optimize chunks
    rollupOptions: {
      output: {
        // Separate vendor chunks (cached for a year, shared across pages).
        // A function is used so sub-paths like react-dom/client are matched too.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react-vendor";
          if (/node_modules[\\/](react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return "router-vendor";
          if (/node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return "motion-vendor";
          if (/node_modules[\\/]react-hook-form[\\/]/.test(id)) return "form-vendor";
          if (/node_modules[\\/](i18next|react-i18next|react-helmet-async|react-fast-compare|invariant|shallowequal)[\\/]/.test(id)) return "app-vendor";
          return undefined;
        },
      },
    },
    // Increase chunk size warning limit (optional)
    chunkSizeWarningLimit: 1000,
  },
  // Optimize dependencies
  optimizeDeps: {
    include: ["react", "react-dom", "framer-motion", "react-hook-form"],
  },
});
