import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  // El .env de la raíz sirve a las dos apps: misma configuración de Firebase.
  envDir: "..",
  test: {
    environment: "jsdom",
  },
});
