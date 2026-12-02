import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" é necessário para o app funcionar dentro do WebView do Android
export default defineConfig({ base: "./", plugins: [react()] });
