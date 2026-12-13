// Esc oprește emisia; intensitatea se păstrează între sesiuni și valorile corupte se ignoră.
// Rulare: PW_ROOT=/opt/npm-tools/package.json node tests/keys-vol.test.mjs
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
const require = createRequire(process.env.PW_ROOT || import.meta.url);
const {chromium} = require("playwright");
const FILE = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
const b = await chromium.launch({args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]});
const ctx = await b.newContext({serviceWorkers: "block"});
const p = await ctx.newPage(); let fail = 0;
const chk = (n, c, x) => { console.log((c ? "ok  " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); if (!c) fail = 1; };
await p.goto(FILE); await p.waitForTimeout(500);
await p.click("#emit"); await p.waitForTimeout(200);
chk("emite", (await p.getAttribute("#emit", "aria-pressed")) === "true");
await p.keyboard.press("Escape"); await p.waitForTimeout(200);
const st = [await p.getAttribute("#emit", "aria-pressed"), await p.textContent("#status")]; chk("Esc oprește", st[0] === "false" && !/EMIT/i.test(st[1]), st);
await p.evaluate(() => { const v = document.getElementById("vol"); v.value = "40"; v.dispatchEvent(new Event("input", {bubbles: true})); v.dispatchEvent(new Event("change", {bubbles: true})); });
await p.reload(); await p.waitForTimeout(400);
chk("intensitate păstrată", (await p.inputValue("#vol")) === "40" && (await p.textContent("#volOut")) === "40%", await p.inputValue("#vol"));
for (const bad of ["9999", "abc", "-3", "0"]) {
  await p.evaluate((v) => localStorage.setItem("scut-sonor.vol", v), bad); await p.reload(); await p.waitForTimeout(300);
  chk("valoare coruptă ignorată: " + bad, (await p.inputValue("#vol")) === "90", await p.inputValue("#vol"));
}
await b.close(); process.exit(fail);
