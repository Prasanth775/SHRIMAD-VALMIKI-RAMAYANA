// Debug: Find grief/death/loss related incidents in both indexes
import { SEVEN_KANDA_INCIDENTS } from "../lib/incidents/seven-kanda-index";
import { COMPREHENSIVE_SEVEN_KANDA_EVENTS } from "../lib/incidents/comprehensive-seven-kanda-index";

const pattern = /grief|death|died|mourn|loss|sorrow|bereav|bharata.*father|father.*died|father.*death|dasharatha.*died|cope|widow/i;

console.log("=== SEVEN_KANDA_INCIDENTS with grief/death themes ===");
for (const inc of SEVEN_KANDA_INCIDENTS) {
  if (
    pattern.test(inc.incidentTitle || "") ||
    pattern.test(inc.incidentSummary || "") ||
    (inc.keywords || []).some((k: string) => pattern.test(k))
  ) {
    console.log(`  ${inc.categoryId} | ${inc.incidentTitle}`);
    console.log(`    keywords: ${(inc.keywords || []).slice(0,10).join(", ")}`);
  }
}

console.log("\n=== COMPREHENSIVE_SEVEN_KANDA_EVENTS with grief/death themes ===");
for (const ev of COMPREHENSIVE_SEVEN_KANDA_EVENTS) {
  if (
    pattern.test(ev.title || "") ||
    pattern.test(ev.summary || "") ||
    (ev.keywords || []).some((k: string) => pattern.test(k)) ||
    (ev.domains || []).some((d: string) => pattern.test(d))
  ) {
    console.log(`  ${ev.categoryId} | ${ev.title}`);
    console.log(`    keywords: ${(ev.keywords || []).slice(0,10).join(", ")}`);
    console.log(`    domains: ${(ev.domains || []).join(", ")}`);
  }
}

console.log("\n=== Checking HP009 keyword match for 'lost father' query ===");
const grieveQuery = ["lost", "father", "recently", "cannot", "cope", "grief"];
for (const ev of COMPREHENSIVE_SEVEN_KANDA_EVENTS) {
  const kws = (ev.keywords || []).concat(ev.domains || []);
  const matches = grieveQuery.filter(w => kws.some((k: string) => k.toLowerCase().includes(w)));
  if (matches.length > 0) {
    console.log(`  ${ev.categoryId} | ${ev.title} — matched: ${matches.join(", ")}`);
  }
}
