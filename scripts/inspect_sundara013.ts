import { getAllComprehensiveEvents } from "d:/ramayana-gpt/lib/incidents/comprehensive-seven-kanda-index";
import { searchRamayana, convertComprehensiveEventToRecord } from "d:/ramayana-gpt/lib/retrieval";

const evt = getAllComprehensiveEvents().find(e => e.id === "EVT_SUNDARA_013");
console.log("EVT_SUNDARA_013 sargas:", evt?.sargas);
console.log("primarySloka.ref:", evt?.primarySloka.ref);
console.log("primarySloka.sanskrit first 80:", evt?.primarySloka.sanskrit.slice(0, 80));

// What record does EVT_SUNDARA_013 produce?
if (evt) {
  const rec = convertComprehensiveEventToRecord(evt);
  console.log("\nRecord sargas:", rec.sargas);
  console.log("primarySloka.ref:", rec.primarySloka.ref);
  console.log("slokas[0].ref:", rec.slokas[0]?.ref);
}
