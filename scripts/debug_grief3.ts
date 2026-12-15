// Debug: Search for Bharata/father-death incidents and Q21 token analysis
import { SEVEN_KANDA_INCIDENTS } from "../lib/incidents/seven-kanda-index";
import { COMPREHENSIVE_SEVEN_KANDA_EVENTS } from "../lib/incidents/comprehensive-seven-kanda-index";
import { extractKeywords, normalizeToken, calculateKeywordScore, convertIncidentToRecord, convertComprehensiveEventToRecord } from "../lib/retrieval";

const q21 = "I lost my father recently and I cannot cope with the grief";

console.log("=== Q21 token analysis ===");
// manually check
const words = q21.toLowerCase().split(/\s+/);
const stopList = new Set(["a","an","the","in","on","at","to","for","with","from","by","about","as","into","through","during","before","after","above","below","of","is","am","are","was","were","be","been","being","have","has","had","do","does","did","can","could","should","would","will","shall","may","how","what","why","when","where","who","which","tell","me","explain","give","us","we","i","you","my","your","his","her","their","our","ramayana","ramayanam","valmiki","teach","learn","according","write","please","some","any","like","just","get","make","take","one","and","say","says","said","help","way","deal","dealing","cope","coping","overcome","overcoming","face","facing","handle","handling","question","questions","but","keep","kept","while","also","even","more","most","so","such","than","too","want","wanted","wants","start","starting","started","new","try","trying","tried","naaku","naku","nenu","tho","to","lo","aipoindi","ayindi","undi","undhi","unnadu","unnadi","unnaanu","unnanu","ela","eela","enti","endi","em","emi","cheyali","chesukovali","ante","ani","mari","kani","gani","chala","chaala","ki","ku","ga","gaa","valana","valla","kuda","kooda","inka"]);

for (const w of words) {
  const isStop = stopList.has(w);
  const norm = normalizeToken(w);
  console.log(`  "${w}" → norm="${norm}" stop=${isStop}`);
}

console.log("\n=== All CAT incidents with 'grief', 'loss', 'sorrow', 'mourn' keywords ===");
for (const inc of SEVEN_KANDA_INCIDENTS) {
  const kws = inc.keywords || [];
  if (kws.some((k: string) => /grief|loss|sorrow|mourn|bereav|father|died/i.test(k)) || 
      /grief|sorrow|mourn/i.test(inc.incidentTitle || "")) {
    const rec = convertIncidentToRecord(inc);
    const { score, matchedTerms } = calculateKeywordScore(q21, rec);
    console.log(`  ${inc.categoryId} | "${inc.incidentTitle}" → score=${score.toFixed(3)} matched=[${matchedTerms.join(",")}]`);
    console.log(`    kws: ${kws.slice(0,8).join(", ")}`);
  }
}

console.log("\n=== All HP/EVT incidents with grief domains/keywords ===");
for (const ev of COMPREHENSIVE_SEVEN_KANDA_EVENTS) {
  const kws = ev.keywords || [];
  const doms = ev.domains || [];
  if (kws.some((k: string) => /grief|loss|sorrow|mourn/i.test(k)) || doms.some((d: string) => /grief|loss/i.test(d))) {
    const rec = convertComprehensiveEventToRecord(ev);
    const { score, matchedTerms } = calculateKeywordScore(q21, rec);
    console.log(`  ${ev.categoryId} | "${ev.title}" → score=${score.toFixed(3)} matched=[${matchedTerms.join(",")}]`);
  }
}

console.log("\n=== Top 10 all-incidents for Q21 ===");
const allScored: Array<{id: string, title: string, score: number}> = [];
for (const inc of SEVEN_KANDA_INCIDENTS) {
  const rec = convertIncidentToRecord(inc);
  const { score } = calculateKeywordScore(q21, rec);
  if (score > 0) allScored.push({ id: inc.categoryId, title: inc.incidentTitle || "", score });
}
for (const ev of COMPREHENSIVE_SEVEN_KANDA_EVENTS) {
  const rec = convertComprehensiveEventToRecord(ev);
  const { score } = calculateKeywordScore(q21, rec);
  if (score > 0) allScored.push({ id: ev.categoryId || ev.id, title: ev.title || "", score });
}
allScored.sort((a,b) => b.score - a.score);
for (const r of allScored.slice(0,10)) {
  console.log(`  ${r.id} | ${r.title} → ${r.score.toFixed(3)}`);
}
