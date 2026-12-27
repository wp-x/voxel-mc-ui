import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: "dist-lib",
    emptyOutDir: true,
    copyPublicDir: false,
    lib: {
      entry: {
        index: "src/lib/index.ts",
        web: "src/lib/web/index.ts",
        video: "src/lib/video/index.ts",
        "tailwind-preset": "src/lib/tailwind-preset.ts",
      },
      formats: ["es", "cjs"],
      fileName: (format, entryName) =>
        format === "es" ? `${entryName}.js` : `${entryName}.cjs`,
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime"],
      output: {
        exports: "named",
        banner: (chunk) =>
          chunk.name === "tailwind-preset" ? "" : '"use client";\n',
      },
    },
  },
});
