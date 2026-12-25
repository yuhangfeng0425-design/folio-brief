import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("bundle", { recursive: true });
copyFileSync("src/index.html", "bundle/index.html");
await build({
  entryPoints: ["src/app.js"],
  outfile: "bundle/app.js",
  bundle: true,
  minify: true,
  target: "es2022",
  legalComments: "inline",
});
