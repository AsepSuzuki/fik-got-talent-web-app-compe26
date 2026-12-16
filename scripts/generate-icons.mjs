// Regenerate all Sibermula icon derivatives from the SVG masters in assets/.
// Requires rsvg-convert (librsvg) and ImageMagick (magick) on PATH.
import { execFileSync } from "node:child_process";

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit" });
}
function raster(source, size, out) {
  run("rsvg-convert", ["-w", String(size), "-h", String(size), source, "-o", out]);
}

const master = "assets/icon-sibermula.svg";
const fullbleed = "assets/icon-sibermula-fullbleed.svg";

raster(master, 512, "app/icon.png");
raster(master, 512, "public/icon-512.png");
raster(master, 192, "public/icon-192.png");
raster(fullbleed, 180, "app/apple-icon.png");
raster(fullbleed, 512, "public/icon-maskable-512.png");
run("cp", [master, "app/icon.svg"]);
run("magick", [
  "app/icon.png",
  "-define",
  "icon:auto-resize=64,48,32,16",
  "app/favicon.ico",
]);
console.log("Icons regenerated from", master, "and", fullbleed);
