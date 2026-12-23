// Run after npm run build. Embed the single Vite entry point, style sheet and sprite atlases.
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
let page = read("index.html");
const css = page.match(/<link [^>]*href="\.\/([^"]+\.css)"[^>]*>/);
const js = page.match(/<script [^>]*src="\.\/([^"]+\.js)"[^>]*><\/script>/);
if (!css || !js) throw Error("Expected a relative Vite entry and stylesheet");
const style = read(css[1]).replace(
  /\.\/([\w-]+\.webp)/g,
  (_, name) =>
    "data:image/webp;base64," +
    readFileSync("dist/assets/" + name).toString("base64"),
);
page = page
  .replace(css[0], () => "<style>" + style + "</style>")
  .replace(js[0], () => '<script type="module">' + read(js[1]) + "</script>");
page = page.replace(/`([^`]*?)([\w-]+\.m4a)`/g, (_, path, name) => "`data:audio/mp4;base64," + readFileSync("dist/assets/" + name).toString("base64") + "`");
page = page.replace(/\.\/([\w-]+\.woff2)/g, (_, name) => "data:font/woff2;base64," + readFileSync("dist/assets/" + name).toString("base64"));
const badge = "data:image/png;base64," + readFileSync("dist/icon.png").toString("base64");
page = page.replaceAll("./icon.png", badge);
writeFileSync(process.argv[2] || "The-Last-Artificer.html", page);
