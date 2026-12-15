/**
 * Quick verification that the prose-ref parser fix works correctly.
 * Tests: "Valmiki Ramayana, Sundara Kanda Sarga 15, Verse 40"
 * Expected: verified=true, sarga=15, shloka=40
 */
import { verifyScripturalReference } from "../lib/grounding/source-verifier";

const cases = [
  {
    desc: "Prose ref: Sundara Kanda Sarga 15 Verse 40",
    kanda: "Sundara Kanda",
    sarga: "13-15",   // sargas from factual KB (range)
    shlokaInput: "Valmiki Ramayana, Sundara Kanda Sarga 15, Verse 40",
    expectSarga: 15,
    expectShloka: 40,
  },
  {
    desc: "Prose ref: Ayodhya Kanda Sarga 19 Verse 22",
    kanda: "Ayodhya Kanda",
    sarga: "18-19",
    shlokaInput: "Valmiki Ramayana, Ayodhya Kanda Sarga 19, Verse 22",
    expectSarga: 19,
    expectShloka: 22,
  },
  {
    desc: "Dot-notation ref: 5.13.52 (must still work)",
    kanda: "Sundara Kanda",
    sarga: "13",
    shlokaInput: "5.13.52",
    expectSarga: 13,
    expectShloka: 52,
  },
  {
    desc: "Prose ref: Bala Kanda Sarga 67 Verse 17",
    kanda: "Bala Kanda",
    sarga: "67",
    shlokaInput: "Valmiki Ramayana, Bala Kanda Sarga 67, Verse 17",
    expectSarga: 67,
    expectShloka: 17,
  },
];

let allPassed = true;
for (const c of cases) {
  const result = verifyScripturalReference(c.kanda, c.sarga, c.shlokaInput);
  const pass = result.verified && result.sarga === c.expectSarga && result.shloka === c.expectShloka;
  const status = pass ? "✓ PASS" : "✗ FAIL";
  if (!pass) allPassed = false;
  console.log(`${status} | ${c.desc}`);
  if (!pass) {
    console.log(`  Expected: verified=true, sarga=${c.expectSarga}, shloka=${c.expectShloka}`);
    console.log(`  Got:      verified=${result.verified}, sarga=${result.sarga}, shloka=${result.shloka}, error=${result.error}`);
  } else {
    const snippet = (result.sourceText || "").substring(0, 60);
    console.log(`  Source text: ${snippet}...`);
  }
}
console.log(allPassed ? "\nAll cases PASSED ✓" : "\nSome cases FAILED ✗");
process.exit(allPassed ? 0 : 1);
