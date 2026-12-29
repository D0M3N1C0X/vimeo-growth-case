// The interactive model in English and Italian: the two dictionaries in web/model/app.js carry the same keys and the
// same placeholders, every slider has a label, and there is one label per test design in web/model/model.js.
import { readFileSync } from "node:fs";
import { DESIGNS } from "../../web/model/model.js";

const root = new URL("../../", import.meta.url);
const app = readFileSync(new URL("web/model/app.js", root), "utf8");
const T = new Function(`return ${app.slice(app.indexOf("const T = {") + 10, app.indexOf("\nconst i18n")).trim().replace(/;$/, "")};`)();
const inputs = JSON.parse(readFileSync(new URL("web/model/inputs.json", root), "utf8"));
let checks = 0, failures = 0;
const ok = (c, what) => { checks++; if (!c) { failures++; console.error("missing:", what); } };
const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
for (const k of Object.keys(T.en)) { ok(k in T.it, `Italian for "${k}"`); ok(holes(T.en[k]) === holes(T.it[k]), `placeholders of "${k}"`); }
for (const k of Object.keys(T.it)) ok(k in T.en, `English for "${k}"`);
for (const k of [...Object.keys(inputs.sliders), ...Object.keys(inputs.test_sliders)]) ok(T.en[k] && T.it[k], `label for slider ${k}`);
DESIGNS.forEach(([name], i) => ok(T.en[`d${i}`] === name, `English label of design ${i} is "${name}"`));
ok(!T.en[`d${DESIGNS.length}`], "no label for a design that does not exist");
console.log(`${checks - failures} of ${checks} checks pass`);
process.exit(failures ? 1 : 0);
