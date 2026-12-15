import { describe, it, expect } from "vitest";
import { understandQuestion } from "@/lib/nlp/question-understanding";
import { generatePhase3Answer } from "@/lib/phase3/answer-generator";
import { lookupVerifiedShloka } from "@/lib/grounding/shloka-verification-engine";
import { getAllIncidents } from "@/lib/incidents/seven-kanda-index";

describe("Semantic Accuracy Remediation Regression Tests", () => {
  it("prevents false/weak matches on unseen edge cases (EXM04, TE07, TE11, TE12, FER03, TL05, TL09, MX06)", () => {
    const forbiddenMap: Array<{ q: string; forbidden: string[] }> = [
      { q: "I failed an important exam and I feel worthless compared to my classmates.", forbidden: ["EVT_UTTARA_016"] },
      { q: "I have stage fear before my viva presentation and my hands are shaking.", forbidden: ["INC_007"] },
      { q: "పెద్ద బాధ్యతను చూసి నాకు నా శక్తిపై సందేహం కలుగుతోంది, భయం పోవాలంటే ఏం చేయాలి?", forbidden: ["EVT_BALA_002"] },
      { q: "ఒంటరితనంతో మరియు నిరాశతో బాధపడుతున్నాను, ఆశను ఎలా నిలుపుకోవాలి?", forbidden: ["EVT_BALA_002"] },
      { q: "తప్పు చేస్తున్న అధికారికి నిజం చెప్పాలా లేక మౌనంగా ఉండాలా?", forbidden: ["INC_060"] },
      { q: "I have to face a powerful opponent alone and I am terrified.", forbidden: ["INC_026"] },
      { q: "Na best friend nannu mosam chesadu, naku chala badha ga undi.", forbidden: ["INC_026"] },
      { q: "Mundu manalni ibbandi pettina vyakti ipudu sharanu korithe kshaminchala?", forbidden: ["INC_042"] },
      { q: "Close friend trust break chesadu, forgive cheyala leka distance maintain cheyala?", forbidden: ["INC_026"] },
      { q: "మాటలాడటానికి ఒక్క మనిషి కూడా లేక ఏకాకిగా బాధపడుతున్నాను.", forbidden: ["EVT_BALA_002"] },
      { q: "ఉద్యోగం దొరకడం లేదు, కాల్ కూడా రావడం లేదు, చాలా నిరాశగా ఉంది.", forbidden: ["EVT_BALA_002"] },
    ];

    for (const tc of forbiddenMap) {
      const ans = generatePhase3Answer(tc.q);
      const topId = ans.relevantIncidents[0]?.incidentId || "";
      expect(tc.forbidden).not.toContain(topId);
    }
  });

  it("correctly understands EXM10, FAM02, FAM03, FAM08, JOB03, JOB04, JOB08 without OOD or generic fallback", () => {
    const exm10 = understandQuestion("Everyone expects me to top the class, and the pressure is overwhelming me.");
    expect(exm10.intent).not.toBe("OUT_OF_DOMAIN");
    expect(exm10.situationType).toBe("exam_fear");

    expect(understandQuestion("My father asked me to do something difficult that hurts my own comfort. Should I obey?").situationType).not.toBe("general_life_confusion");
    expect(understandQuestion("There is constant conflict between my siblings over property and I want peace.").situationType).toBe("family_conflict");
    expect(understandQuestion("I must keep a promise my father made even though it brings hardship to me.").situationType).toBe("keeping_promises");
    expect(understandQuestion("Despite working hard for years, I keep facing repeated failures in my career.").situationType).toBe("repeated_failure_perseverance");
    expect(understandQuestion("My younger colleagues got promoted while I was overlooked again at work.").situationType).toBe("workplace_insecurity");
    expect(understandQuestion("My manager dismissed my hard work and gave credit to someone else.").situationType).toBe("anger_injustice");
  });

  it("aligns INC_029 primarySloka (2.100.23) with its verified corpus Sanskrit and translation", () => {
    const inc29 = getAllIncidents().find((i) => i.id === "INC_029");
    expect(inc29?.primarySloka.ref).toBe("2.100.23");
    const corpus = lookupVerifiedShloka(2, 100, 23);
    expect(corpus?.originalSanskrit).toBe(inc29?.primarySloka.sanskrit);
  });

  it("never serves isGap incidents (INC_017, INC_064, INC_071, INC_073, INC_074) as GUIDANCE", () => {
    const gapIds = ["INC_017", "INC_064", "INC_071", "INC_073", "INC_074"];
    const probes = [
      "Understanding different perspectives",
      "Personal development",
      "Developing wisdom",
      "Time and responsibility management",
    ];
    for (const p of probes) {
      const ans = generatePhase3Answer(p);
      for (const card of ans.relevantIncidents) {
        expect(gapIds).not.toContain(card.incidentId);
      }
    }
  });
});
