import { extractIntentProfile, isHardNegative, INCIDENT_THEMATIC_REGISTRY } from "../lib/nlp/intent-profile";

const profile = extractIntentProfile("I studied hard but failed my exam.");
console.log("Profile:", profile.fineProblemId);

// Check if CAT_010, CAT_045, CAT_070 are in registry
for (const id of ["CAT_010", "CAT_045", "CAT_070", "HP003", "HP001"]) {
  const inRegistry = id in INCIDENT_THEMATIC_REGISTRY;
  const hn = isHardNegative(id, profile);
  console.log(`  ${id}: inRegistry=${inRegistry}, isHardNegative=${hn}`);
}
