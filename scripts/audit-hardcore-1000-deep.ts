import fs from "fs";

const d = JSON.parse(fs.readFileSync("reports/hardcore_1000_eval.json", "utf-8"));
const fc = d.failedCases;

console.log("=== 1. ALL 15 FALSE CONTROLS ===");
for (const r of fc.falseControls) {
  console.log(`  ${r.id} [${r.adversarialStyle}|${r.lang}] sit=${r.situationType} got=${JSON.stringify(r.top3)} :: ${r.question}`);
}

const nm = fc.noMatch as any[];
const nmBySit: Record<string, number> = {};
for (const r of nm) {
  const k = r.situationType || "null";
  nmBySit[k] = (nmBySit[k] || 0) + 1;
}
console.log("\n=== 2. NO_MATCH (207) BY situationType ===");
console.log(nmBySit);

console.log("\n=== SAMPLE NO_MATCH (first 25) ===");
for (const r of nm.slice(0, 25)) {
  console.log(`  ${r.id} [${r.category25}|${r.adversarialStyle}|${r.lang}] sit=${r.situationType} :: ${r.question}`);
}

const t3 = fc.top3Miss as any[];
const inPool = t3.filter((r) => r.poolHit).length;
const notInPool = t3.filter((r) => !r.poolHit).length;
console.log("\n=== 3. TOP-3 MISSES (193) POOL BREAKDOWN ===");
console.log({ total: t3.length, inPoolButMisranked: inPool, absentFromPool: notInPool });

console.log("\n=== SAMPLE TOP-3 MISSES (first 25) ===");
for (const r of t3.slice(0, 25)) {
  console.log(`  ${r.id} [${r.category25}|${r.lang}] pool=${r.poolHit} sit=${r.situationType} got=${JSON.stringify(r.top3)} exp=${JSON.stringify(r.expectedIncidents)} :: ${r.question}`);
}
