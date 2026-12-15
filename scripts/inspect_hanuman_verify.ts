
import { searchRamayana } from "../lib/retrieval";
import { verifyScripturalReference } from "../lib/grounding/source-verifier";

async function inspectHanumanVerification(): Promise<void> {
  const q = "How did Hanuman discover Sita in Lanka?";

  try {
    console.log("=".repeat(60));
    console.log("HANUMAN SCRIPTURAL REFERENCE VERIFICATION");
    console.log("=".repeat(60));

    const results = await searchRamayana(q);

    if (!results.length) {
      console.error("NO RESULTS FOUND for query:", q);
      return;
    }

    const top = results[0];

    console.log("\nTOP SEARCH RESULT");
    console.log("top.record.id:", top.record.id);
    console.log("top.record.kanda:", top.record.kanda);
    console.log("top.record.sargas:", top.record.sargas);
    console.log(
      "top.record.primarySloka.ref:",
      top.record.primarySloka?.ref ?? "NOT AVAILABLE"
    );

    // Simulate what openai.ts does
    const kanda = top.record.kanda;
    const sargas = top.record.sargas;
    const ref = top.record.primarySloka?.ref;
    const sanskrit = top.record.primarySloka?.sanskrit;

    console.log("\nCALLING verifyScripturalReference");
    console.log("Kanda:", kanda);
    console.log("Sargas:", sargas);
    console.log("Reference:", ref ?? "NOT AVAILABLE");
    console.log(
      "Sanskrit available:",
      sanskrit ? "YES" : "NO"
    );

    const result = verifyScripturalReference(
      kanda,
      sargas,
      ref,
      sanskrit,
      top.record.id
    );

    console.log("\nVERIFICATION RESULT");
    console.log("Verified:", result.verified);
    console.log("Error:", result.error || "None");

    if (result.sourceText) {
      console.log("\nSOURCE TEXT:");
      console.log(result.sourceText.slice(0, 80));
    } else {
      console.log("\nSource text: NOT AVAILABLE");
    }

    console.log("\n" + "=".repeat(60));
    console.log("INSPECTION COMPLETED");
    console.log("=".repeat(60));
  } catch (error: unknown) {
    console.error("\nHANUMAN VERIFICATION INSPECTION FAILED:");

    if (error instanceof Error) {
      console.error(error.message);
      console.error(error.stack);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

inspectHanumanVerification();
