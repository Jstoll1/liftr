// Cache stamps per file: each ?v= is a 12 digit hash of that file's own
// content, so a deploy only makes phones download the files that changed.
// version.json and the build meta in index.html carry one hash of all the
// stamps together: phones reload only when something they load changed.
//
// Phones load minified copies (app.min.js, styles.min.css, ...), written
// here from the source files next to them (Dec 23: a third fewer bytes).
// Only whitespace, comments and syntax shrink: names stay, so an error
// report still says which function broke. Edit the source, never a .min.
//   node scripts/stamp.mjs          (needs esbuild: npm i --no-save esbuild)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const h12 = (buf) => String(BigInt("0x" + createHash("sha256").update(buf).digest("hex").slice(0, 15)) % 10n ** 12n).padStart(12, "0");
const REF = /([A-Za-z0-9_./-]+)\?v=\d{12}/g;
const restamp = (text) => text.replace(REF, (m, path) => existsSync(path) ? `${path}?v=${h12(readFileSync(path))}` : m);
let changed = 0;
const write = (file, text) => { if (!existsSync(file) || readFileSync(file, "utf8") !== text) { writeFileSync(file, text); changed += 1; } };

// The files the page loads. app.js last: it names the others.
const MIN = ["bowlblitz-ui.js", "ask-ui.js", "lightning-ui.js", "attract-facts.js", "history.js", "fantasy-ui.js", "sim.js", "gridcard.js", "admin.js", "console.js", "styles.css", "history.css", "themes/pro.css", "app.js"];
const minName = (f) => f.replace(/\.(js|css)$/, ".min.$1");
let esb = null;
try { esb = await import("esbuild"); } catch {}
if (!esb) console.warn("stamp: esbuild not found (npm i --no-save esbuild); the .min files are plain copies this time");
const shrink = async (file, code) => {
  if (!esb) return code;
  const r = await esb.transform(code, { loader: file.endsWith(".css") ? "css" : "js", minifyWhitespace: true, minifySyntax: true, legalComments: "none", target: "esnext", charset: "utf8" });
  return r.code;
};

// Source app.js keeps naming the source files (stamped), as before.
write("app.js", restamp(readFileSync("app.js", "utf8")));
for (const f of MIN) {
  let code = await shrink(f, readFileSync(f, "utf8"));
  // Inside the minified app, every file it loads is the minified one too.
  if (f === "app.js") code = code.replace(REF, (m, path) => (MIN.includes(path) ? `${minName(path)}?v=${h12(readFileSync(minName(path)))}` : m));
  write(minName(f), code);
}
let html = restamp(readFileSync("index.html", "utf8"));
const stamps = [...html.matchAll(/\?v=(\d{12})/g)].map((m) => m[1]).concat([...readFileSync("app.min.js", "utf8").matchAll(/\?v=(\d{12})/g)].map((m) => m[1]));
const build = h12(stamps.join(","));
html = html.replace(/<meta name="build" content="\d{12}" \/>/, `<meta name="build" content="${build}" />`);
write("index.html", html);
write("version.json", readFileSync("version.json", "utf8").replace(/"v":\s*"\d{12}"/, `"v": "${build}"`));
console.log(`build ${build}, ${changed} file(s) written${esb ? "" : " (not minified)"}`);
