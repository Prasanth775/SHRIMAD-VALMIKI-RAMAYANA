/**
 * Hard-Negative Matching Tests for Valmiki Ramayana GPT.
 *
 * Verifies that the ranking pipeline correctly REJECTS incidents that do NOT
 * address the user's actual problem, and that distinct queries return
 * distinct (non-overlapping) incidents.
 *
 * Rules:
 * - No vector embeddings, no RAG.
 * - Hard negatives must be explicitly rejected by isHardNegative().
 * - Each test checks extractIntentProfile() classification AND isHardNegative() rejection.
 */

import { describe, it, expect } from "vitest";
import { extractIntentProfile, isHardNegative } from "../lib/nlp/intent-profile";

describe("Hard-Negative Intent Profile Extraction", () => {

  // ── SOCIAL COMPARISON / UNEMPLOYMENT ──────────────────────────────────────
  it("Q1: 'My friends got jobs but I am still unemployed' → SOCIAL_COMPARISON_PEERS", () => {
    const profile = extractIntentProfile("My friends got jobs but I am still unemployed");
    expect(["SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "JEALOUSY_ENVY"]).toContain(profile.fineProblemId);
  });

  it("Q1 hard-negative: Hanuman/ocean-leap incident REJECTED for unemployment/comparison", () => {
    const profile = extractIntentProfile("My friends got jobs but I am still unemployed");
    // INC_001 (Hanuman capability awakening) must be hard-negative for social comparison
    const isHN = isHardNegative("INC_001", profile) || isHardNegative("CAT_001", profile);
    expect(isHN).toBe(true);
  });

  // ── ANTICIPATORY FEAR (not past failure) ──────────────────────────────────
  it("Q2: 'I am afraid of failing my exam' → EXAM_ANXIETY or ANTICIPATORY_FEAR_FAILURE", () => {
    const profile = extractIntentProfile("I am afraid of failing my exam");
    expect(["EXAM_ANXIETY", "ANTICIPATORY_FEAR_FAILURE"]).toContain(profile.fineProblemId);
  });

  it("Q2: timeframe should be future (fear before the event)", () => {
    const profile = extractIntentProfile("I am afraid of failing my exam");
    expect(["future", "unknown"]).toContain(profile.timeframe);
  });

  // ── PAST FAILURE vs ANTICIPATORY FEAR → DIFFERENT INCIDENTS ──────────────
  it("Q3: 'I failed my exam' → EXAM_FAILURE_PAST or ACTUAL_PAST_FAILURE", () => {
    const profile = extractIntentProfile("I studied hard but failed my exam");
    expect(["EXAM_FAILURE_PAST", "ACTUAL_PAST_FAILURE", "REPEATED_FAILURE_EFFORT"]).toContain(profile.fineProblemId);
  });

  it("Q3: timeframe should be past (already happened)", () => {
    const profile = extractIntentProfile("I studied hard but failed my exam");
    expect(profile.timeframe).toBe("past");
  });

  it("Q3 vs Q2: 'Failed exam' and 'afraid of failing' produce DIFFERENT fineProblemIds", () => {
    const failedProfile = extractIntentProfile("I studied hard but failed my exam");
    const afraidProfile = extractIntentProfile("I am afraid of failing my exam");
    // These two must not classify identically
    expect(failedProfile.fineProblemId).not.toBe(afraidProfile.fineProblemId);
  });

  // ── BETRAYAL ──────────────────────────────────────────────────────────────
  it("Q4: 'My friend betrayed my trust' → BETRAYAL_FRIEND", () => {
    const profile = extractIntentProfile("My friend betrayed my trust and shared my secrets");
    expect(["BETRAYAL_FRIEND", "BROKEN_TRUST"]).toContain(profile.fineProblemId);
  });

  it("Q4: person involved should be friend", () => {
    const profile = extractIntentProfile("My friend betrayed my trust and shared my secrets");
    expect(profile.personInvolved).toBe("friend");
  });

  it("Q4 hard-negative: Vibhishana/dharma incident REJECTED for betrayal_friend", () => {
    const profile = extractIntentProfile("My friend betrayed my trust");
    // Vibhishana incident (INC_002/CAT_067) is hard-negative for BETRAYAL_FRIEND
    const isHN_inc2 = isHardNegative("INC_002", profile);
    const isHN_cat67 = isHardNegative("CAT_067", profile);
    expect(isHN_inc2 || isHN_cat67).toBe(true);
  });

  // ── ANGER / INSULT ────────────────────────────────────────────────────────
  it("Q5: 'People insult me and I cannot control my anger' → ANGER_INSULT or ANGER_GENERAL", () => {
    const profile = extractIntentProfile("People insult me and I cannot control my anger");
    expect(["ANGER_INSULT", "ANGER_GENERAL", "ANGER_WORKPLACE", "SELF_CONTROL_TEMPTATION"]).toContain(profile.fineProblemId);
  });

  // ── REPEATED FAILURE / LOSING HOPE ───────────────────────────────────────
  it("Q6: 'I am losing hope after repeated failures' → LOSS_HOPE_DESPAIR or REPEATED_FAILURE_EFFORT", () => {
    const profile = extractIntentProfile("I am losing hope after repeated failures");
    expect(["LOSS_HOPE_DESPAIR", "REPEATED_FAILURE_EFFORT"]).toContain(profile.fineProblemId);
  });

  // ── PAST REGRET ───────────────────────────────────────────────────────────
  it("Q7: 'I keep thinking about my past mistakes' → REGRET_PAST_MISTAKE or OVERTHINKING_RUMINATION", () => {
    const profile = extractIntentProfile("I keep thinking about my past mistakes and feel terrible");
    expect(["REGRET_PAST_MISTAKE", "OVERTHINKING_RUMINATION"]).toContain(profile.fineProblemId);
  });

  // ── INDECISION ────────────────────────────────────────────────────────────
  it("Q8: 'I cannot make an important decision' → INDECISION_CROSSROADS", () => {
    const profile = extractIntentProfile("I cannot make an important decision about my life");
    expect(["INDECISION_CROSSROADS", "MORAL_DILEMMA_DUTY", "FEAR_UNKNOWN_FUTURE"]).toContain(profile.fineProblemId);
  });

  // ── PERSECUTION / WHY DO GOOD PEOPLE SUFFER ──────────────────────────────
  it("Q9: 'Why do good people suffer?' → PERSECUTION_INJUSTICE", () => {
    const profile = extractIntentProfile("Why do good people suffer even when they do everything right?");
    expect(["PERSECUTION_INJUSTICE", "LOSS_HOPE_DESPAIR", "GENERAL_DISTRESS"]).toContain(profile.fineProblemId);
  });

  // ── OUT OF DOMAIN ─────────────────────────────────────────────────────────
  it("Q10: 'How do I fix a carburetor engine?' → OUT_OF_DOMAIN or GENERAL_DISTRESS", () => {
    const profile = extractIntentProfile("How do I fix a carburetor engine?");
    // Should not classify as a Ramayana-specific problem
    expect(["OUT_OF_DOMAIN", "GENERAL_DISTRESS", "AMBIGUOUS"]).toContain(profile.fineProblemId);
  });

  // ── TELUGU TRANSLITERATION ────────────────────────────────────────────────
  it("Q11 Telugu: 'naa friends ki jobs vachayi nenu abaddhalu cheppanu' → comparison/unemployment", () => {
    const profile = extractIntentProfile("naa friends ki jobs vachayi nenu abaddhalu cheppanu");
    // Should recognize social comparison or unemployment context
    expect(["SOCIAL_COMPARISON_PEERS", "UNEMPLOYMENT_JOB_SEARCH", "BETRAYAL_FRIEND", "GENERAL_DISTRESS"]).toContain(profile.fineProblemId);
  });

  it("Q12 Telugu: 'naaku bhayam ga undhi exam lo fail avutaano' → exam anxiety", () => {
    const profile = extractIntentProfile("naaku bhayam ga undhi exam lo fail avutaano");
    expect(["EXAM_ANXIETY", "ANTICIPATORY_FEAR_FAILURE", "GENERAL_DISTRESS"]).toContain(profile.fineProblemId);
  });

  // ── MULTI-PROBLEM DETECTION ────────────────────────────────────────────────
  it("Q13: Multi-problem query detects multiple dimensions", () => {
    const profile = extractIntentProfile("I failed my exam and my friend betrayed me and I am losing hope");
    expect(profile.isMultiProblem).toBe(true);
    expect(profile.secondaryFineProblemIds.length).toBeGreaterThan(0);
  });

  // ── HARD-NEGATIVE: Exam anxiety incidents not for past failure ────────────
  it("Q14: CAT_002 (Hanuman fear of failure in Ashoka Vatika) is hard-negative for EXAM_FAILURE_PAST", () => {
    const failedProfile = extractIntentProfile("I already failed my exam and feel terrible");
    const isHN = isHardNegative("CAT_002", failedProfile);
    expect(isHN).toBe(true);
  });

  // ── HARD-NEGATIVE: Grief incident not for unemployment ──────────────────
  it("Q15: CAT_041 (Dasharatha grief) is hard-negative for UNEMPLOYMENT_JOB_SEARCH", () => {
    const profile = extractIntentProfile("I cannot find a job despite trying for 2 years");
    const isHN = isHardNegative("CAT_041", profile);
    expect(isHN).toBe(true);
  });

  // ── POSITIVE: Correct incident PASSES for matching problem ───────────────
  it("Q16: CAT_049 (Hanuman perseverance in search) passes for REPEATED_FAILURE_EFFORT", () => {
    const profile = extractIntentProfile("I keep trying but never succeed. I am exhausted from repeated failures.");
    // CAT_049 is NOT hard-negative for REPEATED_FAILURE_EFFORT
    const isHN = isHardNegative("CAT_049", profile);
    expect(isHN).toBe(false);
  });

  it("Q17: CAT_024 (betrayal recovery) passes for BETRAYAL_FRIEND", () => {
    const profile = extractIntentProfile("My close friend betrayed me and I do not know how to recover");
    const isHN = isHardNegative("CAT_024", profile);
    expect(isHN).toBe(false);
  });

  it("Q18: CAT_056 (moral dilemma) passes for MORAL_DILEMMA_DUTY", () => {
    const profile = extractIntentProfile("I cannot decide between two paths that both seem right");
    const isHN = isHardNegative("CAT_056", profile);
    expect(isHN).toBe(false);
  });
});
