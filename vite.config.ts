// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import path from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    plugins: [{
      name: "workers-runtime",
      resolveId(id) {
        if (id === "cloudflare:workers") return { id, external: true };
        return null;
      },
    }],
    resolve: {
      // React Email precisa da cópia 4.5.0 de «entities»; uma cópia mais nova quebra o servidor.
      alias: [
        { find: "entities/lib/decode.js", replacement: path.resolve(import.meta.dirname, "node_modules/entities/lib/decode.js") },
        { find: "entities/lib/encode.js", replacement: path.resolve(import.meta.dirname, "node_modules/entities/lib/encode.js") },
        { find: /^entities$/, replacement: path.resolve(import.meta.dirname, "node_modules/entities") },
      ],
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
