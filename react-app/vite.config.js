import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // El .env de la raíz sirve a las dos apps: misma configuración de Firebase.
  envDir: "..",
  test: {
    environment: "jsdom",
  },
});
