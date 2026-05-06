import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // Windows에서 편집 + WSL에서 `npm run dev`일 때 파일 감시가 끊기면 옛 번들이 그대로 서빙됨
    watch: {
      usePolling: true,
      interval: 200,
    },
  },
});
