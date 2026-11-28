// Syntax and integrity checks for The Lazem IDE (no dependencies).
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

let failures = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " " + name); if (!ok) failures++; };

const html = readFileSync("index.html", "utf8");
const app = readFileSync("app.js", "utf8");
const css = readFileSync("styles.css", "utf8");

check("index.html references app.js", html.includes('src="app.js"'));
check("index.html references styles.css", html.includes('href="styles.css"'));
check("sandboxed preview iframe present", html.includes('sandbox="allow-scripts"'));
check("app.js declares starter project", app.includes("var STARTER"));
check("app.js wires console hook", app.includes("CONSOLE_HOOK"));
check("app.js refuses unsupported run types honestly", app.includes("Cannot run"));
check("styles define dark purple/red theme", css.includes("#14091f") && css.includes("#e0315b"));

try { execFileSync(process.execPath, ["--check", "app.js"]); check("app.js parses as valid JavaScript", true); }
catch (e) { check("app.js parses as valid JavaScript", false); }

if (failures) { console.error(failures + " test(s) failed"); process.exit(1); }
console.log("All checks passed.");
