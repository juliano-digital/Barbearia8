import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { mkdir, rename } from "node:fs/promises";
import path from "node:path";

function pwaWorker(filename: string, scope: string) {
  return VitePWA({
    strategies: "injectManifest",
    srcDir: "pwa",
    filename,
    scope,
    manifest: false,
    injectRegister: false,
    injectManifest: {
      globPatterns: ["**/*.{js,css,html}"],
      globIgnores: ["sw.js", "admin/sw.js"],
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
    },
  });
}

function placeAdminServiceWorker() {
  return {
    name: "place-admin-service-worker",
    apply: "build" as const,
    closeBundle: {
      order: "post" as const,
      async handler() {
        const outputDirectory = path.resolve(process.cwd(), "dist");
        const adminDirectory = path.join(outputDirectory, "admin");
        await mkdir(adminDirectory, { recursive: true });
        await rename(
          path.join(outputDirectory, "admin-sw.js"),
          path.join(adminDirectory, "sw.js"),
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    pwaWorker("sw.js", "/"),
    pwaWorker("admin-sw.js", "/admin/"),
    placeAdminServiceWorker(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
  },
});
