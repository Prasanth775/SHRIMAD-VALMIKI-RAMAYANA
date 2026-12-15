import { extractIntentProfile } from "../lib/nlp/intent-profile";

const tests = [
  ["I lack self-confidence and feel like a failure.", "LACK_CONFIDENCE_SELF"],
  ["My trusted colleague cheated me at work.", "BETRAYAL_FRIEND"],
  ["I cannot forgive the person who betrayed me.", "FORGIVENESS_DIFFICULT"],
  ["My boss humiliated me in front of my team.", "PUBLIC_HUMILIATION"],
  ["I get angry very quickly and regret it later.", "ANGER_GENERAL"],
  ["I am torn between my duty and my personal desires.", "MORAL_DILEMMA_DUTY"],
  ["My family is pressuring me to leave my job.", "FAMILY_CONFLICT"],
  ["nenu chaala kashtapadda kaani job raaledu.", "UNEMPLOYMENT_JOB_SEARCH"],
];

for (const [q, expected] of tests) {
  const p = extractIntentProfile(q);
  const ok = p.fineProblemId === expected ? "✓" : "✗";
  console.log(`${ok} "${q.slice(0, 55)}" → ${p.fineProblemId} (expected: ${expected})`);
}
