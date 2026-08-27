import { defineConfig } from "tsup";
export default defineConfig({
  entry: { index: "src/index.ts", cli: "src/cli.ts" },
  format: ["esm", "cjs"],
  dts: { entry: "src/index.ts" },
  clean: true,
  sourcemap: true,
  target: "node20",
  minify: false,
  treeshake: true,
  banner: (ctx) => (ctx.format === "cjs" ? { js: "#!/usr/bin/env node" } : {}),
});
