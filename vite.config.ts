import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import pkg from "./package.json" with { type: "json" };

const fonts: Plugin = {
  name: "fonts",
  enforce: "pre",
  // woff2 is enough for every browser that runs the site: leave the older copies out
  transform: (code, id) =>
    /@fontsource.*\.css/.test(id) ? { code: code.replace(/,\s*url\([^)]+\.woff\)\s*format\(['"]woff['"]\)/g, ""), map: null } : undefined,
  // the Open Font License asks for its text to travel with the fonts
  generateBundle() {
    const source = Object.keys(pkg.devDependencies)
      .filter((name) => name.startsWith("@fontsource"))
      .map((name) => `${name}\n\n${readFileSync(`node_modules/${name}/LICENSE`, "utf8").trim()}\n`)
      .join(`\n${"=".repeat(80)}\n\n`);
    this.emitFile({ type: "asset", fileName: "fonts.LICENSE.txt", source });
  },
};

export default defineConfig({
  plugins: [react(), fonts],
  build: {
    // a font inside the stylesheet would be refused by the Content-Security-Policy
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
  },
  server: {
    // keep Host header: API compares it with Origin
    proxy: { "/api": { target: "http://127.0.0.1:8787", changeOrigin: false } },
  },
});
