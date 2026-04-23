// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import netlifyPlugin from "@netlify/vite-plugin-tanstack-start";

// Usa o plugin Netlify no lugar do Cloudflare para deploy
export default defineConfig({
  cloudflare: false,
  plugins: [netlifyPlugin()],
});
