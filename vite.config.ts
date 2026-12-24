import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // keep Host header: API compares it with Origin
    proxy: { "/api": { target: "http://127.0.0.1:8787", changeOrigin: false } },
  },
});
