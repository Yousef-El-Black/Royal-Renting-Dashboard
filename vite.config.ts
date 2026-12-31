import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  // Without it, the published dashboard would call the visitor's own computer.
  if (
    command === "build" &&
    !loadEnv(mode, process.cwd(), "VITE_").VITE_API_URL
  ) {
    throw new Error(
      "Set VITE_API_URL to the server's address before building, such as https://api.example.com/api",
    );
  }
  return { plugins: [react(), tailwindcss()] };
});
