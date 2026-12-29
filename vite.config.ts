import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const { TAURI_DEV_HOST: host } = loadEnv(mode, ".", "TAURI_DEV_HOST");

  return {
    plugins: [vue()],
    envPrefix: ["VITE_", "TAURI_ENV_PLATFORM"],
    clearScreen: false,
    server: {
      host: host || false,
      port: 1420,
      strictPort: true,
      hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
      watch: { ignored: ["**/src-tauri/**"] },
    },
  };
});
