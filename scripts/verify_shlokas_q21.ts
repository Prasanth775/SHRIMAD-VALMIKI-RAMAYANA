// Verify shloka 4.1.1 in source JSON and check 2.22.3 as well
import { readFileSync } from "fs";
import { join } from "path";

const dataDir = "data/ValmikiRamayana";

// Map kanda number to filename
const kandaFiles: Record<number, string> = {
  1: "1_balakanda.json",
  2: "2_ayodhyakanda.json",
  3: "3_aranyakanda.json",
  4: "4_kishkindhakanda.json",
  5: "5_sundarakanda.json",
  6: "6_yudhhakanda.json",
  7: "7_uttarakanda.json",
};

function checkRef(ref: string) {
  const parts = ref.split(".");
  const kandaNum = parseInt(parts[0]);
  const sargaNum = parseInt(parts[1]);
  const shlokaNum = parseInt(parts[2]);
  
  const filename = kandaFiles[kandaNum];
  if (!filename) { console.log(`  ${ref}: INVALID kanda ${kandaNum}`); return; }
  
  const data = JSON.parse(readFileSync(join(dataDir, filename), "utf-8"));
  const entry = data.find((s: any) => s.sarg === sargaNum && s.shloka === shlokaNum);
  if (entry) {
    console.log(`  ${ref}: FOUND in ${filename}`);
    console.log(`    text: ${entry.text.slice(0, 150)}...`);
  } else {
    // Check sarga range
    const sargaEntries = data.filter((s: any) => s.sarg === sargaNum);
    const shlokaNums = sargaEntries.map((s: any) => s.shloka).sort((a: number, b: number) => a - b);
    console.log(`  ${ref}: NOT FOUND in sarga ${sargaNum}. Shloka range: ${shlokaNums[0]}–${shlokaNums[shlokaNums.length-1]} (${shlokaNums.length} shlokas)`);
  }
}

console.log("=== Shloka verification ===");
// CAT_040 uses 4.1.1
checkRef("4.1.1");
// CAT_046 also uses 4.1.1
checkRef("4.1.121"); // HP009 uses this
// CAT_042 uses 2.22.3
checkRef("2.22.3");
// CAT_041 uses 1.76.7
checkRef("1.76.7");
