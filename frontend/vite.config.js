import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export default defineConfig(({ mode }) => ({
  define:
    mode === "e2e"
      ? { "import.meta.env.VITE_API_BASE": JSON.stringify("") }
      : {},
  plugins: [
    react(),
    {
      name: "offline-shell",
      apply: "build",
      async writeBundle({ dir }, bundle) {
        const assets = Object.keys(bundle)
          .filter((name) => /\.(js|css|woff2?)$/.test(name))
          .map((name) => "/" + name)
          .sort();
        const template = await readFile("public/sw.js", "utf8");
        const revision = createHash("sha256")
          .update(template)
          .update(JSON.stringify(assets))
          .update(String(bundle["index.html"]?.source))
          .digest("hex")
          .slice(0, 16);
        await writeFile(
          path.join(dir, "sw.js"),
          template
            .replace("__REVISION__", revision)
            .replace("__ASSETS__", JSON.stringify(assets)),
        );
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api":
        loadEnv(mode, process.cwd()).VITE_API_PROXY || "http://localhost:4000",
    },
  },
}));
