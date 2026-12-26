import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {__VERCEL_DEPLOYMENT__: JSON.stringify(process.env.VERCEL === "1")},
  server: {
    proxy: {
      "/api": "http://127.0.0.1:3001",
      "/socket.io": {target: "http://127.0.0.1:3001", ws: true},
    },
  },
});
