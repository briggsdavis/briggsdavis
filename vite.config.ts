import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [tailwindcss(), react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: { tsconfigPaths: true },
  // The server bundle runs in netlify/functions/site.mjs and includes its dependencies.
  ...(isSsrBuild
    ? {
        build: { outDir: "dist-server", copyPublicDir: false },
        define: { "process.env.NODE_ENV": JSON.stringify("production") },
        ssr: { noExternal: true },
      }
    : {}),
}))
