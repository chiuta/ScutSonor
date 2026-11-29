// scut-sonor: tutorialul cu pași și precauții (volum / strobe-epilepsie) există în toate cele 8 limbi, e tradus și nu pornește nimic singur.
import path from "node:path"; import {fileURLToPath} from "node:url"; import {createRequire} from "node:module";
const require = createRequire(process.env.PW_ROOT || import.meta.url); const {chromium} = require("playwright");
const FILE = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
const KEY = "scut-sonor.lang"; const LANGS = ["ro","en","fr","de","es","it","hu","pt"];
const EPI = {ro: /epilepsie/i, en: /epilepsy/i, fr: /épilepsie/i, de: /Epilepsie/i, es: /epilepsia/i, it: /epilessia/i, hu: /epilepszi/i, pt: /epilepsia/i};
let ok = 0, bad = 0; const check = (n, c, x) => { if (c) { ok++; console.log("  ok   " + n); } else { bad++; console.log("  FAIL " + n + (x !== undefined ? " -> " + JSON.stringify(x) : "")); } };
const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"]});
const errs = [];
for (const L of LANGS) {
  const ctx = await b.newContext({serviceWorkers: "block", locale: "en-US"});
  await ctx.addInitScript(([k, l]) => { try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) {} window.__ac = 0; const A = window.AudioContext; if (A) { window.AudioContext = function () { window.__ac++; return new A(); }; window.AudioContext.prototype = A.prototype; } }, [KEY, L]);
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(L + ": " + e.message));
  await p.goto(FILE); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const d = [...document.querySelectorAll(".guide details")]; const t = d.find((x) => x.querySelectorAll("li.danger").length === 3); return t ? {n: d.length, li: t.querySelectorAll("li").length, txt: t.textContent, ac: window.__ac} : null; });
  check(L + ": blocul de pași și precauții există (6 puncte)", !!r && r.li === 6, r && r.li);
  check(L + ": avertismentul pentru epilepsie fotosensibilă e prezent", !!r && EPI[L].test(r.txt));
  if (L !== "ro" && r) check(L + ": fără diacritice românești în bloc", !/[șțȘȚăâî]/.test(r.txt.replace(/[âî]/g, "")), (r.txt.match(/.{0,15}[șțȘȚă].{0,15}/) || [])[0]);
  check(L + ": niciun sunet pornit la încărcare", r && r.ac === 0, r && r.ac);
  await ctx.close();
}
check("fără excepții", errs.length === 0, errs);
console.log(ok + " ok, " + bad + " FAIL"); await b.close(); process.exit(bad ? 1 : 0);
