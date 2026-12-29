import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    esbuild: { jsx: "automatic" },
    server: {
      proxy: {
        "/api": env.VITE_API_BASE_URL || "http://127.0.0.1:4000",
      },
    },
  };
});
