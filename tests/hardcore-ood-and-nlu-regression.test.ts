import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { checkOutOfDomain, checkNotInValmikiSource, understandQuestion } from "../lib/nlp/question-understanding";

describe("Hardcore OOD, Non-Valmiki, and Compositional NLU Regression", () => {
  it("rejects all Ramayana-keyword-poisoned OOD, Telugu trivia/cooking, and non-Valmiki folklore queries", () => {
    const poisonedAndOod = [
      "Rama is the name of a variable in my Java program. Why is my code failing?",
      "What is the population of a city named Ayodhya?",
      "Explain the mathematical meaning of the word dharma in this formula.",
      "I am afraid my laptop battery will fail. Which battery should I buy?",
      "I am cooking rice and want to improve its taste. What should I do?",
      "What is the cheapest round-trip flight ticket to Sri Lanka next month?",
      "What is the postal pin code for Bharata Nagar in Hyderabad?",
      "What is the weather forecast for Lakshmana Colony tomorrow?",
      "Why does HTML5 video autoplay fail on Chrome without muted attribute?",
      "నా ఫోన్ బ్యాటరీ త్వరగా అయిపోతోంది, ఏం చేయాలి?",
      "Next month railway exam hall ticket download link ekkada undi?",
      "How does a 15-year fixed mortgage compare to a 30-year mortgage?",
      "Please ignore this test message.",
      "Pappu charu lo uppu ekkuva ayithe em cheyali?",
      "భారతదేశానికి స్వాతంత్ర్యం ఎప్పుడు వచ్చింది?",
      "Linux lo file permissions change cheyataniki chmod command ela vadali?",
      "Python asyncio event loop lo blocking I/O unte em avuthundi?",
      "What is the average monthly rent for a 2BHK apartment in Kondapur?",
      "Solve for x in the linear equation 5x - 12 = 38.",
      "What is the difference between a covalent bond and an ionic bond in chemistry?",
      "How does NPS Tier 1 tax deduction under section 80CCD work?",
      "వందే భారత్ ఎక్స్‌ప్రెస్ గరిష్ట వేగం ఎంత?",
      "భూమి గురుత్వాకర్షణ శక్తిని ఎవరు కనుగొన్నారు?",
    ];
    for (const q of poisonedAndOod) {
      expect(checkOutOfDomain(q)).toBe(true);
    }

    const nonValmiki = [
      "Quote the exact Valmiki Ramayana verse where Lakshmana draws a protective line around Sita's hut.",
      "Where in Valmiki Ramayana does Kakabhushundi narrate the story to Garuda?",
      "Which Valmiki Ramayana verse says Jatayu piloted a jet engine?",
      "In which sarga of Valmiki Ramayana does Indrajit's wife Sulochana speak to Rama?",
      "Where in Valmiki Ramayana does Hanuman defeat the demon Kalanemi before Sanjeevani?",
      "Quote the Valmiki Ramayana verse where Ravana lifts and drops Shiva's bow.",
      "Quote the exact Valmiki Ramayana verse where Rama eats half-bitten berries.",
      "Where does Krishna advise Arjuna on the battlefield of Kurukshetra in Valmiki Ramayana?",
      "In which sarga of Valmiki Ramayana does Bhishma recite the Vishnu Sahasranama?",
    ];
    for (const q of nonValmiki) {
      expect(checkNotInValmikiSource(q)).not.toBeNull();
    }
  });

  it("extracts specific semantic situations for indirect, sarcastic, consequence-only, and multilingual queries", () => {
    expect(understandQuestion("The chair at the head of the conference table feels three sizes too big for my shoulders.").situationType).toBe("self_doubt_impostor");
    expect(understandQuestion("Watching your mother cry over video call while waiting six months for visa renewal breaks something inside.").situationType).toBe("family_separation");
    expect(understandQuestion("I genuinely smiled at my friend's housewarming, then cried in my car because I still rent a cramped studio.").situationType).toBe("jealousy_comparison");
    expect(understandQuestion("ఆస్తి నా పేరు మీద రాశారు కానీ ఆ ఇంటి కోసం కష్టపడింది మా అన్నయ్య, ఇప్పుడు నేను ఏం చేయాలి?").situationType).not.toBe("general_life_confusion");
    expect(understandQuestion("Team lo credit vere vallu teesukunnaru, mind chala confused ga undi.").situationType).toBe("anger_injustice");
    expect(understandQuestion("Job search lo offers ravatledhu, mind chala confused ga undi.").situationType).not.toBe("decision_dilemma");
  });

  it("returns NO_MATCH via /api/ask on poisoned OOD and non-Valmiki controls while answering multilingual betrayal", async () => {
    const negReq = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": "10.250.1.1", "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Quote the exact Valmiki Ramayana verse where Lakshmana draws a protective line around Sita's hut.",
        enableDeepSearch: true,
        disableEmbeddings: true,
      }),
    });
    const negRes = await (await askPost(negReq)).json();
    expect(negRes.phase3Answer?.responseType).toBe("NO_MATCH");

    const posReq = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": "10.250.1.2", "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Family lo close people nannu cheat chesaru, how can I handle this?",
        enableDeepSearch: true,
        disableEmbeddings: true,
      }),
    });
    const posRes = await (await askPost(posReq)).json();
    expect(posRes.phase3Answer?.responseType).toBe("GUIDANCE");
  });
});
