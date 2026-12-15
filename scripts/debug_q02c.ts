import { extractIntentProfile } from "../lib/nlp/intent-profile";

// Simulate what rankCandidates does
const query = "I studied hard but failed my exam.";
const p = extractIntentProfile(query);
console.log("rankCandidates sees fineProblemId:", p.fineProblemId);
console.log("confidence:", p.confidence);
