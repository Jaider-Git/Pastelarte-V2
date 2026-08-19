import { readdirSync } from "node:fs";
import { basename, resolve } from "node:path";
import { defineConfig } from "vite";

const paginas = Object.fromEntries(
  readdirSync(import.meta.dirname)
    .filter(nombre => nombre.endsWith(".html"))
    .map(nombre => [basename(nombre, ".html"), resolve(import.meta.dirname, nombre)])
);

export default defineConfig({
  build: {
    rollupOptions: { input: paginas }
  }
});
